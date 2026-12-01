package auth

import (
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"errors"
	"net"
	"net/http"
	"net/url"
	"strings"
	"time"

	"ridge/internal/platform"
	"ridge/internal/platform/store"
	"ridge/internal/users"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
)

const cookieName = "ridge_session"
const sessionTTL = 14 * 24 * time.Hour

var (
	unauthorized = &platform.Problem{Status: 401, Code: "unauthenticated", Message: "Sign in to continue."}
	forbidden    = &platform.Problem{Status: 403, Code: "forbidden", Message: "Origin or CSRF token is invalid."}
	limited      = &platform.Problem{Status: 429, Code: "rate_limited", Message: "Too many login attempts."}
)

type sessionKey struct{}

type Session struct {
	User      users.Profile `json:"user"`
	CSRFToken string        `json:"csrfToken"`
	ExpiresAt time.Time     `json:"expiresAt"`
	tokenHash []byte
}

type Auth struct {
	db        *store.Queries
	origin    string
	secure    bool
	proxy     *net.IPNet
	limits    limiter
	hashSlots chan struct{}
}

func New(db *store.Queries, origin string, secure bool, proxy *net.IPNet) *Auth {
	return &Auth{db: db, origin: origin, secure: secure, proxy: proxy, limits: limiter{entries: make(map[[32]byte]allowance)}, hashSlots: make(chan struct{}, 4)}
}

func (a *Auth) Register(r chi.Router) {
	r.Post("/auth/login", a.login)
	r.Post("/auth/register", a.register)
	r.Group(func(r chi.Router) {
		r.Use(a.Require)
		r.Get("/auth/me", a.me)
		r.Patch("/auth/me", a.updateProfile)
		r.Post("/auth/logout", a.logout)
	})
}

func Current(r *http.Request) Session    { return r.Context().Value(sessionKey{}).(Session) }
func User(r *http.Request) users.Profile { return Current(r).User }

func (a *Auth) Require(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		cookie, err := r.Cookie(cookieName)
		if err != nil {
			platform.Fail(w, r, unauthorized)
			return
		}
		raw, err := base64.RawURLEncoding.DecodeString(cookie.Value)
		if err != nil || len(raw) != 32 {
			platform.Fail(w, r, unauthorized)
			return
		}
		hash := sha256.Sum256(raw)
		row, err := a.db.ActiveSession(r.Context(), hash[:])
		if errors.Is(err, pgx.ErrNoRows) {
			platform.Fail(w, r, unauthorized)
			return
		}
		if err != nil {
			platform.Fail(w, r, err)
			return
		}
		session := Session{
			User:      users.Profile{ID: row.UserID.Bytes, Email: row.Email, DisplayName: row.DisplayName, Timezone: row.Timezone},
			CSRFToken: csrf(raw), ExpiresAt: row.ExpiresAt.Time.UTC(), tokenHash: hash[:],
		}
		if r.Method != http.MethodGet && r.Method != http.MethodHead &&
			(!a.sameOrigin(r) || !hmac.Equal([]byte(r.Header.Get("X-CSRF-Token")), []byte(session.CSRFToken))) {
			platform.Fail(w, r, forbidden)
			return
		}
		next.ServeHTTP(w, r.WithContext(context.WithValue(r.Context(), sessionKey{}, session)))
	})
}

func (a *Auth) sameOrigin(r *http.Request) bool {
	got := r.Header.Get("Origin")
	if got == a.origin {
		return true
	}
	if a.secure {
		return false
	}
	expected, errExp := url.Parse(a.origin)
	actual, errAct := url.Parse(got)
	if errExp != nil || errAct != nil || actual.Scheme != expected.Scheme || actual.Port() != expected.Port() {
		return false
	}
	isLoopback := func(host string) bool { return host == "127.0.0.1" || host == "localhost" }
	return isLoopback(expected.Hostname()) && isLoopback(actual.Hostname())
}

func csrf(token []byte) string {
	mac := hmac.New(sha256.New, token)
	_, _ = mac.Write([]byte("RIDGE CSRF v1"))
	return base64.RawURLEncoding.EncodeToString(mac.Sum(nil))
}

func (a *Auth) cookie(value string, expires time.Time, age int) *http.Cookie {
	return &http.Cookie{Name: cookieName, Value: value, Path: "/", HttpOnly: true, Secure: a.secure, SameSite: http.SameSiteLaxMode, Expires: expires, MaxAge: age}
}

func (a *Auth) issueSession(w http.ResponseWriter, r *http.Request, status int, userID pgtype.UUID, profile users.Profile) {
	raw := make([]byte, 32)
	if _, err := rand.Read(raw); err != nil {
		platform.Fail(w, r, err)
		return
	}
	hash := sha256.Sum256(raw)
	expires := time.Now().UTC().Add(sessionTTL)
	if err := a.db.CreateSession(r.Context(), store.CreateSessionParams{UserID: userID, TokenHash: hash[:], ExpiresAt: pgtype.Timestamptz{Time: expires, Valid: true}}); err != nil {
		platform.Fail(w, r, err)
		return
	}
	// Replace the browser's previous session after authentication.
	if previous, err := r.Cookie(cookieName); err == nil {
		if old, err := base64.RawURLEncoding.DecodeString(previous.Value); err == nil && len(old) == 32 {
			oldHash := sha256.Sum256(old)
			_ = a.db.RevokeSession(r.Context(), oldHash[:])
		}
	}
	http.SetCookie(w, a.cookie(base64.RawURLEncoding.EncodeToString(raw), expires, int(sessionTTL.Seconds())))
	platform.JSON(w, status, Session{
		User:      profile,
		CSRFToken: csrf(raw),
		ExpiresAt: expires,
	})
}

