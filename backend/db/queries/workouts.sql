-- name: LockWorkout :one
SELECT revision, creation_payload_hash FROM workouts
WHERE id = $1 AND user_id = $2 FOR UPDATE;

-- name: DeleteWorkout :execrows
DELETE FROM workouts WHERE id = $1 AND user_id = $2 AND revision = $3;

-- name: AccessibleExercise :one
SELECT measurement_config, is_archived FROM exercises
WHERE id = $1 AND (owner_user_id IS NULL OR owner_user_id = $2) FOR SHARE;

-- name: ListWorkoutIDs :many
SELECT id FROM workouts
WHERE user_id = sqlc.arg(user_id)
  AND (sqlc.narg(from_date)::date IS NULL OR workout_date >= sqlc.narg(from_date))
  AND (sqlc.narg(to_date)::date IS NULL OR workout_date <= sqlc.narg(to_date))
  AND (sqlc.narg(workout_type)::text IS NULL OR type = sqlc.narg(workout_type))
  AND (sqlc.narg(workout_status)::text IS NULL OR status = sqlc.narg(workout_status))
  AND (sqlc.narg(workout_location)::text IS NULL OR lower(btrim(location)) = lower(btrim(sqlc.narg(workout_location))))
ORDER BY
  CASE WHEN sqlc.arg(reverse)::boolean THEN workout_date END ASC,
  CASE WHEN NOT sqlc.arg(reverse)::boolean THEN workout_date END DESC,
  id
LIMIT sqlc.arg(page_limit) OFFSET sqlc.arg(page_offset);
