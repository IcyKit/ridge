package workouts

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"reflect"
	"strconv"

	"ridge/internal/exercises"
	"ridge/internal/platform"
	"ridge/internal/platform/store"
	"ridge/internal/users"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Service struct{ pool *pgxpool.Pool }

func New(pool *pgxpool.Pool) *Service { return &Service{pool} }

func (s *Service) Get(ctx context.Context, user, id uuid.UUID) (Workout, error) {
	return get(ctx, s.pool, user, id)
}

func (s *Service) List(ctx context.Context, user uuid.UUID, typ, status, location string, page platform.Page) ([]Workout, error) {
	tx, err := s.pool.BeginTx(ctx, pgx.TxOptions{IsoLevel: pgx.RepeatableRead, AccessMode: pgx.ReadOnly})
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx)
	ids, err := store.New(tx).ListWorkoutIDs(ctx, store.ListWorkoutIDsParams{
		UserID: users.DBID(user), FromDate: page.From, ToDate: page.To, WorkoutType: pgtype.Text{String: typ, Valid: typ != ""}, WorkoutStatus: pgtype.Text{String: status, Valid: status != ""},
		WorkoutLocation: pgtype.Text{String: location, Valid: location != ""},
		Reverse:         page.Ascending, PageOffset: int32(page.Offset), PageLimit: int32(page.Limit + 1),
	})
	if err != nil {
		return nil, err
	}
	rows, err := tx.Query(ctx, workoutProjection+"WHERE w.id = ANY($1::uuid[]) AND w.user_id=$2 ORDER BY array_position($1::uuid[],w.id)", ids, user)
	if err != nil {
		return nil, err
	}
	items := []Workout{}
	for rows.Next() {
		var data []byte
		var workout Workout
		if err := rows.Scan(&data); err != nil {
			rows.Close()
			return nil, err
		}
		if err := json.Unmarshal(data, &workout); err != nil {
			rows.Close()
			return nil, err
		}
		items = append(items, workout)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return items, tx.Commit(ctx)
}

func (s *Service) All(ctx context.Context, user uuid.UUID, typ, status string, page platform.Page) ([]Workout, error) {
	items := []Workout{}
	page.Limit, page.Offset = 100, 0
	for {
		next, err := s.List(ctx, user, typ, status, "", page)
		if err != nil {
			return nil, err
		}
		if len(next) <= page.Limit {
			return append(items, next...), nil
		}
		items = append(items, next[:page.Limit]...)
		page.Offset += page.Limit
	}
}

func validateExercises(ctx context.Context, tx pgx.Tx, user uuid.UUID, entries, prior []Entry) error {
	allowedArchived := map[uuid.UUID]bool{}
	for _, entry := range prior {
		allowedArchived[entry.ExerciseID] = true
	}
	for _, entry := range entries {
		row, err := store.New(tx).AccessibleExercise(ctx, store.AccessibleExerciseParams{ID: users.DBID(entry.ExerciseID), OwnerUserID: users.DBID(user)})
		if errors.Is(err, pgx.ErrNoRows) || (err == nil && row.IsArchived && !allowedArchived[entry.ExerciseID]) {
			return platform.Invalid("exercises.exerciseId", "The exercise is unavailable.")
		}
		if err != nil {
			return err
		}
		var config exercises.Config
		if err := json.Unmarshal(row.MeasurementConfig, &config); err != nil {
			return err
		}
		if err := config.ValidateSets(entry.Sets); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) Create(ctx context.Context, user uuid.UUID, form Input) (Workout, bool, error) {
	return s.create(ctx, user, form, nil)
}

func (s *Service) create(ctx context.Context, user uuid.UUID, form Input, prior []Entry) (Workout, bool, error) {
	if err := form.validate(); err != nil {
		return Workout{}, false, err
	}
	payload, err := json.Marshal(form)
	if err != nil {
		return Workout{}, false, err
	}
	hash := sha256.Sum256(payload)
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return Workout{}, false, err
	}
	defer tx.Rollback(ctx)
	if err := resolvePlace(ctx, tx, &form); err != nil {
		return Workout{}, false, err
	}
	command, err := tx.Exec(ctx, `INSERT INTO workouts (id,user_id,type,status,title,workout_date,started_at,finished_at,duration_seconds,location,perceived_exertion,notes,creation_payload_hash,place_id)
		VALUES ($1,$2,$3,$4,$5,$6::text::date,$7,$8,$9,$10,$11,$12,$13,$14) ON CONFLICT (id) DO NOTHING`, form.ID, user, form.Type, form.Status,
		form.Title, form.WorkoutDate, form.StartedAt, form.FinishedAt, form.DurationSeconds, form.Location, form.PerceivedExertion, form.Notes, hash[:], form.PlaceID)
	if err != nil {
		return Workout{}, false, err
	}
	created := command.RowsAffected() == 1
	if created {
		if err := validateExercises(ctx, tx, user, form.Exercises, prior); err != nil {
			return Workout{}, false, err
		}
		if err := estimateCardio(ctx, tx, user, &form); err != nil {
			return Workout{}, false, err
		}
		if err := replaceChildren(ctx, tx, form); err != nil {
			return Workout{}, false, err
		}
	} else {
		row, err := store.New(tx).LockWorkout(ctx, store.LockWorkoutParams{ID: users.DBID(form.ID), UserID: users.DBID(user)})
		if err != nil {
			return Workout{}, false, err
		}
		if !bytes.Equal(hash[:], row.CreationPayloadHash) {
			return Workout{}, false, platform.Conflict("Workout identifier already uses a different create payload.")
		}
	}
	workout, err := get(ctx, tx, user, form.ID)
	if err != nil {
		return Workout{}, false, err
	}
	return workout, created, tx.Commit(ctx)
}

