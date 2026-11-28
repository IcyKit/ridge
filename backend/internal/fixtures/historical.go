package fixtures

import (
	"context"

	"ridge/internal/cardio"
	"ridge/internal/exercises"
	"ridge/internal/workouts"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

func Historical(ctx context.Context, pool *pgxpool.Pool, user uuid.UUID) (workouts.Workout, error) {
	if err := exercises.Seed(ctx, pool); err != nil {
		return workouts.Workout{}, err
	}
	id := uuid.NewSHA1(user, []byte("historical-core-2026-11-25"))
	data := workouts.Input{
		ID: id, Type: "strength", Status: "completed", Title: "Кор и поясница", WorkoutDate: "2026-11-25",
		CardioSegments: []cardio.Segment{{ID: uuid.NewSHA1(id, []byte("treadmill")), ActivityType: "treadmill_walk", Position: 0,
			DurationSeconds: ptr(int32(480)), AverageSpeedKmh: ptr(5.5), InclineValue: ptr(5.0), InclineUnit: ptr("unknown")}},
	}
	entries := []struct {
		slug     string
		side     string
		reps     *int32
		weight   *float64
		duration *int32
		height   []float64
		note     *string
	}{
		{slug: "step-ups", side: "both", reps: ptr(int32(10)), height: []float64{75, 75, 50},
			note: ptr("На третьем подходе снизил высоту платформы до 50 см, поскольку заметил, что отталкиваюсь ногой от пола. На меньшей высоте техника стала лучше.")},
		{slug: "horizontal-back-extensions", side: "not_applicable", reps: ptr(int32(12)), weight: ptr(10.0)},
		{slug: "incline-plank-shoulder-taps", side: "both", reps: ptr(int32(10))},
		{slug: "dead-bug", side: "both", reps: ptr(int32(7)), note: ptr("Больше повторений выполнить не получилось. Тяжело спине и прессу.")},
		{slug: "side-plank", side: "both", duration: ptr(int32(25))},
		{slug: "bird-dog", side: "both", reps: ptr(int32(8))},
	}
	for index, input := range entries {
		entry := workouts.Entry{ID: uuid.NewSHA1(id, []byte(input.slug)), Position: int32(index), Notes: input.note}
		if err := pool.QueryRow(ctx, "SELECT id FROM exercises WHERE owner_user_id IS NULL AND slug=$1", input.slug).Scan(&entry.ExerciseID); err != nil {
			return workouts.Workout{}, err
		}
		for set := range 3 {
			values := exercises.Set{ID: uuid.NewSHA1(entry.ID, []byte{byte(set + 1)}), SetNumber: int32(set + 1), Side: input.side,
				Repetitions: input.reps, WeightKg: input.weight, DurationSeconds: input.duration, IsCompleted: true}
			if input.height != nil {
				values.PlatformHeightCm = &input.height[set]
			}
			entry.Sets = append(entry.Sets, values)
		}
		data.Exercises = append(data.Exercises, entry)
	}
	workout, _, err := workouts.New(pool).Create(ctx, user, data)
	return workout, err
}

func ptr[T any](value T) *T { return &value }
