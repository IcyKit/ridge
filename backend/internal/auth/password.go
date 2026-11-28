package auth

import (
	"crypto/rand"
	"crypto/subtle"
	"encoding/base64"
	"errors"
	"strings"

	"golang.org/x/crypto/argon2"
)

const (
	passwordParams = "$argon2id$v=19$m=65536,t=3,p=2$"
	saltBytes      = 16
	keyBytes       = 32
)

// Hash uses Argon2id with a fresh salt and a fixed, bounded parameter set.
func Hash(password string) (string, error) {
	if len(password) < 12 || len(password) > 1024 {
		return "", errors.New("password must be 12 to 1024 bytes")
	}
	salt := make([]byte, saltBytes)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	digest := derive(password, salt)
	return passwordParams + base64.RawStdEncoding.EncodeToString(salt) + "$" + base64.RawStdEncoding.EncodeToString(digest), nil
}

func derive(password string, salt []byte) []byte {
	return argon2.IDKey([]byte(password), salt, 3, 65536, 2, keyBytes)
}

func Verify(hash, password string) bool {
	if len(password) > 1024 || !strings.HasPrefix(hash, passwordParams) {
		return false
	}
	saltPart, digestPart, ok := strings.Cut(strings.TrimPrefix(hash, passwordParams), "$")
	if !ok {
		return false
	}
	salt, err := base64.RawStdEncoding.DecodeString(saltPart)
	if err != nil || len(salt) != saltBytes {
		return false
	}
	digest, err := base64.RawStdEncoding.DecodeString(digestPart)
	if err != nil || len(digest) != keyBytes {
		return false
	}
	return subtle.ConstantTimeCompare(digest, derive(password, salt)) == 1
}
