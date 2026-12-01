package workouts

import (
	"context"
	"encoding/json"
	"errors"

	"ridge/internal/places"
	"ridge/internal/platform"
	"ridge/internal/platform/store"
	"ridge/internal/users"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

const workoutProjection = `SELECT jsonb_build_object(
	'id', w.id, 'type', w.type, 'status', w.status, 'title', w.title, 'workoutDate', w.workout_date,
	'startedAt', w.started_at, 'finishedAt', w.finished_at, 'durationSeconds', w.duration_seconds,
	'location', w.location, 'placeId', w.place_id, 'perceivedExertion', w.perceived_exertion, 'notes', w.notes,
	'revision', w.revision, 'createdAt', w.created_at, 'updatedAt', w.updated_at,
	'exercises', COALESCE((SELECT jsonb_agg(jsonb_build_object(
		'id', e.id, 'exerciseId', e.exercise_id, 'position', e.position, 'notes', e.notes,
		'sets', COALESCE((SELECT jsonb_agg(jsonb_build_object(
			'id', s.id, 'setNumber', s.set_number, 'repetitions', s.repetitions, 'weightKg', s.weight_kg,
			'durationSeconds', s.duration_seconds, 'platformHeightCm', s.platform_height_cm,
			'distanceMeters', s.distance_meters, 'side', s.side, 'rpe', s.rpe, 'restSeconds', s.rest_seconds,
			'isWarmup', s.is_warmup, 'isCompleted', s.is_completed, 'notes', s.notes
		) ORDER BY s.set_number, s.side) FROM exercise_sets s WHERE s.workout_exercise_id = e.id), '[]'::jsonb)
	) ORDER BY e.position) FROM workout_exercises e WHERE e.workout_id = w.id), '[]'::jsonb),
	'climbingDetails', (SELECT jsonb_build_object(
		'technicalObservations', d.technical_observations, 'coachFeedback', d.coach_feedback,
		'fearOfHeight', d.fear_of_height, 'fingerFatigue', d.finger_fatigue, 'forearmFatigue', d.forearm_fatigue
	) FROM climbing_details d WHERE d.workout_id = w.id),
	'climbingAttempts', COALESCE((SELECT jsonb_agg(jsonb_build_object(
		'id', a.id, 'routeName', a.route_name, 'routeColor', a.route_color, 'gradingSystem', a.grading_system,
		'grade', a.grade, 'climbingType', a.climbing_type, 'attemptNumber', a.attempt_number,
		'result', a.result, 'style', a.style, 'durationSeconds', a.duration_seconds, 'notes', a.notes
	) ORDER BY a.attempt_number) FROM climbing_attempts a WHERE a.workout_id = w.id), '[]'::jsonb),
	'cardioSegments', COALESCE((SELECT jsonb_agg(jsonb_build_object(
		'id', c.id, 'position', c.position, 'activityType', c.activity_type,
		'durationSeconds', c.duration_seconds, 'distanceMeters', c.distance_meters, 'averageSpeedKmh', c.average_speed_kmh,
		'inclineValue', c.incline_value, 'inclineUnit', c.incline_unit, 'elevationGainMeters', c.elevation_gain_meters,
		'averageHeartRate', c.average_heart_rate, 'maxHeartRate', c.max_heart_rate, 'calories', c.calories,
		'backpackWeightKg', c.backpack_weight_kg, 'notes', c.notes,
		'autoDistance', c.auto_distance, 'autoElevation', c.auto_elevation, 'autoCalories', c.auto_calories
	) ORDER BY c.position) FROM cardio_segments c WHERE c.workout_id = w.id), '[]'::jsonb)
) FROM workouts w `

func get(ctx context.Context, db store.DBTX, user, id uuid.UUID) (Workout, error) {
	var bytes []byte
	if err := db.QueryRow(ctx, workoutProjection+"WHERE w.id=$1 AND w.user_id=$2", id, user).Scan(&bytes); err != nil {
		return Workout{}, err
	}
	var workout Workout
	err := json.Unmarshal(bytes, &workout)
	return workout, err
}

func replaceChildren(ctx context.Context, db store.DBTX, w Input) error {
	for _, query := range []string{
		"DELETE FROM workout_exercises WHERE workout_id=$1", "DELETE FROM climbing_attempts WHERE workout_id=$1",
		"DELETE FROM climbing_details WHERE workout_id=$1", "DELETE FROM cardio_segments WHERE workout_id=$1",
	} {
		if _, err := db.Exec(ctx, query, w.ID); err != nil {
			return err
		}
	}
	for _, entry := range w.Exercises {
		if _, err := db.Exec(ctx, `INSERT INTO workout_exercises (id, workout_id, exercise_id, position, notes)
			VALUES ($1,$2,$3,$4,$5)`, entry.ID, w.ID, entry.ExerciseID, entry.Position, entry.Notes); err != nil {
			return err
		}
		for _, set := range entry.Sets {
			if _, err := db.Exec(ctx, `INSERT INTO exercise_sets (id,workout_exercise_id,set_number,repetitions,weight_kg,duration_seconds,
				platform_height_cm,distance_meters,side,rpe,rest_seconds,is_warmup,is_completed,notes)
				VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`, set.ID, entry.ID, set.SetNumber, set.Repetitions, set.WeightKg, set.DurationSeconds,
				set.PlatformHeightCm, set.DistanceMeters, set.Side, set.RPE, set.RestSeconds, set.IsWarmup, set.IsCompleted, set.Notes); err != nil {
				return err
			}
		}
	}
	if d := w.ClimbingDetails; d != nil {
		if _, err := db.Exec(ctx, `INSERT INTO climbing_details (workout_id,technical_observations,coach_feedback,fear_of_height,finger_fatigue,forearm_fatigue)
			VALUES ($1,$2,$3,$4,$5,$6)`, w.ID, d.TechnicalObservations, d.CoachFeedback, d.FearOfHeight, d.FingerFatigue, d.ForearmFatigue); err != nil {
			return err
		}
	}
	for _, a := range w.ClimbingAttempts {
		if _, err := db.Exec(ctx, `INSERT INTO climbing_attempts (id,workout_id,route_name,route_color,grading_system,grade,climbing_type,attempt_number,result,style,duration_seconds,notes)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`, a.ID, w.ID, a.RouteName, a.RouteColor, a.GradingSystem, a.Grade, a.ClimbingType, a.AttemptNumber, a.Result, a.Style, a.DurationSeconds, a.Notes); err != nil {
			return err
		}
	}
	for _, s := range w.CardioSegments {
		if _, err := db.Exec(ctx, `INSERT INTO cardio_segments (id,workout_id,position,activity_type,duration_seconds,distance_meters,average_speed_kmh,
			incline_value,incline_unit,elevation_gain_meters,average_heart_rate,max_heart_rate,calories,backpack_weight_kg,notes,auto_distance,auto_elevation,auto_calories)
			VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)`, s.ID, w.ID, s.Position, s.ActivityType, s.DurationSeconds, s.DistanceMeters,
			s.AverageSpeedKmh, s.InclineValue, s.InclineUnit, s.ElevationGainMeters, s.AverageHeartRate, s.MaxHeartRate, s.Calories, s.BackpackWeightKg, s.Notes, s.AutoDistance, s.AutoElevation, s.AutoCalories); err != nil {
			return err
		}
	}
	return nil
}

func resolvePlace(ctx context.Context, db store.DBTX, user uuid.UUID, w *Input) error {
	if w.PlaceID == nil {
		if w.Location == nil {
			return nil
		}
		place, err := places.Save(ctx, db, user, *w.Location)
		if err != nil {
			return err
		}
		w.PlaceID, w.Location = &place.ID, &place.Name
		return nil
	}
	name, err := store.New(db).SavedPlaceName(ctx, store.SavedPlaceNameParams{UserID: users.DBID(user), ID: users.DBID(*w.PlaceID)})
	if errors.Is(err, pgx.ErrNoRows) {
		return platform.Invalid("placeId", "The selected place is unavailable.")
	}
	if err != nil {
		return err
	}
	w.Location = &name
	return nil
}

func estimateCardio(ctx context.Context, db store.DBTX, user uuid.UUID, w *Input) error {
	var weight *float64
	for _, segment := range w.CardioSegments {
		if segment.CanEstimateCalories() {
			err := db.QueryRow(ctx, `
				SELECT m.weight_kg FROM body_metrics m JOIN users u ON u.id=m.user_id
				WHERE m.user_id=$1 AND m.measured_at < ((($2::text::date + 1)::timestamp) AT TIME ZONE u.timezone)
				ORDER BY m.measured_at DESC, m.id LIMIT 1`, user, w.WorkoutDate).Scan(&weight)
			if err != nil && !errors.Is(err, pgx.ErrNoRows) {
				return err
			}
			break
		}
	}
	for i := range w.CardioSegments {
		w.CardioSegments[i].Estimate(weight)
	}
	return nil
}
