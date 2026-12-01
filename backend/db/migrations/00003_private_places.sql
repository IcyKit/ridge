-- +goose Up
CREATE TABLE saved_places (
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    id uuid NOT NULL DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (length(name) BETWEEN 1 AND 160),
    name_key text GENERATED ALWAYS AS (lower(name)) STORED,
    PRIMARY KEY (user_id, id),
    UNIQUE (user_id, name_key)
);

ALTER TABLE workouts DROP CONSTRAINT workouts_place_id_fkey;

-- Keep old IDs valid only for accounts that actually used them.
INSERT INTO saved_places (user_id, id, name)
SELECT DISTINCT w.user_id, p.id, p.name
FROM workouts w JOIN places p ON p.id = w.place_id;

WITH locations AS (
    SELECT user_id, btrim(regexp_replace(location, '[[:space:]]+', ' ', 'g')) AS name,
           created_at, id
    FROM workouts WHERE place_id IS NULL AND location IS NOT NULL
)
INSERT INTO saved_places (user_id, name)
SELECT DISTINCT ON (user_id, lower(name)) user_id, name FROM locations
WHERE name <> '' ORDER BY user_id, lower(name), created_at, id
ON CONFLICT (user_id, name_key) DO NOTHING;

UPDATE workouts w SET place_id = p.id FROM saved_places p
WHERE w.place_id IS NULL AND w.user_id = p.user_id
  AND lower(btrim(regexp_replace(w.location, '[[:space:]]+', ' ', 'g'))) = p.name_key;

ALTER TABLE workouts ADD CONSTRAINT workouts_saved_place_fkey
    FOREIGN KEY (user_id, place_id) REFERENCES saved_places (user_id, id);

-- +goose Down
ALTER TABLE workouts DROP CONSTRAINT workouts_saved_place_fkey;
-- Keep private names on workouts as text, never add them to the shared catalog.
UPDATE workouts w SET place_id = NULL WHERE place_id IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM places p WHERE p.id = w.place_id);
ALTER TABLE workouts ADD CONSTRAINT workouts_place_id_fkey
    FOREIGN KEY (place_id) REFERENCES places ON DELETE SET NULL;
DROP TABLE saved_places;
