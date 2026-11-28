package auth

import (
	"crypto/sha256"
	"net"
	"net/http"
	"sync"
	"time"
)

type allowance struct {
	count int
	until time.Time
}

type limiter struct {
	mu      sync.Mutex
	entries map[[32]byte]allowance
	cleanup time.Time
}

func (l *limiter) allow(ip, email string, now time.Time) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	if now.After(l.cleanup) {
		l.cleanup = now.Add(time.Minute)
		for key, entry := range l.entries {
			if !now.Before(entry.until) {
				delete(l.entries, key)
			}
		}
	}
	if len(l.entries) > 10000 {
		return false
	}
	allowed := true
	for _, key := range []struct {
		value string
		limit int
	}{{"ip:" + ip, 60}, {"email:" + email, 10}} {
		hash := sha256.Sum256([]byte(key.value))
		entry := l.entries[hash]
		if !now.Before(entry.until) {
			entry = allowance{until: now.Add(15 * time.Minute)}
		}
		if entry.count >= key.limit {
			allowed = false
		} else {
			entry.count++
		}
		l.entries[hash] = entry
	}
	return allowed
}

func client(r *http.Request, proxy *net.IPNet) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		host = r.RemoteAddr
	}
	if proxy != nil && proxy.Contains(net.ParseIP(host)) {
		if forwarded := net.ParseIP(r.Header.Get("X-Ridge-Client-IP")); forwarded != nil {
			return forwarded.String()
		}
	}
	return host
}
