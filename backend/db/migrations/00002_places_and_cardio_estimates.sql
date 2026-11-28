-- +goose Up
CREATE TABLE places (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (length(name) BETWEEN 1 AND 160),
    name_key text NOT NULL UNIQUE CHECK (length(name_key) BETWEEN 1 AND 160)
);
ALTER TABLE workouts ADD COLUMN place_id uuid REFERENCES places ON DELETE SET NULL;
CREATE INDEX workouts_user_place_idx ON workouts (user_id, place_id) WHERE place_id IS NOT NULL;
ALTER TABLE cardio_segments
    ADD COLUMN auto_distance boolean NOT NULL DEFAULT false,
    ADD COLUMN auto_elevation boolean NOT NULL DEFAULT false,
    ADD COLUMN auto_calories boolean NOT NULL DEFAULT false;

-- +goose Down
ALTER TABLE cardio_segments DROP COLUMN auto_calories, DROP COLUMN auto_elevation, DROP COLUMN auto_distance;
DROP INDEX workouts_user_place_idx;
ALTER TABLE workouts DROP COLUMN place_id;
DROP TABLE places;
