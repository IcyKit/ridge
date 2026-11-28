package recovery

import (
	"encoding/json"
	"net/http"

	"ridge/internal/auth"
	"ridge/internal/platform"

	"github.com/go-chi/chi/v5"
)

func (s *Service) Register(r chi.Router) {
	r.Get("/recovery", s.LogsHTTP)
	r.Get("/recovery/{date}", s.getLogHTTP)
	r.Put("/recovery/{date}", s.saveLogHTTP)
	r.Get("/body-metrics", s.MetricsHTTP)
	r.Post("/body-metrics", s.createMetricHTTP)
	r.Patch("/body-metrics/{id}", s.updateMetricHTTP)
	r.Delete("/body-metrics/{id}", s.deleteMetricHTTP)
}

func (s *Service) LogsHTTP(w http.ResponseWriter, r *http.Request) {
	p, err := platform.ParsePage(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	items, err := s.Logs(r.Context(), auth.User(r).ID, p)
	platform.Respond(w, r, 200, platform.Paginate(items, p), err)
}

func (s *Service) getLogHTTP(w http.ResponseWriter, r *http.Request) {
	date := chi.URLParam(r, "date")
	if _, err := platform.Date(date); err != nil {
		platform.Fail(w, r, err)
		return
	}
	item, err := s.GetLog(r.Context(), auth.User(r).ID, date)
	platform.Respond(w, r, 200, item, err)
}

func (s *Service) saveLogHTTP(w http.ResponseWriter, r *http.Request) {
	date := chi.URLParam(r, "date")
	if _, err := platform.Date(date); err != nil {
		platform.Fail(w, r, err)
		return
	}
	var input CheckIn
	if err := platform.Decode(w, r, &input); err != nil {
		platform.Fail(w, r, err)
		return
	}
	item, err := s.SaveLog(r.Context(), auth.User(r).ID, date, input)
	platform.Respond(w, r, 200, item, err)
}

func (s *Service) MetricsHTTP(w http.ResponseWriter, r *http.Request) {
	p, err := platform.ParsePage(r)
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	items, err := s.Metrics(r.Context(), auth.User(r), p)
	platform.Respond(w, r, 200, platform.Paginate(items, p), err)
}

func (s *Service) createMetricHTTP(w http.ResponseWriter, r *http.Request) {
	var input BodyInput
	if err := platform.Decode(w, r, &input); err != nil {
		platform.Fail(w, r, err)
		return
	}
	value, err := s.CreateMetric(r.Context(), auth.User(r).ID, input)
	platform.Respond(w, r, 201, value, err)
}

func (s *Service) updateMetricHTTP(w http.ResponseWriter, r *http.Request) {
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
	value, err := s.UpdateMetric(r.Context(), auth.User(r).ID, id, patch)
	platform.Respond(w, r, 200, value, err)
}

func (s *Service) deleteMetricHTTP(w http.ResponseWriter, r *http.Request) {
	id, err := platform.RouteID(r)
	if err == nil {
		err = s.DeleteMetric(r.Context(), auth.User(r).ID, id)
	}
	if err != nil {
		platform.Fail(w, r, err)
		return
	}
	w.WriteHeader(204)
}
