package analytics

import (
	"cmp"
	"net/http"
	"slices"
	"strings"
	"time"

	"ridge/internal/auth"
	"ridge/internal/cardio"
	"ridge/internal/climbing"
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

func (s *Service) Register(r chi.Router) {
	r.Get("/analytics/overview", s.overviewHTTP)
	r.Get("/analytics/exercises/{id}", s.exerciseHTTP)
	r.Get("/analytics/climbing", s.climbingHTTP)
	r.Get("/analytics/cardio", s.cardioHTTP)
	r.Get("/analytics/recovery", s.recovery.LogsHTTP)
	r.Get("/analytics/body-metrics", s.bodyHTTP)
}

type TypeCount struct {
	Type  string `json:"type"`
	Count int    `json:"count"`
}

type Overview struct {
	WeekCount            int         `json:"weekCount"`
	MonthCount           int         `json:"monthCount"`
	WorkoutsPerWeek      float64     `json:"workoutsPerWeek"`
	TrainingStreakDays   int         `json:"trainingStreakDays"`
	DurationSeconds      int64       `json:"durationSeconds"`
	DurationKnownCount   int         `json:"durationKnownCount"`
	CompletedWorkingSets int         `json:"completedWorkingSets"`
	Distribution         []TypeCount `json:"distribution"`
}

func OverviewFor(items []workouts.Workout, today time.Time) Overview {
	value := Overview{Distribution: []TypeCount{}}
	todayKey := today.Format(time.DateOnly)
	monday := today.AddDate(0, 0, -((int(today.Weekday()) + 6) % 7)).Format(time.DateOnly)
	month := todayKey[:7]
	cut := today.AddDate(0, 0, -27).Format(time.DateOnly)
	counts := map[string]int{}
	days := map[string]bool{}
	var past28 int
	for _, workout := range items {
		if workout.Status != "completed" || workout.WorkoutDate > todayKey {
			continue
		}
		counts[workout.Type]++
		days[workout.WorkoutDate] = true
		if workout.WorkoutDate >= monday {
			value.WeekCount++
		}
		if strings.HasPrefix(workout.WorkoutDate, month) {
			value.MonthCount++
		}
		if workout.WorkoutDate >= cut {
			past28++
		}
		if workout.DurationSeconds != nil {
			value.DurationSeconds += int64(*workout.DurationSeconds)
			value.DurationKnownCount++
		}
		for _, entry := range workout.Exercises {
			value.CompletedWorkingSets += exercises.WorkingSets(entry.Sets)
		}
	}
	value.WorkoutsPerWeek = float64(past28) / 4
	streak := today
	if !days[todayKey] {
		streak = streak.AddDate(0, 0, -1)
	}
	for days[streak.Format(time.DateOnly)] {
		value.TrainingStreakDays++
		streak = streak.AddDate(0, 0, -1)
	}
	for _, kind := range workouts.Types {
		if count := counts[kind]; count > 0 {
			value.Distribution = append(value.Distribution, TypeCount{kind, count})
		}
	}
	return value
}

func (s *Service) overviewHTTP(w http.ResponseWriter, r *http.Request) {
	user := auth.User(r)
	items, err := s.workouts.All(r.Context(), user.ID, "", "completed", platform.Page{})
	platform.Respond(w, r, 200, OverviewFor(items, time.Now().In(users.Location(user))), err)
}

type ExerciseRecords struct {
	MaxWeightKg         *float64 `json:"maxWeightKg,omitempty"`
	MaxRepetitions      *int32   `json:"maxRepetitions,omitempty"`
	MaxDurationSeconds  *int32   `json:"maxDurationSeconds,omitempty"`
	MaxPlatformHeightCm *float64 `json:"maxPlatformHeightCm,omitempty"`
	MaxDistanceMeters   *float64 `json:"maxDistanceMeters,omitempty"`
}

type ExerciseItem struct {
	WorkoutID uuid.UUID       `json:"workoutId"`
	Date      string          `json:"date"`
	Sets      []exercises.Set `json:"sets"`
	VolumeKg  *float64        `json:"volumeKg"`
}

func maxValue[T cmp.Ordered](previous, next *T) *T {
	if next != nil && (previous == nil || *next > *previous) {
		return next
	}
	return previous
}

func ExerciseHistory(items []workouts.Workout, exercise exercises.Exercise) (ExerciseRecords, []ExerciseItem) {
	history := []ExerciseItem{}
	records := ExerciseRecords{}
	for _, workout := range items {
		var sets []exercises.Set
		for _, entry := range workout.Exercises {
			if entry.ExerciseID == exercise.ID {
				sets = append(sets, entry.Sets...)
			}
		}
		if len(sets) == 0 {
			continue
		}
		item := ExerciseItem{WorkoutID: workout.ID, Date: workout.WorkoutDate, Sets: sets}
		var volume float64
		knownVolume := false
		for _, set := range sets {
			if !set.IsCompleted || set.IsWarmup {
				continue
			}
			records.MaxWeightKg = maxValue(records.MaxWeightKg, set.WeightKg)
			records.MaxRepetitions = maxValue(records.MaxRepetitions, set.Repetitions)
			records.MaxDurationSeconds = maxValue(records.MaxDurationSeconds, set.DurationSeconds)
			records.MaxPlatformHeightCm = maxValue(records.MaxPlatformHeightCm, set.PlatformHeightCm)
			records.MaxDistanceMeters = maxValue(records.MaxDistanceMeters, set.DistanceMeters)
			if exercise.MeasurementConfig.ExternalLoadVolume && set.WeightKg != nil && set.Repetitions != nil {
				knownVolume = true
				value := *set.WeightKg * float64(*set.Repetitions)
				if set.Side == "both" {
					value *= 2
				}
				volume += value
			}
		}
		if knownVolume {
			item.VolumeKg = &volume
		}
		history = append(history, item)
	}
	return records, history
}

func (s *Service) exerciseHTTP(w http.ResponseWriter, r *http.Request) {
	p, err := platform.ParsePage(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	id, err := platform.RouteID(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	user := auth.User(r).ID
	exercise, err := s.exercises.Get(r.Context(), user, id)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	items, err := s.workouts.All(r.Context(), user, "", "completed", p)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	records, history := ExerciseHistory(items, exercise)
	platform.JSON(w, 200, struct {
		Exercise exercises.Exercise `json:"exercise"`
		Records  ExerciseRecords    `json:"records"`
		platform.Collection[ExerciseItem]
	}{exercise, records, platform.TrimPage(history, p)})
}

type Grade struct {
	Grade     string `json:"grade"`
	Attempts  int    `json:"attempts"`
	Completed int    `json:"completed"`
}

type ClimbingGroup struct {
	ClimbingType      string   `json:"climbingType"`
	GradingSystem     *string  `json:"gradingSystem"`
	Attempts          int      `json:"attempts"`
	Completed         int      `json:"completed"`
	SuccessRate       *float64 `json:"successRate"`
	HighestGrade      *string  `json:"highestGrade"`
	GradeDistribution []Grade  `json:"gradeDistribution"`
}

type ClimbingItem struct {
	WorkoutID uuid.UUID        `json:"workoutId"`
	Date      string           `json:"date"`
	Attempt   climbing.Attempt `json:"attempt"`
}

type ClimbingStats struct {
	Attempts    int             `json:"attempts"`
	Completed   int             `json:"completed"`
	SuccessRate *float64        `json:"successRate"`
	Groups      []ClimbingGroup `json:"groups"`
	platform.Collection[ClimbingItem]
}

func ratio(completed, attempts int) *float64 {
	if attempts == 0 {
		return nil
	}
	value := float64(completed) / float64(attempts)
	return &value
}

func climbingHistory(items []workouts.Workout, p platform.Page) ClimbingStats {
	type key struct{ discipline, system string }
	type totals struct {
		group  ClimbingGroup
		grades map[string]*Grade
		rank   int
	}
	byGroup := map[key]*totals{}
	history := []ClimbingItem{}
	value := ClimbingStats{Groups: []ClimbingGroup{}}
	for _, workout := range items {
		for _, attempt := range workout.ClimbingAttempts {
			history = append(history, ClimbingItem{workout.ID, workout.WorkoutDate, attempt})
			k := key{discipline: attempt.ClimbingType}
			if attempt.GradingSystem != nil {
				k.system = *attempt.GradingSystem
			}
			group := byGroup[k]
			if group == nil {
				group = &totals{group: ClimbingGroup{ClimbingType: k.discipline, GradingSystem: attempt.GradingSystem, GradeDistribution: []Grade{}}, grades: map[string]*Grade{}}
				byGroup[k] = group
			}
			group.group.Attempts++
			value.Attempts++
			success := attempt.Result == "completed"
			if success {
				group.group.Completed++
				value.Completed++
			}
			if attempt.Grade == nil {
				continue
			}
			label := strings.ToLower(strings.TrimSpace(*attempt.Grade))
			grade := group.grades[label]
			if grade == nil {
				grade = &Grade{Grade: *attempt.Grade}
				group.grades[label] = grade
			}
			grade.Attempts++
			if success {
				grade.Completed++
				rank, known := climbing.Rank(k.system, label)
				if known && (group.group.HighestGrade == nil || rank > group.rank) {
					group.rank = rank
					group.group.HighestGrade = attempt.Grade
				}
			}
		}
	}
	for k, sum := range byGroup {
		sum.group.SuccessRate = ratio(sum.group.Completed, sum.group.Attempts)
		for _, grade := range sum.grades {
			sum.group.GradeDistribution = append(sum.group.GradeDistribution, *grade)
		}
		slices.SortFunc(sum.group.GradeDistribution, func(a, b Grade) int {
			ar, aok := climbing.Rank(k.system, a.Grade)
			br, bok := climbing.Rank(k.system, b.Grade)
			if aok && bok && ar != br {
				return cmp.Compare(ar, br)
			}
			if aok != bok {
				if aok {
					return -1
				}
				return 1
			}
			return cmp.Compare(a.Grade, b.Grade)
		})
		value.Groups = append(value.Groups, sum.group)
	}
	slices.SortFunc(value.Groups, func(a, b ClimbingGroup) int {
		if a.ClimbingType != b.ClimbingType {
			return cmp.Compare(a.ClimbingType, b.ClimbingType)
		}
		var left, right string
		if a.GradingSystem != nil {
			left = *a.GradingSystem
		}
		if b.GradingSystem != nil {
			right = *b.GradingSystem
		}
		return cmp.Compare(left, right)
	})
	value.SuccessRate = ratio(value.Completed, value.Attempts)
	value.Collection = platform.TrimPage(history, p)
	return value
}

func (s *Service) climbingHTTP(w http.ResponseWriter, r *http.Request) {
	p, err := platform.ParsePage(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	items, err := s.workouts.All(r.Context(), auth.User(r).ID, "climbing", "completed", p)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	platform.JSON(w, 200, climbingHistory(items, p))
}

type CardioItem struct {
	WorkoutID        uuid.UUID      `json:"workoutId"`
	Date             string         `json:"date"`
	Segment          cardio.Segment `json:"segment"`
	PaceSecondsPerKm *float64       `json:"paceSecondsPerKm"`
}

func (s *Service) cardioHTTP(w http.ResponseWriter, r *http.Request) {
	p, err := platform.ParsePage(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	items, err := s.workouts.All(r.Context(), auth.User(r).ID, "", "completed", p)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	history := []CardioItem{}
	for _, workout := range items {
		for _, segment := range workout.CardioSegments {
			history = append(history, CardioItem{workout.ID, workout.WorkoutDate, segment, segment.Pace()})
		}
	}
	platform.JSON(w, 200, platform.TrimPage(history, p))
}

func (s *Service) bodyHTTP(w http.ResponseWriter, r *http.Request) {
	p, err := platform.ParsePage(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	user := auth.User(r)
	items, err := s.recovery.Metrics(r.Context(), user, p)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	edge := p
	edge.Offset, edge.Limit, edge.Ascending = 0, 1, true
	earliest, err := s.recovery.Metrics(r.Context(), user, edge)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	var delta *float64
	if len(earliest) > 1 {
		edge.Ascending = false
		latest, err := s.recovery.Metrics(r.Context(), user, edge)
		if err != nil {
			platform.Fail(w, r, err)
			return
		}
		if len(latest) > 0 {
			change := latest[0].WeightKg - earliest[0].WeightKg
			delta = &change
		}
	}
	platform.JSON(w, 200, struct {
		platform.Collection[recovery.BodyMetric]
		WeightChangeKg *float64 `json:"weightChangeKg"`
	}{platform.Paginate(items, p), delta})
}
