package places

import (
	"context"
	"net/http"
	"strings"

	"ridge/internal/auth"
	"ridge/internal/platform"
	"ridge/internal/platform/store"
	"ridge/internal/users"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Place struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
}

func Save(ctx context.Context, db store.DBTX, user uuid.UUID, name string) (Place, error) {
	name = strings.Join(strings.Fields(name), " ")
	if !platform.ValidText(&name, 160, false) {
		return Place{}, platform.Invalid("name", "Enter a place name up to 160 characters.")
	}
	row, err := store.New(db).SavePlace(ctx, store.SavePlaceParams{UserID: users.DBID(user), Name: name})
	return Place{ID: row.ID.Bytes, Name: row.Name}, err
}

func Register(r chi.Router, pool *pgxpool.Pool) {
	r.Get("/places", func(w http.ResponseWriter, r *http.Request) {
		page, err := platform.ParsePage(r)
		if err != nil {
			platform.Fail(w, r, err)
			return
		}
		q := r.URL.Query()
		search := strings.Join(strings.Fields(q.Get("q")), " ")
		mine := q.Get("mine")
		if !platform.ValidText(&search, 160, true) || !platform.OneOf(mine, "", "true", "false") {
			platform.Fail(w, r, &platform.Problem{Status: 400, Code: "invalid_filter", Message: "Invalid place search."})
			return
		}
		rows, err := store.New(pool).ListSavedPlaces(r.Context(), store.ListSavedPlacesParams{
			UserID: users.DBID(auth.User(r).ID), Search: search, UsedOnly: mine == "true",
			Descending: q.Get("sort") == "desc", PageLimit: int32(page.Limit + 1), PageOffset: int32(page.Offset),
		})
		items := make([]Place, len(rows))
		for i, row := range rows {
			items[i] = Place{ID: row.ID.Bytes, Name: row.Name}
		}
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
		place, err := Save(r.Context(), pool, auth.User(r).ID, form.Name)
		platform.Respond(w, r, 200, place, err)
	})
}
