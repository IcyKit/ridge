package exercises

import (
	"context"
	"encoding/json"
	"net/http"
	"reflect"
	"regexp"
	"strconv"
	"strings"
	"time"

	"ridge/internal/auth"
	"ridge/internal/platform"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Input struct {
	Name              string   `json:"name"`
	Slug              string   `json:"slug"`
	Description       *string  `json:"description"`
	MuscleGroups      []string `json:"muscleGroups"`
	Equipment         []string `json:"equipment"`
	Instructions      *string  `json:"instructions"`
	MeasurementConfig Config   `json:"measurementConfig"`
}

type Exercise struct {
	Input
	ID          uuid.UUID  `json:"id"`
	OwnerUserID *uuid.UUID `json:"ownerUserId"`
	IsArchived  bool       `json:"isArchived"`
	CreatedAt   time.Time  `json:"createdAt"`
	UpdatedAt   time.Time  `json:"updatedAt"`
}

type Service struct{ pool *pgxpool.Pool }

func New(pool *pgxpool.Pool) *Service { return &Service{pool} }

const columns = "id, owner_user_id, name, slug, description, muscle_groups, equipment, instructions, measurement_config, is_archived, created_at, updated_at"

var slugPattern = regexp.MustCompile("^[a-z0-9]+(-[a-z0-9]+)*$")

func (i *Input) Validate() error {
	i.Name = strings.TrimSpace(i.Name)
	if !platform.ValidText(&i.Name, 160, false) || len(i.Slug) > 100 || !slugPattern.MatchString(i.Slug) ||
		!platform.ValidText(i.Description, 8000, true) || !platform.ValidText(i.Instructions, 8000, true) {
		return platform.Invalid("exercise", "Enter a name, a lowercase Latin slug, and valid descriptions.")
	}
	for _, labels := range [][]string{i.MuscleGroups, i.Equipment} {
		if len(labels) > 20 {
			return platform.Invalid("exercise", "Use at most 20 labels.")
		}
		for _, label := range labels {
			if !platform.ValidText(&label, 160, false) {
				return platform.Invalid("exercise", "Invalid muscle group or equipment label.")
			}
		}
	}
	if i.Equipment == nil {
		i.Equipment = []string{}
	}
	if i.MuscleGroups == nil {
		i.MuscleGroups = []string{}
	}
	if i.MeasurementConfig.Required == nil {
		i.MeasurementConfig.Required = []string{}
	}
	return i.MeasurementConfig.Validate()
}

func scan(row pgx.Row) (Exercise, error) {
	var e Exercise
	err := row.Scan(&e.ID, &e.OwnerUserID, &e.Name, &e.Slug, &e.Description, &e.MuscleGroups, &e.Equipment, &e.Instructions, &e.MeasurementConfig, &e.IsArchived, &e.CreatedAt, &e.UpdatedAt)
	return e, err
}

func (s *Service) Get(ctx context.Context, user, id uuid.UUID) (Exercise, error) {
	return scan(s.pool.QueryRow(ctx, "SELECT "+columns+" FROM exercises WHERE id=$1 AND (owner_user_id=$2 OR owner_user_id IS NULL)", id, user))
}

func (s *Service) List(ctx context.Context, user uuid.UUID, query, group string, archived bool, page platform.Page) ([]Exercise, error) {
	rows, err := s.pool.Query(ctx, "SELECT "+columns+` FROM exercises
		WHERE (owner_user_id IS NULL OR owner_user_id=$1) AND ($2 OR NOT is_archived)
		AND ($3 = '' OR strpos(lower(name),lower($3))>0 OR strpos(slug,lower($3))>0)
		AND ($4 = '' OR $4 = ANY(muscle_groups))
		ORDER BY CASE WHEN $5 THEN lower(name) END DESC, CASE WHEN NOT $5 THEN lower(name) END ASC, id
		LIMIT $6 OFFSET $7`, user, archived, query, group, !page.Ascending, page.Limit+1, page.Offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var items []Exercise
	for rows.Next() {
		e, err := scan(rows)
		if err != nil {
			return nil, err
		}
		items = append(items, e)
	}
	return items, rows.Err()
}

func (s *Service) Create(ctx context.Context, user uuid.UUID, form Input) (Exercise, error) {
	if err := form.Validate(); err != nil {
		return Exercise{}, err
	}
	return scan(s.pool.QueryRow(ctx, `INSERT INTO exercises
		(owner_user_id,name,slug,description,muscle_groups,equipment,instructions,measurement_config)
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING `+columns,
		user, form.Name, form.Slug, form.Description, form.MuscleGroups, form.Equipment, form.Instructions, form.MeasurementConfig))
}

func (s *Service) Update(ctx context.Context, user, id uuid.UUID, patch map[string]json.RawMessage) (Exercise, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return Exercise{}, err
	}
	defer tx.Rollback(ctx)
	current, err := scan(tx.QueryRow(ctx, "SELECT "+columns+" FROM exercises WHERE id=$1 AND owner_user_id=$2 FOR UPDATE", id, user))
	if err != nil {
		return Exercise{}, err
	}
	form := current.Input
	if err := platform.Overlay(&form, patch); err != nil {
		return Exercise{}, err
	}
	if err := form.Validate(); err != nil {
		return Exercise{}, err
	}
	if !reflect.DeepEqual(form.MeasurementConfig, current.MeasurementConfig) {
		var used bool
		if err := tx.QueryRow(ctx, "SELECT EXISTS (SELECT 1 FROM workout_exercises WHERE exercise_id=$1)", id).Scan(&used); err != nil {
			return Exercise{}, err
		}
		if used {
			return Exercise{}, platform.Conflict("An exercise referenced by a workout keeps its measurement configuration.")
		}
	}
	updated, err := scan(tx.QueryRow(ctx, `UPDATE exercises SET name=$3, slug=$4, description=$5, muscle_groups=$6,
		equipment=$7,instructions=$8,measurement_config=$9,updated_at=now() WHERE id=$1 AND owner_user_id=$2 RETURNING `+columns,
		id, user, form.Name, form.Slug, form.Description, form.MuscleGroups, form.Equipment, form.Instructions, form.MeasurementConfig))
	if err != nil {
		return Exercise{}, err
	}
	return updated, tx.Commit(ctx)
}

func (s *Service) Register(r chi.Router) {
	r.Get("/exercises", s.listHTTP)
	r.Post("/exercises", s.createHTTP)
	r.Get("/exercises/{id}", s.getHTTP)
	r.Patch("/exercises/{id}", s.updateHTTP)
	r.Delete("/exercises/{id}", s.archiveHTTP)
}

func (s *Service) listHTTP(w http.ResponseWriter, r *http.Request) {
	page, err := platform.ParsePage(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	filter := r.URL.Query()
	archived := false
	if raw := filter.Get("includeArchived"); raw != "" {
		archived, err = strconv.ParseBool(raw)
		if err != nil {
			platform.Fail(w, r, &platform.Problem{Status: 400, Code: "invalid_filter", Message: "Invalid includeArchived."})
			return
		}
	}
	if filter.Get("sort") == "" {
		page.Ascending = true
	}
	items, err := s.List(r.Context(), auth.User(r).ID, filter.Get("q"), filter.Get("muscleGroup"), archived, page)
	platform.Respond(w, r, 200, platform.Paginate(items, page), err)
}

func (s *Service) createHTTP(w http.ResponseWriter, r *http.Request) {
	var form Input
	if err := platform.Decode(w, r, &form); err != nil {
		platform.Fail(w, r, err)
		return
	}
	e, err := s.Create(r.Context(), auth.User(r).ID, form)
	platform.Respond(w, r, 201, e, err)
}

func (s *Service) getHTTP(w http.ResponseWriter, r *http.Request) {
	id, err := platform.RouteID(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	e, err := s.Get(r.Context(), auth.User(r).ID, id)
	platform.Respond(w, r, 200, e, err)
}

func (s *Service) updateHTTP(w http.ResponseWriter, r *http.Request) {
	id, err := platform.RouteID(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	var patch map[string]json.RawMessage
	if err := platform.Decode(w, r, &patch); err != nil {
		platform.Fail(w, r, err)
		return
	}
	e, err := s.Update(r.Context(), auth.User(r).ID, id, patch)
	platform.Respond(w, r, 200, e, err)
}

func (s *Service) archiveHTTP(w http.ResponseWriter, r *http.Request) {
	id, err := platform.RouteID(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	command, err := s.pool.Exec(r.Context(), "UPDATE exercises SET is_archived=true,updated_at=now() WHERE id=$1 AND owner_user_id=$2", id, auth.User(r).ID)
	if err == nil && command.RowsAffected() == 0 {
		err = pgx.ErrNoRows
	}
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	w.WriteHeader(204)
}
