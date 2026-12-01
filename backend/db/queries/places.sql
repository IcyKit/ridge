-- name: SavePlace :one
INSERT INTO saved_places (user_id, name) VALUES ($1, $2)
ON CONFLICT (user_id, name_key) DO UPDATE SET name = saved_places.name
RETURNING id, name;

-- name: SavedPlaceName :one
SELECT name FROM saved_places WHERE user_id = $1 AND id = $2;

-- name: ListSavedPlaces :many
SELECT p.id, p.name FROM saved_places p
WHERE p.user_id = sqlc.arg(user_id)
  AND strpos(p.name_key, lower(sqlc.arg(search)::text)) > 0
  AND (NOT sqlc.arg(used_only)::boolean OR EXISTS (
      SELECT 1 FROM workouts w WHERE w.user_id = p.user_id AND w.place_id = p.id
  ))
ORDER BY CASE WHEN sqlc.arg(descending)::boolean THEN p.name_key END DESC, p.name_key
LIMIT sqlc.arg(page_limit) OFFSET sqlc.arg(page_offset);
