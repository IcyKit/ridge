package auth

import (
	"testing"
	"time"
)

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
