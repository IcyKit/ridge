package workouts

import (
	"encoding/json"
	"net/http"
	"slices"
	"strconv"
	"strings"

	"ridge/internal/auth"
	"ridge/internal/platform"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
)

func (s *Service) Register(r chi.Router) {
	r.Get("/workouts", s.listHTTP)
	r.Post("/workouts", s.createHTTP)
	r.Get("/workouts/{id}", s.getHTTP)
	r.Patch("/workouts/{id}", s.updateHTTP)
	r.Delete("/workouts/{id}", s.deleteHTTP)
	r.Post("/workouts/{id}/duplicate", s.duplicateHTTP)
}

func (s *Service) listHTTP(w http.ResponseWriter, r *http.Request) {
	p, err := platform.ParsePage(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	filter := r.URL.Query()
	typ, status := filter.Get("type"), filter.Get("status")
	location := strings.TrimSpace(filter.Get("location"))
	if typ != "" && !slices.Contains(Types, typ) || status != "" && !slices.Contains(Statuses, status) || !platform.ValidText(&location, 160, true) {
		platform.Fail(w, r, &platform.Problem{Status: 400, Code: "invalid_filter", Message: "Invalid workout filter."})
		return
	}
	items, err := s.List(r.Context(), auth.User(r).ID, typ, status, location, p)
	platform.Respond(w, r, 200, platform.Paginate(items, p), err)
}

func (s *Service) createHTTP(w http.ResponseWriter, r *http.Request) {
	var form Input
	if err := platform.Decode(w, r, &form); err != nil {
		platform.Fail(w, r, err)
		return
	}
	workout, created, err := s.Create(r.Context(), auth.User(r).ID, form)
	code := 200
	if created {
		code = 201
	}
	platform.Respond(w, r, code, workout, err)
}

func (s *Service) getHTTP(w http.ResponseWriter, r *http.Request) {
	id, err := platform.RouteID(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	workout, err := s.Get(r.Context(), auth.User(r).ID, id)
	if err == nil {
		w.Header().Set("ETag", strconv.Quote(strconv.Itoa(int(workout.Revision))))
	}
	platform.Respond(w, r, 200, workout, err)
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
	workout, err := s.Update(r.Context(), auth.User(r).ID, id, patch)
	platform.Respond(w, r, 200, workout, err)
}

func (s *Service) deleteHTTP(w http.ResponseWriter, r *http.Request) {
	id, err := platform.RouteID(r)
	if err == nil {
		err = s.Delete(r.Context(), auth.User(r).ID, id, r.Header.Get("If-Match"))
	}
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	w.WriteHeader(204)
}

func (s *Service) duplicateHTTP(w http.ResponseWriter, r *http.Request) {
	id, err := platform.RouteID(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	var form struct {
		ID          uuid.UUID `json:"id"`
		WorkoutDate string    `json:"workoutDate"`
	}
	if err := platform.Decode(w, r, &form); err != nil {
		platform.Fail(w, r, err)
		return
	}
	workout, err := s.Duplicate(r.Context(), auth.User(r).ID, id, form.ID, form.WorkoutDate)
	platform.Respond(w, r, 201, workout, err)
}
