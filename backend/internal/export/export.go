package export

import (
	"bytes"
	"context"
	"encoding/csv"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"ridge/internal/auth"
	"ridge/internal/exercises"
	"ridge/internal/platform"
	"ridge/internal/recovery"
	"ridge/internal/users"
	"ridge/internal/workouts"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
)

type Service struct {
	workouts  *workouts.Service
	exercises *exercises.Service
	recovery  *recovery.Service
}

func New(w *workouts.Service, e *exercises.Service, r *recovery.Service) *Service {
	return &Service{w, e, r}
}

type archive struct {
	SchemaVersion int                   `json:"schemaVersion"`
	ExportedAt    time.Time             `json:"exportedAt"`
	User          users.Profile         `json:"user"`
	Workouts      []workouts.Workout    `json:"workouts"`
	Exercises     []exercises.Exercise  `json:"exercises"`
	Recovery      []recovery.Log        `json:"recovery"`
	BodyMetrics   []recovery.BodyMetric `json:"bodyMetrics"`
}

func fetchAll[T any](get func(platform.Page) ([]T, error)) ([]T, error) {
	value := []T{}
	page := platform.Page{Limit: 100}
	for {
		items, err := get(page)
		if err != nil {
			return nil, err
		}
		if len(items) <= page.Limit {
			return append(value, items...), nil
		}
		value = append(value, items[:page.Limit]...)
		page.Offset += page.Limit
	}
}

func (s *Service) collect(ctx context.Context, user users.Profile) (archive, error) {
	data := archive{SchemaVersion: 1, ExportedAt: time.Now().UTC(), User: user, Exercises: []exercises.Exercise{}}
	items, err := s.workouts.All(ctx, user.ID, "", "", platform.Page{})
	if err != nil {
		return data, err
	}
	data.Workouts = items
	inUse := map[uuid.UUID]bool{}
	for _, workout := range items {
		for _, entry := range workout.Exercises {
			inUse[entry.ExerciseID] = true
		}
	}
	catalog, err := fetchAll(func(p platform.Page) ([]exercises.Exercise, error) {
		return s.exercises.List(ctx, user.ID, "", "", true, p)
	})
	if err != nil {
		return data, err
	}
	for _, item := range catalog {
		if item.OwnerUserID != nil || inUse[item.ID] {
			data.Exercises = append(data.Exercises, item)
		}
	}
	data.Recovery, err = fetchAll(func(p platform.Page) ([]recovery.Log, error) { return s.recovery.Logs(ctx, user.ID, p) })
	if err != nil {
		return data, err
	}
	data.BodyMetrics, err = fetchAll(func(p platform.Page) ([]recovery.BodyMetric, error) { return s.recovery.Metrics(ctx, user, p) })
	return data, err
}

func (s *Service) Register(r chi.Router) {
	r.Get("/export/json", s.jsonHTTP)
	r.Get("/export/csv", s.csvHTTP)
}

func (s *Service) jsonHTTP(w http.ResponseWriter, r *http.Request) {
	data, err := s.collect(r.Context(), auth.User(r))
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	w.Header().Set("Content-Disposition", `attachment; filename="ridge-export.json"`)
	platform.JSON(w, 200, data)
}

func safeText(value string) string {
	trimmed := strings.TrimLeft(value, " \t\r\n")
	if len(trimmed) > 0 && strings.ContainsRune("=+-@", rune(trimmed[0])) || strings.HasPrefix(value, "\t") || strings.HasPrefix(value, "\r") {
		return "'" + value
	}
	return value
}

func text(value *string) string {
	if value == nil {
		return ""
	}
	return safeText(*value)
}
func number[T ~int16 | ~int32 | ~float64](value *T) string {
	if value == nil {
		return ""
	}
	return fmt.Sprint(*value)
}
func timestamp(value *time.Time) string {
	if value == nil {
		return ""
	}
	return value.UTC().Format(time.RFC3339Nano)
}

