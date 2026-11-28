package analytics

import (
	"testing"
	"time"

	"ridge/internal/exercises"
	"ridge/internal/workouts"

	"github.com/google/uuid"
)

func TestOverviewWithIncompleteMeasurements(t *testing.T) {
	today := time.Date(2026, 11, 26, 12, 0, 0, 0, time.UTC)
	items := []workouts.Workout{
		{Input: workouts.Input{Status: "completed", Type: "strength", WorkoutDate: "2026-11-25",
			Exercises: []workouts.Entry{{Sets: []exercises.Set{
				{SetNumber: 1, Side: "left", IsCompleted: true}, {SetNumber: 1, Side: "right", IsCompleted: true},
				{SetNumber: 2, Side: "both", IsCompleted: true, IsWarmup: true}, {SetNumber: 3, Side: "both"},
			}}},
		}},
		{Input: workouts.Input{Status: "completed", Type: "cardio", WorkoutDate: "2026-11-24", DurationSeconds: ptr(int32(720))}},
		{Input: workouts.Input{Status: "draft", Type: "strength", WorkoutDate: "2026-11-26"}},
	}
	stats := OverviewFor(items, today)
	if stats.WeekCount != 2 || stats.MonthCount != 2 || stats.TrainingStreakDays != 2 || stats.WorkoutsPerWeek != .5 ||
		stats.DurationKnownCount != 1 || stats.DurationSeconds != 720 || stats.CompletedWorkingSets != 1 {
		t.Fatalf("unexpected summary: %+v", stats)
	}
}

func TestUnilateralVolume(t *testing.T) {
	id := uuid.New()
	exercise := exercises.Exercise{ID: id, Input: exercises.Input{MeasurementConfig: exercises.Config{ExternalLoadVolume: true}}}
	items := []workouts.Workout{{Input: workouts.Input{Exercises: []workouts.Entry{{ExerciseID: id, Sets: []exercises.Set{
		{SetNumber: 1, Side: "both", Repetitions: ptr(int32(8)), WeightKg: ptr(10.0), IsCompleted: true},
		{SetNumber: 2, Side: "left", Repetitions: ptr(int32(4)), WeightKg: ptr(5.0), IsCompleted: true},
		{SetNumber: 2, Side: "right", Repetitions: ptr(int32(3)), WeightKg: ptr(6.0), IsCompleted: true},
		{SetNumber: 3, Side: "both", Repetitions: ptr(int32(20)), WeightKg: ptr(40.0), IsCompleted: true, IsWarmup: true},
	}}}}}}
	records, history := ExerciseHistory(items, exercise)
	if *records.MaxWeightKg != 10 || *records.MaxRepetitions != 8 || *history[0].VolumeKg != 198 {
		t.Fatal("volume or working-set record is incorrect")
	}
}

func ptr[T any](value T) *T { return &value }
