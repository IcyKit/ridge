package application

import (
	"context"
	"errors"
	"net"
	"net/http"
	"time"

	"ridge/internal/analytics"
	"ridge/internal/auth"
	"ridge/internal/exercises"
	"ridge/internal/export"
	"ridge/internal/places"
	"ridge/internal/platform"
	"ridge/internal/platform/store"
	"ridge/internal/recovery"
	"ridge/internal/workouts"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
)

func Handler(pool *pgxpool.Pool, origin string, secure bool, proxy *net.IPNet) http.Handler {
	router := chi.NewRouter()
	router.Use(middleware.RequestID, platform.LogRequests, middleware.Timeout(25*time.Second))
	router.Use(func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			defer func() {
				if panicValue := recover(); panicValue != nil {
					platform.Fail(w, r, errors.New("recovered request panic"))
				}
			}()
			w.Header().Set("X-Content-Type-Options", "nosniff")
			next.ServeHTTP(w, r)
		})
	})
	router.NotFound(func(w http.ResponseWriter, r *http.Request) {
		platform.Fail(w, r, &platform.Problem{Status: 404, Code: "not_found", Message: "Resource not found."})
	})
	router.MethodNotAllowed(func(w http.ResponseWriter, r *http.Request) {
		platform.Fail(w, r, &platform.Problem{Status: 405, Code: "method_not_allowed", Message: "Method not allowed."})
	})
	router.Get("/healthz", func(w http.ResponseWriter, _ *http.Request) { platform.JSON(w, 200, map[string]string{"status": "ok"}) })
	router.Get("/readyz", func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()
		var migrated bool
		if err := pool.QueryRow(ctx, "SELECT to_regclass('users') IS NOT NULL AND to_regclass('saved_places') IS NOT NULL").Scan(&migrated); err != nil || !migrated {
			platform.Fail(w, r, &platform.Problem{Status: 503, Code: "unavailable", Message: "Database unavailable."})
			return
		}
		platform.JSON(w, 200, map[string]string{"status": "ok"})
	})
	identity := auth.New(store.New(pool), origin, secure, proxy)
	router.Route("/api/v1", func(r chi.Router) {
		identity.Register(r)
		r.Group(func(r chi.Router) {
			r.Use(identity.Require)
			e, w, rec := exercises.New(pool), workouts.New(pool), recovery.New(pool)
			e.Register(r)
			w.Register(r)
			places.Register(r, pool)
			rec.Register(r)
			analytics.New(w, e, rec).Register(r)
			export.New(w, e, rec).Register(r)
		})
	})
	return router
}
