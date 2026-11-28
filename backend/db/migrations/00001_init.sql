-- +goose Up
CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text UNIQUE NOT NULL CHECK (email = lower(email) AND length(email) BETWEEN 3 AND 254),
    password_hash text NOT NULL,
    display_name text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 160),
    timezone text NOT NULL CHECK (length(timezone) BETWEEN 1 AND 160),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    token_hash bytea UNIQUE NOT NULL CHECK (octet_length(token_hash) = 32),
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (expires_at > created_at)
);
CREATE INDEX sessions_user_idx ON sessions (user_id);
CREATE INDEX sessions_expiry_idx ON sessions (expires_at);

CREATE TABLE workouts (
    id uuid PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    type text NOT NULL CHECK (type IN ('strength','climbing','cardio','hiking','recovery','other')),
    status text NOT NULL CHECK (status IN ('draft','in_progress','completed')),
    title text NOT NULL CHECK (length(title) BETWEEN 1 AND 160),
    workout_date date NOT NULL,
    started_at timestamptz,
    finished_at timestamptz,
    duration_seconds integer CHECK (duration_seconds >= 0),
    location text CHECK (length(location) <= 160),
    perceived_exertion numeric(4,2) CHECK (perceived_exertion BETWEEN 0 AND 10),
    notes text CHECK (length(notes) <= 8000),
    revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
    creation_payload_hash bytea NOT NULL CHECK (octet_length(creation_payload_hash) = 32),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CHECK (finished_at >= started_at)
);
CREATE INDEX workouts_user_date_idx ON workouts (user_id, workout_date DESC, id);
CREATE INDEX workouts_user_type_date_idx ON workouts (user_id, type, workout_date DESC);

