package auth

import (
	"net/http"
	"testing"
	"time"
)

func TestSameOriginLoopbackInDev(t *testing.T) {
	devAuth := New(nil, "http://127.0.0.1:8090", false, nil)
	for _, tc := range []struct {
		origin string
		want   bool
	}{
		{"http://127.0.0.1:8090", true},
		{"http://localhost:8090", true},
		{"http://localhost:3000", false},
		{"https://foreign.test", false},
	} {
		req, _ := http.NewRequest("POST", "/api/v1/auth/login", nil)
		req.Header.Set("Origin", tc.origin)
		if got := devAuth.sameOrigin(req); got != tc.want {
			t.Fatalf("dev sameOrigin(%q) = %v, want %v", tc.origin, got, tc.want)
		}
	}

	prodAuth := New(nil, "https://ridge.sivispacem.top", true, nil)
	req, _ := http.NewRequest("POST", "/api/v1/auth/login", nil)
	req.Header.Set("Origin", "https://ridge.sivispacem.top")
	if !prodAuth.sameOrigin(req) {
		t.Fatal("prod sameOrigin should accept exact origin")
	}
	req.Header.Set("Origin", "http://localhost:8090")
	if prodAuth.sameOrigin(req) {
		t.Fatal("prod sameOrigin must reject non-matching origin")
	}
}

func TestPasswordHash(t *testing.T) {
	password := "a long random test passphrase"
	first, err := Hash(password)
	if err != nil {
		t.Fatal(err)
	}
	second, err := Hash(password)
	if err != nil {
		t.Fatal(err)
	}
	if first == second || !Verify(first, password) || Verify(first, "wrong password") || Verify("invalid hash", password) {
		t.Fatal("password hashing did not preserve verification and unique salt")
	}
}

func TestAccountRateLimit(t *testing.T) {
	limiter := limiter{entries: map[[32]byte]allowance{}}
	now := time.Now()
	for index := 0; index < 10; index++ {
		if !limiter.allow("127.0.0.1", "account@example.test", now) {
			t.Fatal("account limited too early")
		}
	}
	if limiter.allow("127.0.0.2", "account@example.test", now) {
		t.Fatal("IP change bypasses account limit")
	}
	if !limiter.allow("127.0.0.2", "account@example.test", now.Add(16*time.Minute)) {
		t.Fatal("account did not recover")
	}
}
