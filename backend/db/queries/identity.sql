-- name: CreateUser :one
INSERT INTO users (email, password_hash, display_name, timezone)
VALUES ($1, $2, $3, $4) RETURNING id;

-- name: FindUserByEmail :one
SELECT id, email, password_hash, display_name, timezone FROM users WHERE email = $1;

-- name: UpdateProfile :one
UPDATE users SET display_name = $2, timezone = $3, updated_at = now() WHERE id = $1
RETURNING id, email, display_name, timezone;

-- name: CreateSession :exec
INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3);

-- name: ActiveSession :one
SELECT s.user_id, s.expires_at, u.email, u.display_name, u.timezone
FROM sessions s JOIN users u ON u.id = s.user_id
WHERE s.token_hash = $1 AND s.expires_at > now();

-- name: RevokeSession :exec
DELETE FROM sessions WHERE token_hash = $1;

-- name: PurgeExpiredSessions :exec
DELETE FROM sessions WHERE expires_at <= now();