func (a *Auth) allowHashRequest(w http.ResponseWriter, r *http.Request, email string) (func(), bool) {
	if !a.limits.allow(client(r, a.proxy), email, time.Now()) {
		w.Header().Set("Retry-After", "900")
		platform.Fail(w, r, limited)
		return nil, false
	}
	select {
	case a.hashSlots <- struct{}{}:
		return func() { <-a.hashSlots }, true
	default:
		platform.Fail(w, r, limited)
		return nil, false
	}
}

func (a *Auth) login(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if !a.sameOrigin(r) {
		platform.Fail(w, r, forbidden)
		return
	}
	var form struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := platform.Decode(w, r, &form); err != nil {
		platform.Fail(w, r, err)
		return
	}
	email, emailErr := users.Email(form.Email)
	if emailErr != nil || len(form.Password) < 1 || len(form.Password) > 1024 {
		platform.Fail(w, r, unauthorized)
		return
	}
	release, ok := a.allowHashRequest(w, r, email)
	if !ok {
		return
	}
	defer release()
	row, err := a.db.FindUserByEmail(r.Context(), email)
	if errors.Is(err, pgx.ErrNoRows) {
		// Do equivalent work even when the account does not exist.
		_ = derive(form.Password, make([]byte, saltBytes))
		platform.Fail(w, r, unauthorized)
		return
	}
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	if !Verify(row.PasswordHash, form.Password) {
		platform.Fail(w, r, unauthorized)
		return
	}
	a.issueSession(w, r, 200, row.ID, users.Profile{
		ID: row.ID.Bytes, Email: row.Email, DisplayName: row.DisplayName, Timezone: row.Timezone,
	})
}

func (a *Auth) register(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	if !a.sameOrigin(r) {
		platform.Fail(w, r, forbidden)
		return
	}
	var form struct {
		Email       string `json:"email"`
		Password    string `json:"password"`
		DisplayName string `json:"displayName"`
		Timezone    string `json:"timezone"`
	}
	if err := platform.Decode(w, r, &form); err != nil {
		platform.Fail(w, r, err)
		return
	}
	email, err := users.Email(form.Email)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	form.DisplayName = strings.TrimSpace(form.DisplayName)
	form.Timezone = strings.TrimSpace(form.Timezone)
	if form.Timezone == "" {
		form.Timezone = "UTC"
	}
	if err := users.Validate(form.DisplayName, form.Timezone); err != nil {
		platform.Fail(w, r, err)
		return
	}
	if len(form.Password) < 12 || len(form.Password) > 1024 {
		platform.Fail(w, r, platform.Invalid("password", "Password must be 12 to 1024 bytes."))
		return
	}
	release, ok := a.allowHashRequest(w, r, email)
	if !ok {
		return
	}
	defer release()
	hash, err := Hash(form.Password)
	if err != nil {
		platform.Fail(w, r, platform.Invalid("password", "Password must be 12 to 1024 bytes."))
		return
	}
	userID, err := a.db.CreateUser(r.Context(), store.CreateUserParams{
		Email:        email,
		PasswordHash: hash,
		DisplayName:  form.DisplayName,
		Timezone:     form.Timezone,
	})
	if err != nil {
		var dbErr *pgconn.PgError
		if errors.As(err, &dbErr) && dbErr.Code == "23505" {
			platform.Fail(w, r, platform.Conflict("An account with this email already exists."))
			return
		}
		platform.Fail(w, r, err)
		return
	}
	a.issueSession(w, r, http.StatusCreated, userID, users.Profile{
		ID: userID.Bytes, Email: email, DisplayName: form.DisplayName, Timezone: form.Timezone,
	})
}

func (a *Auth) me(w http.ResponseWriter, r *http.Request) { platform.JSON(w, 200, Current(r)) }

func (a *Auth) updateProfile(w http.ResponseWriter, r *http.Request) {
	session := Current(r)
	form := struct {
		DisplayName string `json:"displayName"`
		Timezone    string `json:"timezone"`
	}{session.User.DisplayName, session.User.Timezone}
	if err := platform.Decode(w, r, &form); err != nil {
		platform.Fail(w, r, err)
		return
	}
	form.DisplayName = strings.TrimSpace(form.DisplayName)
	if err := users.Validate(form.DisplayName, form.Timezone); err != nil {
		platform.Fail(w, r, err)
		return
	}
	row, err := a.db.UpdateProfile(r.Context(), store.UpdateProfileParams{ID: users.DBID(session.User.ID), DisplayName: form.DisplayName, Timezone: form.Timezone})
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	session.User.DisplayName, session.User.Timezone = row.DisplayName, row.Timezone
	platform.JSON(w, 200, session)
}

func (a *Auth) logout(w http.ResponseWriter, r *http.Request) {
	if err := a.db.RevokeSession(r.Context(), Current(r).tokenHash); err != nil {
		platform.Fail(w, r, err)
		return
	}
	http.SetCookie(w, a.cookie("", time.Unix(1, 0), -1))
	w.WriteHeader(204)
}
