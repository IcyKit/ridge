package platform

import (
	"bytes"
	"encoding/base64"
	"encoding/json"
	"errors"
	"fmt"

	"io"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"
)

type Problem struct {
	Status    int               `json:"-"`
	Code      string            `json:"code"`
	Message   string            `json:"message"`
	RequestID string            `json:"requestId"`
	Fields    map[string]string `json:"fields,omitempty"`
}

func (p *Problem) Error() string { return p.Code }

func Invalid(field, message string) error {
	return &Problem{Status: http.StatusUnprocessableEntity, Code: "invalid_fields", Message: "Check the supplied values.", Fields: map[string]string{field: message}}
}

func Conflict(message string) error {
	return &Problem{Status: http.StatusConflict, Code: "conflict", Message: message}
}

func JSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

func Fail(w http.ResponseWriter, r *http.Request, err error) {
	p := &Problem{}
	switch {
	case errors.As(err, &p):
	case errors.Is(err, pgx.ErrNoRows):
		p = &Problem{Status: 404, Code: "not_found", Message: "Resource not found."}
	default:
		var dbErr *pgconn.PgError
		p = &Problem{Status: 500, Code: "internal_error", Message: "Request failed."}
		if errors.As(err, &dbErr) {
			switch dbErr.Code {
			case "23505":
				p = &Problem{Status: 409, Code: "conflict", Message: "A matching record already exists."}
			case "23502", "23503", "23514", "22P02", "22003", "22001":
				p = &Problem{Status: 422, Code: "invalid_fields", Message: "Values violate a data constraint."}
			default:
				slog.ErrorContext(r.Context(), "database request failed", "sqlstate", dbErr.Code, "request_id", middleware.GetReqID(r.Context()))
			}
		} else {
			slog.ErrorContext(r.Context(), "request failed", "error_type", fmtType(err), "request_id", middleware.GetReqID(r.Context()))
		}
	}
	copy := *p
	copy.RequestID = middleware.GetReqID(r.Context())
	JSON(w, copy.Status, &copy)
}

// fmtType records a Go error type without potentially private error text.
func fmtType(err error) string { return fmt.Sprintf("%T", err) }

func Decode(w http.ResponseWriter, r *http.Request, dest any) error {
	r.Body = http.MaxBytesReader(w, r.Body, 2<<20)
	return ReadJSON(r.Body, dest)
}

func ReadJSON(reader io.Reader, dest any) error {
	decoder := json.NewDecoder(reader)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(dest); err != nil {
		return &Problem{Status: 400, Code: "invalid_json", Message: "Invalid JSON request."}
	}
	if decoder.Decode(new(any)) != io.EOF {
		return &Problem{Status: 400, Code: "invalid_json", Message: "Expected one JSON object."}
	}
	return nil
}

// Overlay applies a PATCH object to an existing representation. JSON null can
// clear nullable fields; unknown fields are rejected by the destination decoder.
func Overlay(dest any, patch map[string]json.RawMessage) error {
	current, err := json.Marshal(dest)
	if err != nil {
		return err
	}
	fields := make(map[string]json.RawMessage)
	if err := json.Unmarshal(current, &fields); err != nil {
		return err
	}
	for key, value := range patch {
		fields[key] = value
	}
	merged, err := json.Marshal(fields)
	if err != nil {
		return err
	}
	return ReadJSON(bytes.NewReader(merged), dest)
}

func Respond[T any](w http.ResponseWriter, r *http.Request, status int, value T, err error) {
	if err != nil {
		Fail(w, r, err)
		return
	}
	JSON(w, status, value)
}

func RouteID(r *http.Request) (uuid.UUID, error) {
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil || id == uuid.Nil {
		return uuid.Nil, &Problem{Status: 400, Code: "invalid_id", Message: "Invalid identifier."}
	}
	return id, nil
}

func Date(value string) (time.Time, error) {
	date, err := time.Parse(time.DateOnly, value)
	if err != nil || date.Year() < 1 || date.Year() > 9999 {
		return time.Time{}, &Problem{Status: 400, Code: "invalid_date", Message: "Expected a calendar date (YYYY-MM-DD)."}
	}
	return date, nil
}

func ValidText(value *string, max int, empty bool) bool {
	return value == nil || (utf8.RuneCountInString(*value) <= max && (empty || strings.TrimSpace(*value) != "") && !strings.ContainsRune(*value, 0))
}

func OneOf(value string, options ...string) bool {
	for _, option := range options {
		if value == option {
			return true
		}
	}
	return false
}

type Page struct {
	Limit     int
	Offset    int
	Ascending bool
	From      pgtype.Date
	To        pgtype.Date
}

type Collection[T any] struct {
	Items      []T     `json:"items"`
	NextCursor *string `json:"nextCursor"`
}

func ParsePage(r *http.Request) (Page, error) {
	query := r.URL.Query()
	p := Page{Limit: 30, Ascending: query.Get("sort") == "asc"}
	if sort := query.Get("sort"); sort != "" && !OneOf(sort, "asc", "desc") {
		return p, &Problem{Status: 400, Code: "invalid_sort", Message: "Expected asc or desc."}
	}
	if limit := query.Get("limit"); limit != "" {
		n, err := strconv.Atoi(limit)
		if err != nil || n < 1 || n > 100 {
			return p, &Problem{Status: 400, Code: "invalid_limit", Message: "Limit must be between 1 and 100."}
		}
		p.Limit = n
	}
	if cursor := query.Get("cursor"); cursor != "" {
		data, err := base64.RawURLEncoding.DecodeString(cursor)
		n, numberErr := strconv.Atoi(string(data))
		if err != nil || numberErr != nil || n < 0 || n > 10_000_000 {
			return p, &Problem{Status: 400, Code: "invalid_cursor", Message: "Invalid cursor."}
		}
		p.Offset = n
	}
	for field, dest := range map[string]*pgtype.Date{"from": &p.From, "to": &p.To} {
		if value := query.Get(field); value != "" {
			date, err := Date(value)
			if err != nil {
				return p, err
			}
			*dest = pgtype.Date{Time: date, Valid: true}
		}
	}
	if p.From.Valid && p.To.Valid && p.From.Time.After(p.To.Time) {
		return p, &Problem{Status: 400, Code: "invalid_dates", Message: "The start date follows the end date."}
	}
	return p, nil
}

func Paginate[T any](items []T, p Page) Collection[T] {
	if items == nil {
		items = []T{}
	}
	if len(items) <= p.Limit {
		return Collection[T]{Items: items}
	}
	cursor := base64.RawURLEncoding.EncodeToString([]byte(strconv.Itoa(p.Offset + p.Limit)))
	return Collection[T]{Items: items[:p.Limit], NextCursor: &cursor}
}

func TrimPage[T any](items []T, p Page) Collection[T] {
	start := min(p.Offset, len(items))
	return Paginate(items[start:min(start+p.Limit+1, len(items))], p)
}

func LogRequests(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		writer := middleware.NewWrapResponseWriter(w, r.ProtoMajor)
		defer func() {
			slog.InfoContext(r.Context(), "http request", "method", r.Method, "route", chi.RouteContext(r.Context()).RoutePattern(), "status", writer.Status(), "duration_ms", time.Since(start).Milliseconds(), "request_id", middleware.GetReqID(r.Context()))
		}()
		next.ServeHTTP(writer, r)
	})
}