CREATE TABLE exercises (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_user_id uuid REFERENCES users ON DELETE CASCADE,
    name text NOT NULL CHECK (length(name) BETWEEN 1 AND 160),
    slug text NOT NULL CHECK (length(slug) <= 100 AND slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    description text,
    muscle_groups text[] NOT NULL DEFAULT '{}',
    equipment text[] NOT NULL DEFAULT '{}',
    instructions text,
    measurement_config jsonb NOT NULL CHECK (jsonb_typeof(measurement_config) = 'object'),
    is_archived boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX exercises_builtin_slug_idx ON exercises (slug) WHERE owner_user_id IS NULL;
CREATE UNIQUE INDEX exercises_owner_slug_idx ON exercises (owner_user_id, slug) WHERE owner_user_id IS NOT NULL;

CREATE TABLE workout_exercises (
    id uuid PRIMARY KEY,
    workout_id uuid NOT NULL REFERENCES workouts ON DELETE CASCADE,
    exercise_id uuid NOT NULL REFERENCES exercises ON DELETE NO ACTION,
    position integer NOT NULL CHECK (position >= 0),
    notes text CHECK (length(notes) <= 8000),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (workout_id, position)
);
CREATE INDEX workout_exercises_exercise_idx ON workout_exercises (exercise_id);
CREATE TABLE exercise_sets (
    id uuid PRIMARY KEY,
    workout_exercise_id uuid NOT NULL REFERENCES workout_exercises ON DELETE CASCADE,
    set_number integer NOT NULL CHECK (set_number > 0),
    repetitions integer CHECK (repetitions > 0),
    weight_kg numeric(7,2) CHECK (weight_kg >= 0),
    duration_seconds integer CHECK (duration_seconds > 0),
    platform_height_cm numeric(6,2) CHECK (platform_height_cm > 0),
    distance_meters numeric(12,2) CHECK (distance_meters > 0),
    side text NOT NULL CHECK (side IN ('left','right','both','not_applicable')),
    rpe numeric(4,2) CHECK (rpe BETWEEN 0 AND 10),
    rest_seconds integer CHECK (rest_seconds >= 0),
    is_warmup boolean NOT NULL,
    is_completed boolean NOT NULL,
    notes text CHECK (length(notes) <= 8000),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (workout_exercise_id, set_number, side)
);

CREATE TABLE climbing_details (
    workout_id uuid PRIMARY KEY REFERENCES workouts ON DELETE CASCADE,
    technical_observations text CHECK (length(technical_observations) <= 8000),
    coach_feedback text CHECK (length(coach_feedback) <= 8000),
    fear_of_height smallint CHECK (fear_of_height BETWEEN 1 AND 5),
    finger_fatigue smallint CHECK (finger_fatigue BETWEEN 1 AND 5),
    forearm_fatigue smallint CHECK (forearm_fatigue BETWEEN 1 AND 5)
);
CREATE TABLE climbing_attempts (
    id uuid PRIMARY KEY,
    workout_id uuid NOT NULL REFERENCES workouts ON DELETE CASCADE,
    route_name text CHECK (length(route_name) <= 160),
    route_color text CHECK (length(route_color) <= 160),
    grading_system text CHECK (grading_system IN ('french','fontainebleau','v_scale','yds')),
    grade text CHECK (length(grade) BETWEEN 1 AND 24),
    climbing_type text NOT NULL CHECK (climbing_type IN ('bouldering','auto_belay','top_rope','lead')),
    attempt_number integer NOT NULL CHECK (attempt_number > 0),
    result text NOT NULL CHECK (result IN ('completed','incomplete')),
    style text CHECK (style IN ('onsight','flash','redpoint','other')),
    duration_seconds integer CHECK (duration_seconds > 0),
    notes text CHECK (length(notes) <= 8000),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (workout_id, attempt_number),
    CHECK ((grade IS NULL) = (grading_system IS NULL)),
    CHECK (style IS NULL OR result = 'completed')
);
CREATE TABLE cardio_segments (
    id uuid PRIMARY KEY,
    workout_id uuid NOT NULL REFERENCES workouts ON DELETE CASCADE,
    position integer NOT NULL CHECK (position >= 0),
    activity_type text NOT NULL CHECK (activity_type IN ('treadmill_walk','running','cycling','hiking','swimming','kayaking','other')),
    duration_seconds integer CHECK (duration_seconds > 0),
    distance_meters numeric(12,2) CHECK (distance_meters >= 0),
    average_speed_kmh numeric(7,2) CHECK (average_speed_kmh >= 0),
    incline_value numeric(7,2) CHECK (incline_value BETWEEN -100 AND 100),
    incline_unit text CHECK (incline_unit IN ('percent','degrees','unknown')),
    elevation_gain_meters numeric(9,2) CHECK (elevation_gain_meters >= 0),
    average_heart_rate integer CHECK (average_heart_rate BETWEEN 1 AND 300),
    max_heart_rate integer CHECK (max_heart_rate BETWEEN 1 AND 300),
    calories integer CHECK (calories >= 0),
    backpack_weight_kg numeric(7,2) CHECK (backpack_weight_kg >= 0),
    notes text CHECK (length(notes) <= 8000),
    UNIQUE (workout_id, position),
    CHECK (max_heart_rate >= average_heart_rate),
    CHECK ((incline_value IS NULL) = (incline_unit IS NULL))
);
CREATE TABLE recovery_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    date date NOT NULL,
    sleep_duration_minutes integer CHECK (sleep_duration_minutes BETWEEN 0 AND 1440),
    sleep_quality smallint CHECK (sleep_quality BETWEEN 1 AND 5),
    fatigue_level smallint CHECK (fatigue_level BETWEEN 1 AND 5),
    muscle_soreness smallint CHECK (muscle_soreness BETWEEN 1 AND 5),
    finger_condition text CHECK (finger_condition IN ('normal','fatigued','pain')),
    mood smallint CHECK (mood BETWEEN 1 AND 5),
    notes text CHECK (length(notes) <= 8000),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, date)
);
CREATE TABLE body_metrics (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
    measured_at timestamptz NOT NULL,
    weight_kg numeric(7,2) NOT NULL CHECK (weight_kg > 0),
    waist_cm numeric(7,2) CHECK (waist_cm > 0),
    notes text CHECK (length(notes) <= 8000)
);
CREATE INDEX body_metrics_user_measured_idx ON body_metrics (user_id, measured_at DESC, id);

-- +goose Down
DROP TABLE body_metrics, recovery_logs, cardio_segments, climbing_attempts, climbing_details, exercise_sets, workout_exercises, exercises, workouts, sessions, users;
