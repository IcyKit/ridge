package workouts

import (
	"cmp"
	"math"
	"slices"
	"strings"
	"time"

	"ridge/internal/cardio"
	"ridge/internal/climbing"
	"ridge/internal/exercises"
	"ridge/internal/platform"

	"github.com/google/uuid"
)

var Types = []string{"strength", "climbing", "cardio", "hiking", "recovery", "other"}
var Statuses = []string{"draft", "in_progress", "completed"}

type Entry struct {
	ID         uuid.UUID       `json:"id"`
	ExerciseID uuid.UUID       `json:"exerciseId"`
	Position   int32           `json:"position"`
	Notes      *string         `json:"notes"`
	Sets       []exercises.Set `json:"sets"`
}

type Input struct {
	ID                uuid.UUID          `json:"id"`
	Type              string             `json:"type"`
	Status            string             `json:"status"`
	Title             string             `json:"title"`
	WorkoutDate       string             `json:"workoutDate"`
	StartedAt         *time.Time         `json:"startedAt"`
	FinishedAt        *time.Time         `json:"finishedAt"`
	DurationSeconds   *int32             `json:"durationSeconds"`
	Location          *string            `json:"location"`
	PlaceID           *uuid.UUID         `json:"placeId,omitempty"`
	PerceivedExertion *float64           `json:"perceivedExertion"`
	Notes             *string            `json:"notes"`
	Exercises         []Entry            `json:"exercises"`
	ClimbingDetails   *climbing.Details  `json:"climbingDetails"`
	ClimbingAttempts  []climbing.Attempt `json:"climbingAttempts"`
	CardioSegments    []cardio.Segment   `json:"cardioSegments"`
}

type Workout struct {
	Input
	Revision  int32     `json:"revision"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

func (w *Input) validate() error {
	w.Title = strings.TrimSpace(w.Title)
	if w.ID == uuid.Nil || !slices.Contains(Types, w.Type) || !slices.Contains(Statuses, w.Status) ||
		!platform.ValidText(&w.Title, 160, false) || !platform.ValidText(w.Location, 160, false) || !platform.ValidText(w.Notes, 8000, true) {
		return platform.Invalid("workout", "Invalid identifier, workout type, status, title, location, or notes.")
	}
	if _, err := platform.Date(w.WorkoutDate); err != nil {
		return platform.Invalid("workoutDate", "Expected YYYY-MM-DD.")
	}
	for _, stamp := range []*time.Time{w.StartedAt, w.FinishedAt} {
		if stamp != nil {
			if stamp.Year() < 1 || stamp.Year() > 9999 {
				return platform.Invalid("workout", "Invalid timestamp.")
			}
			*stamp = stamp.UTC().Truncate(time.Microsecond)
		}
	}
	if w.StartedAt != nil && w.FinishedAt != nil && w.FinishedAt.Before(*w.StartedAt) ||
		w.DurationSeconds != nil && *w.DurationSeconds < 0 ||
		w.PerceivedExertion != nil && (math.IsNaN(*w.PerceivedExertion) || *w.PerceivedExertion < 0 || *w.PerceivedExertion > 10) {
		return platform.Invalid("workout", "Invalid duration, start/finish times, or perceived exertion.")
	}
	if len(w.Exercises) > 100 || len(w.CardioSegments) > 100 || len(w.ClimbingAttempts) > 500 {
		return platform.Invalid("workout", "Too many records in this workout.")
	}
	if (w.ClimbingDetails != nil || len(w.ClimbingAttempts) > 0) && w.Type != "climbing" {
		return platform.Invalid("climbingAttempts", "Climbing details require a climbing workout.")
	}
	if err := w.ClimbingDetails.Validate(); err != nil {
		return err
	}
	if w.Exercises == nil {
		w.Exercises = []Entry{}
	}
	if w.ClimbingAttempts == nil {
		w.ClimbingAttempts = []climbing.Attempt{}
	}
	if w.CardioSegments == nil {
		w.CardioSegments = []cardio.Segment{}
	}
	slices.SortFunc(w.Exercises, func(a, b Entry) int { return cmp.Compare(a.Position, b.Position) })
	slices.SortFunc(w.CardioSegments, func(a, b cardio.Segment) int { return cmp.Compare(a.Position, b.Position) })
	slices.SortFunc(w.ClimbingAttempts, func(a, b climbing.Attempt) int { return cmp.Compare(a.AttemptNumber, b.AttemptNumber) })
	for i := range w.Exercises {
		e := &w.Exercises[i]
		if e.ID == uuid.Nil || e.ExerciseID == uuid.Nil || e.Position < 0 || i > 0 && e.Position == w.Exercises[i-1].Position || !platform.ValidText(e.Notes, 8000, true) {
			return platform.Invalid("exercises", "Invalid exercise, position or notes.")
		}
		if e.Sets == nil {
			e.Sets = []exercises.Set{}
		}
		slices.SortFunc(e.Sets, func(a, b exercises.Set) int {
			if a.SetNumber != b.SetNumber {
				return cmp.Compare(a.SetNumber, b.SetNumber)
			}
			return cmp.Compare(a.Side, b.Side)
		})
	}
	for i, attempt := range w.ClimbingAttempts {
		if err := attempt.Validate(); err != nil {
			return err
		}
		if i > 0 && attempt.AttemptNumber == w.ClimbingAttempts[i-1].AttemptNumber {
			return platform.Invalid("climbingAttempts", "Attempt number is repeated.")
		}
	}
	for i := range w.CardioSegments {
		segment := &w.CardioSegments[i]
		segment.ClearAutomaticValues()
		if err := segment.Validate(); err != nil {
			return err
		}
		if i > 0 && segment.Position == w.CardioSegments[i-1].Position {
			return platform.Invalid("cardioSegments", "Position is repeated.")
		}
	}
	return nil
}
