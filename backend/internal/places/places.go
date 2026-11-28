package places

import (
	"net/http"
	"strings"

	"ridge/internal/auth"
	"ridge/internal/platform"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Place struct {
	ID   *uuid.UUID `json:"id"`
	Name string     `json:"name"`
}

func Register(r chi.Router, pool *pgxpool.Pool) {
	r.Get("/places", func(w http.ResponseWriter, r *http.Request) {
		page, err := platform.ParsePage(r)
		if err != nil {
			platform.Fail(w, r, err)
			return
		}
		q := r.URL.Query()
		search := strings.ToLower(strings.Join(strings.Fields(q.Get("q")), " "))
		mine := q.Get("mine")
		if !platform.ValidText(&search, 160, true) || !platform.OneOf(mine, "", "true", "false") {
			platform.Fail(w, r, &platform.Problem{Status: 400, Code: "invalid_filter", Message: "Invalid place search."})
			return
		}
		rows, err := pool.Query(r.Context(), `
			SELECT id, name FROM (
				SELECT DISTINCT ON (key) id, name, key FROM (
					SELECT p.id, p.name, p.name_key AS key FROM places p
					WHERE NOT $3::boolean OR EXISTS (SELECT 1 FROM workouts w WHERE w.user_id=$1 AND w.place_id=p.id)
					UNION ALL
					SELECT NULL::uuid, location, lower(btrim(location)) FROM workouts
					WHERE user_id=$1 AND place_id IS NULL AND location IS NOT NULL AND btrim(location)<>''
				) candidates WHERE strpos(key,$2)>0 OR $2=''
				ORDER BY key, id NULLS LAST, name
			) filtered
			ORDER BY CASE WHEN $4::boolean THEN key END DESC, CASE WHEN NOT $4::boolean THEN key END ASC
			LIMIT $5 OFFSET $6`, auth.User(r).ID, search, mine == "true", q.Get("sort") == "desc", page.Limit+1, page.Offset)
		if err != nil {
			platform.Fail(w, r, err)
			return
		}
		items, err := pgx.CollectRows(rows, func(row pgx.CollectableRow) (Place, error) {
			var place Place
			err := row.Scan(&place.ID, &place.Name)
			return place, err
		})
		platform.Respond(w, r, 200, platform.Paginate(items, page), err)
	})
	r.Post("/places", func(w http.ResponseWriter, r *http.Request) {
		var form struct {
			Name string `json:"name"`
		}
		if err := platform.Decode(w, r, &form); err != nil {
			platform.Fail(w, r, err)
			return
		}
		name := strings.Join(strings.Fields(form.Name), " ")
		if !platform.ValidText(&name, 160, false) {
			platform.Fail(w, r, platform.Invalid("name", "Enter a place name up to 160 characters."))
			return
		}
		var place Place
		// Concurrent submissions reuse the first spelling of the same name.
		err := pool.QueryRow(r.Context(), `
			INSERT INTO places (name, name_key) VALUES ($1,$2)
			ON CONFLICT (name_key) DO UPDATE SET name_key=EXCLUDED.name_key
			RETURNING id, name`, name, strings.ToLower(name)).Scan(&place.ID, &place.Name)
		platform.Respond(w, r, 200, place, err)
	})
}