var csvTables = map[string][]string{
	"workouts":          {"workout_id", "workout_date", "type", "status", "title", "started_at_utc", "finished_at_utc", "duration_seconds", "location", "perceived_exertion", "notes"},
	"exercise_sets":     {"workout_id", "workout_date", "workout_exercise_id", "exercise_id", "exercise_name", "set_id", "set_number", "side", "repetitions", "external_weight_kg", "duration_seconds", "platform_height_cm", "distance_meters", "rpe", "rest_seconds", "is_warmup", "is_completed", "notes"},
	"climbing_attempts": {"workout_id", "workout_date", "attempt_id", "attempt_number", "climbing_type", "route_name", "route_color", "grading_system", "grade", "result", "style", "duration_seconds", "notes"},
	"recovery":          {"recovery_id", "date", "sleep_duration_minutes", "sleep_quality", "fatigue", "muscle_soreness", "finger_condition", "mood", "notes"},
	"body_metrics":      {"metric_id", "measured_at_utc", "weight_kg", "waist_cm", "notes"},
}

func writeCSV(writer *csv.Writer, table string, data archive) {
	_ = writer.Write(csvTables[table])
	switch table {
	case "workouts":
		for _, v := range data.Workouts {
			_ = writer.Write([]string{v.ID.String(), v.WorkoutDate, v.Type, v.Status, safeText(v.Title), timestamp(v.StartedAt), timestamp(v.FinishedAt), number(v.DurationSeconds), text(v.Location), number(v.PerceivedExertion), text(v.Notes)})
		}
	case "exercise_sets":
		names := map[uuid.UUID]string{}
		for _, e := range data.Exercises {
			names[e.ID] = e.Name
		}
		for _, v := range data.Workouts {
			for _, entry := range v.Exercises {
				for _, set := range entry.Sets {
					_ = writer.Write([]string{v.ID.String(), v.WorkoutDate, entry.ID.String(), entry.ExerciseID.String(), safeText(names[entry.ExerciseID]), set.ID.String(), fmt.Sprint(set.SetNumber), set.Side,
						number(set.Repetitions), number(set.WeightKg), number(set.DurationSeconds), number(set.PlatformHeightCm), number(set.DistanceMeters), number(set.RPE), number(set.RestSeconds),
						strconv.FormatBool(set.IsWarmup), strconv.FormatBool(set.IsCompleted), text(set.Notes)})
				}
			}
		}
	case "climbing_attempts":
		for _, v := range data.Workouts {
			for _, a := range v.ClimbingAttempts {
				_ = writer.Write([]string{v.ID.String(), v.WorkoutDate, a.ID.String(), fmt.Sprint(a.AttemptNumber), a.ClimbingType, text(a.RouteName), text(a.RouteColor), text(a.GradingSystem), text(a.Grade), a.Result, text(a.Style), number(a.DurationSeconds), text(a.Notes)})
			}
		}
	case "recovery":
		for _, v := range data.Recovery {
			_ = writer.Write([]string{v.ID.String(), v.Date, number(v.SleepDurationMinutes), number(v.SleepQuality), number(v.FatigueLevel), number(v.MuscleSoreness), text(v.FingerCondition), number(v.Mood), text(v.Notes)})
		}
	case "body_metrics":
		for _, v := range data.BodyMetrics {
			_ = writer.Write([]string{v.ID.String(), timestamp(&v.MeasuredAt), number(&v.WeightKg), number(v.WaistCm), text(v.Notes)})
		}
	}
}

func (s *Service) csvHTTP(w http.ResponseWriter, r *http.Request) {
	table := r.URL.Query().Get("table")
	if _, ok := csvTables[table]; !ok {
		platform.Fail(w, r, &platform.Problem{Status: 400, Code: "invalid_table", Message: "Unknown export table."})
		return
	}
	data, err := s.collect(r.Context(), auth.User(r))
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	var output bytes.Buffer
	writer := csv.NewWriter(&output)
	writeCSV(writer, table, data)
	writer.Flush()
	if err := writer.Error(); err != nil {
		platform.Fail(w, r, err)
		return
	}
	w.Header().Set("Content-Disposition", `attachment; filename="ridge-`+table+`.csv"`)
	w.Header().Set("Content-Type", "text/csv; charset=utf-8")
	_, _ = output.WriteTo(w)
}
