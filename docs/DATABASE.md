# RIDGE database design

The PostgreSQL schema is implemented in the Goose migration under `backend/db/migrations`.

Unless indicated otherwise, identifiers are UUID, timestamps are UTC `timestamptz`, quantities are nullable, and `created_at` defaults to the database clock. Local calendar dates use `date`. Use integers for counts/seconds, fixed scale `numeric` for measured decimals, and small integers for subjective scales.

| Relation | Fields and integrity |
| --- | --- |
| users | id, normalized unique email, password_hash, display_name, timezone validated against IANA, created_at, updated_at |
| sessions | id, user_id FK, unique token_hash, expires_at, created_at. Index user_id and expires_at. User deletion cascades. Revocation removes the session. |
| workouts | id (client-generated UUID supported), user_id FK, type, status, title, workout_date, started_at, finished_at, nullable duration_seconds, location, perceived_exertion, notes, revision, creation_payload_hash, created_at, updated_at. Index (user_id, workout_date DESC, id), and (user_id, type, workout_date DESC). Local date can repeat. Finish timestamp must follow start when both exist. |
| exercises | id, nullable owner_user_id FK, name, slug, description, muscle_groups, equipment, instructions, measurement_config JSONB, is_archived, created_at, updated_at. Unique built-in slug and unique per-user slug via separate partial indexes. Built-ins are immutable via public API. |
| workout_exercises | id, workout_id FK, exercise_id FK, position, notes, created_at, updated_at. Unique (workout_id, position); index exercise_id. Catalog access is enforced when creating associations. |
| exercise_sets | id, workout_exercise_id FK, set_number, repetitions, weight_kg, duration_seconds, platform_height_cm, distance_meters, side, rpe, rest_seconds, is_warmup, is_completed, notes, created_at, updated_at. Unique (workout_exercise_id, set_number, side). Domain service validates metric configuration and side grouping. |
| climbing_details | workout_id PK/FK, technical_observations, coach_feedback, fear_of_height, finger_fatigue, forearm_fatigue. Optional one-to-one climbing session record. |
| climbing_attempts | id, workout_id FK, route_name, route_color, grading_system, grade, climbing_type, attempt_number, result, style, duration_seconds, notes, created_at. Grade and system appear together. Style applies to completed attempts. Unique (workout_id, attempt_number). |
| cardio_segments | id, workout_id FK, position, activity_type, duration_seconds, distance_meters, average_speed_kmh, incline_value, incline_unit, elevation_gain_meters, average_heart_rate, max_heart_rate, calories, backpack_weight_kg, notes. Unique (workout_id, position). Nullable unknown units use explicit `unknown` when an incline value is recorded. |
| recovery_logs | id, user_id FK, date, sleep_duration_minutes, sleep_quality, fatigue_level, muscle_soreness, finger_condition, mood, notes, created_at, updated_at. Unique (user_id, date). |
| body_metrics | id, user_id FK, measured_at, weight_kg, waist_cm, notes. Index (user_id, measured_at DESC, id). |

Types and states use database check constraints. Quantities enforce nonnegative ranges where meaningful, heart-rate order when both values exist, and scales use bounded ranges. For load, use `numeric(7,2)`; platform heights use `numeric(6,2)`; distances use `numeric(12,2)`; speed and incline use `numeric(7,2)`. API serializes finite decimals as JSON numbers.

## Measurement semantics

- `not_applicable` represents a single set without side attribution. `both` represents equal per-side measurements in one row. `left` and `right` preserve independent results under a shared logical set number. Within the same set number use either one `not_applicable` or `both` row, or up to one row per explicit side. A logical working set counts once when all recorded sides are completed and no row in the group is a warm-up.
- `weight_kg` is external added load. Null means unrecorded. Use a configuration flag for exercises where external-load volume is meaningful, and sum only completed recorded side work when load and repetitions are present. Equal unilateral `both` work contributes twice when the configured external load is defined per side.
- Climbing grades remain strings accompanied by an explicit system. Highest grade requires an ordinal table within that system and discipline. Unknown grades stay visible without entering ordinal calculations.
- Recovery dates are local calendar dates. Workout duration stays null when absent and is never inferred from cardio segment totals.

## Lifecycle

Hard deletion of an owned workout cascades through its aggregate. Deleting a custom exercise archives it and preserves past references. Referenced exercises cannot be hard-deleted. Recovery updates upsert by (user_id, date). Body metrics support explicit deletion. Archive data and fixture definitions preserve IDs, units, and dates. Provide reversals for migrations where data loss is understood and document backups before deployment.

## Personal places and automatic cardio values

Migration 00003 stores personal locations in `saved_places`. Saving a workout upserts its location within the same transaction. Each account keeps one display name per normalized name, including after the last workout at that location is deleted. A composite foreign key ties the workout and its place to the same user. Existing workouts keep their display text. Each account inherits only the places used in its own history. The old `places` catalog is retained for migration rollback.

Cardio segments store three opt-in calculation flags next to their numeric values. Old rows and historical fixtures retain their original manual values and nulls. For new segments, distance uses duration and average speed. Treadmill elevation uses the vertical component of belt distance. Percent grade is converted to an angle with arctangent and degree values are used directly. An unknown incline unit leaves elevation and calories unavailable.

The calorie estimate uses the ACSM gross treadmill walking equation (3–6 km/h, 0–15% grade). The server uses the newest body weight on or before the workout's local date. Manual values are preserved whenever automation for that field is disabled. See the [walking equation evaluation](https://pmc.ncbi.nlm.nih.gov/articles/PMC7896743/).