func (s *Service) Update(ctx context.Context, user, id uuid.UUID, patch map[string]json.RawMessage) (Workout, error) {
	var revision int32
	if json.Unmarshal(patch["revision"], &revision) != nil || revision < 1 {
		return Workout{}, platform.Invalid("revision", "A positive revision is required.")
	}
	if _, found := patch["id"]; found {
		return Workout{}, platform.Invalid("id", "Workout identifiers are immutable.")
	}
	delete(patch, "revision")
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return Workout{}, err
	}
	defer tx.Rollback(ctx)
	row, err := store.New(tx).LockWorkout(ctx, store.LockWorkoutParams{ID: users.DBID(id), UserID: users.DBID(user)})
	if err != nil {
		return Workout{}, err
	}
	if revision != row.Revision {
		return Workout{}, platform.Conflict("Workout has a newer revision.")
	}
	previous, err := get(ctx, tx, user, id)
	if err != nil {
		return Workout{}, err
	}
	form := previous.Input
	if err := platform.Overlay(&form, patch); err != nil {
		return Workout{}, err
	}
	if _, hasPlace := patch["placeId"]; !hasPlace && !reflect.DeepEqual(form.Location, previous.Location) {
		form.PlaceID = nil
	}
	if err := form.validate(); err != nil {
		return Workout{}, err
	}
	if err := resolvePlace(ctx, tx, &form); err != nil {
		return Workout{}, err
	}
	if err := validateExercises(ctx, tx, user, form.Exercises, previous.Exercises); err != nil {
		return Workout{}, err
	}
	_, err = tx.Exec(ctx, `UPDATE workouts SET type=$3,status=$4,title=$5,workout_date=$6::text::date,started_at=$7,finished_at=$8,
		duration_seconds=$9,location=$10,perceived_exertion=$11,notes=$12,place_id=$13,revision=revision+1,updated_at=now()
		WHERE id=$1 AND user_id=$2`, id, user, form.Type, form.Status, form.Title, form.WorkoutDate, form.StartedAt, form.FinishedAt,
		form.DurationSeconds, form.Location, form.PerceivedExertion, form.Notes, form.PlaceID)
	if err != nil {
		return Workout{}, err
	}
	if err := estimateCardio(ctx, tx, user, &form); err != nil {
		return Workout{}, err
	}
	if err := replaceChildren(ctx, tx, form); err != nil {
		return Workout{}, err
	}
	workout, err := get(ctx, tx, user, id)
	if err != nil {
		return Workout{}, err
	}
	return workout, tx.Commit(ctx)
}

func (s *Service) Delete(ctx context.Context, user, id uuid.UUID, tag string) error {
	before, err := strconv.Unquote(tag)
	n, parseErr := strconv.ParseInt(before, 10, 32)
	if err != nil || parseErr != nil || n < 1 {
		return &platform.Problem{Status: 412, Code: "stale_revision", Message: "A quoted revision is required."}
	}
	count, err := store.New(s.pool).DeleteWorkout(ctx, store.DeleteWorkoutParams{ID: users.DBID(id), UserID: users.DBID(user), Revision: int32(n)})
	if err != nil || count == 1 {
		return err
	}
	if _, err := s.Get(ctx, user, id); err != nil {
		return err
	}
	return &platform.Problem{Status: 412, Code: "stale_revision", Message: "Workout has a newer revision."}
}

func (s *Service) Duplicate(ctx context.Context, user, source, id uuid.UUID, date string) (Workout, error) {
	if source == id {
		return Workout{}, platform.Invalid("id", "A new workout identifier is required.")
	}
	previous, err := s.Get(ctx, user, source)
	if err != nil {
		return Workout{}, err
	}
	form := previous.Input
	form.ID, form.WorkoutDate, form.Status = id, date, "draft"
	form.StartedAt, form.FinishedAt, form.DurationSeconds = nil, nil, nil
	form.PerceivedExertion = nil
	form.ClimbingAttempts, form.ClimbingDetails = nil, nil
	for i := range form.Exercises {
		entry := &form.Exercises[i]
		entry.ID = uuid.NewSHA1(id, entry.ID[:])
		for j := range entry.Sets {
			set := &entry.Sets[j]
			set.ID = uuid.NewSHA1(id, set.ID[:])
			set.IsCompleted = false
		}
	}
	for i := range form.CardioSegments {
		c := &form.CardioSegments[i]
		c.ID = uuid.NewSHA1(id, c.ID[:])
	}
	workout, _, err := s.create(ctx, user, form, previous.Exercises)
	return workout, err
}
