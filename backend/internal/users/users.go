package users

import (
	"net/mail"
	"strings"
	"time"

	"ridge/internal/platform"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgtype"
	_ "time/tzdata"
)

type Profile struct {
	ID          uuid.UUID `json:"id"`
	Email       string    `json:"email"`
	DisplayName string    `json:"displayName"`
	Timezone    string    `json:"timezone"`
}

func DBID(id uuid.UUID) pgtype.UUID { return pgtype.UUID{Bytes: id, Valid: true} }

func Email(value string) (string, error) {
	email := strings.ToLower(strings.TrimSpace(value))
	addr, err := mail.ParseAddress(email)
	if err != nil || addr.Address != email || len(email) > 254 {
		return "", platform.Invalid("email", "Enter a valid email address.")
	}
	return email, nil
}

func Validate(name, timezone string) error {
	if !platform.ValidText(&name, 160, false) {
		return platform.Invalid("displayName", "Enter a name up to 160 characters.")
	}
	if !platform.ValidText(&timezone, 160, false) || timezone == "Local" {
		return platform.Invalid("timezone", "Enter an IANA timezone.")
	}
	if _, err := time.LoadLocation(timezone); err != nil {
		return platform.Invalid("timezone", "Enter an IANA timezone.")
	}
	return nil
}

func Location(profile Profile) *time.Location {
	location, err := time.LoadLocation(profile.Timezone)
	if err != nil {
		return time.UTC
	}
	return location
}
