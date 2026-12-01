package application_test

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"strings"
	"testing"

	"ridge/internal/analytics"
	"ridge/internal/application"
	"ridge/internal/auth"
	"ridge/internal/cardio"
	"ridge/internal/climbing"
	"ridge/internal/exercises"
	"ridge/internal/fixtures"
	"ridge/internal/places"
	"ridge/internal/platform"
	"ridge/internal/platform/store"
	"ridge/internal/recovery"
	"ridge/internal/workouts"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

const origin = "https://ridge.test"
const testPassword = "test-journal-passphrase"

type fixture struct {
	pool    *pgxpool.Pool
	handler http.Handler
}

func start(t *testing.T) fixture {
	t.Helper()
	url := os.Getenv("RIDGE_TEST_DATABASE_URL")
	if url == "" {
		t.Skip("RIDGE_TEST_DATABASE_URL is not configured")
	}
	ctx := context.Background()
	base, err := platform.OpenPool(ctx, url)
	check(t, err)
	schema := "ridge_test_" + strings.ReplaceAll(uuid.NewString(), "-", "")
	quoted := pgx.Identifier{schema}.Sanitize()
	_, err = base.Exec(ctx, "CREATE SCHEMA "+quoted)
	check(t, err)
	t.Cleanup(func() { _, _ = base.Exec(ctx, "DROP SCHEMA "+quoted+" CASCADE"); base.Close() })
	conf, err := pgxpool.ParseConfig(url)
	check(t, err)
	conf.ConnConfig.RuntimeParams["search_path"] = schema
	conf.ConnConfig.RuntimeParams["timezone"] = "UTC"
	pool, err := pgxpool.NewWithConfig(ctx, conf)
	check(t, err)
	t.Cleanup(pool.Close)
	check(t, platform.Migrate(ctx, pool, false, io.Discard))
	return fixture{pool, application.Handler(pool, origin, true, nil)}
}

func check(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

func (f fixture) createUser(t *testing.T, email string) {
	t.Helper()
	hash, err := auth.Hash(testPassword)
	check(t, err)
	_, err = store.New(f.pool).CreateUser(context.Background(), store.CreateUserParams{
		Email: email, PasswordHash: hash, DisplayName: "Test athlete", Timezone: "Europe/Moscow",
	})
	check(t, err)
}

func (f fixture) request(t *testing.T, method, path string, body any, cookie *http.Cookie, csrf, requestOrigin string) *httptest.ResponseRecorder {
	t.Helper()
	var data bytes.Buffer
	if body != nil {
		check(t, json.NewEncoder(&data).Encode(body))
	}
	req := httptest.NewRequest(method, path, &data)
	req.Header.Set("Content-Type", "application/json")
	if requestOrigin != "" {
		req.Header.Set("Origin", requestOrigin)
	}
	if csrf != "" {
		req.Header.Set("X-CSRF-Token", csrf)
	}
	if cookie != nil {
		req.AddCookie(cookie)
	}
	response := httptest.NewRecorder()
	f.handler.ServeHTTP(response, req)
	return response
}

func status(t *testing.T, response *httptest.ResponseRecorder, want int) {
	t.Helper()
	if response.Code != want {
		t.Fatalf("wanted status %d, got %d: %s", want, response.Code, response.Body.String())
	}
}

func decode[T any](t *testing.T, response *httptest.ResponseRecorder) T {
	t.Helper()
	var value T
	check(t, json.Unmarshal(response.Body.Bytes(), &value))
	return value
}

func (f fixture) login(t *testing.T, email string) (*http.Cookie, auth.Session) {
	t.Helper()
	response := f.request(t, "POST", "/api/v1/auth/login", map[string]string{"email": email, "password": testPassword}, nil, "", origin)
	status(t, response, 200)
	cookies := response.Result().Cookies()
	if len(cookies) != 1 || !cookies[0].HttpOnly || !cookies[0].Secure || cookies[0].SameSite != http.SameSiteLaxMode {
		t.Fatal("expected one Secure, HttpOnly, SameSite=Lax session cookie")
	}
	return cookies[0], decode[auth.Session](t, response)
}

func TestAuthenticationAndSessionExpiry(t *testing.T) {
	f := start(t)
	status(t, f.request(t, "GET", "/readyz", nil, nil, "", ""), 200)
	status(t, f.request(t, "GET", "/api/v1/auth/me", nil, nil, "", ""), 401)
	f.createUser(t, "athlete@example.test")
	status(t, f.request(t, "POST", "/api/v1/auth/login", map[string]string{"email": "athlete@example.test", "password": testPassword}, nil, "", "https://foreign.test"), 403)
	status(t, f.request(t, "POST", "/api/v1/auth/login", map[string]string{"email": "athlete@example.test", "password": "incorrect"}, nil, "", origin), 401)
	cookie, session := f.login(t, "athlete@example.test")
	status(t, f.request(t, "GET", "/api/v1/auth/me", nil, cookie, "", ""), 200)
	status(t, f.request(t, "POST", "/api/v1/auth/logout", nil, cookie, "wrong", origin), 403)
	status(t, f.request(t, "POST", "/api/v1/auth/logout", nil, cookie, session.CSRFToken, origin), 204)
	status(t, f.request(t, "GET", "/api/v1/auth/me", nil, cookie, "", ""), 401)
	expired, _ := f.login(t, "athlete@example.test")
	_, err := f.pool.Exec(context.Background(), "UPDATE sessions SET created_at=now()-interval '2 hours', expires_at=now()-interval '1 hour'")
	check(t, err)
	status(t, f.request(t, "GET", "/api/v1/auth/me", nil, expired, "", ""), 401)
	check(t, platform.Migrate(context.Background(), f.pool, true, io.Discard))
	status(t, f.request(t, "GET", "/readyz", nil, nil, "", ""), 503)
	check(t, platform.Migrate(context.Background(), f.pool, false, io.Discard))
	status(t, f.request(t, "GET", "/readyz", nil, nil, "", ""), 200)
}

func TestUserRegistration(t *testing.T) {
	f := start(t)
	payload := map[string]string{
		"email":       "Friend@Example.Test",
		"password":    testPassword,
		"displayName": "Иван Друг",
		"timezone":    "Europe/Moscow",
	}
	status(t, f.request(t, "POST", "/api/v1/auth/register", payload, nil, "", "https://foreign.test"), 403)
	status(t, f.request(t, "POST", "/api/v1/auth/register", map[string]string{
		"email": "short@example.test", "password": "short", "displayName": "A", "timezone": "UTC",
	}, nil, "", origin), 422)
	status(t, f.request(t, "POST", "/api/v1/auth/register", map[string]string{
		"email": "not-an-email", "password": testPassword, "displayName": "A", "timezone": "UTC",
	}, nil, "", origin), 422)

	created := f.request(t, "POST", "/api/v1/auth/register", payload, nil, "", origin)
	status(t, created, 201)
	cookies := created.Result().Cookies()
	if len(cookies) != 1 || !cookies[0].HttpOnly || !cookies[0].Secure || cookies[0].SameSite != http.SameSiteLaxMode {
		t.Fatal("expected one Secure, HttpOnly, SameSite=Lax session cookie after register")
	}
	session := decode[auth.Session](t, created)
	if session.User.Email != "friend@example.test" || session.User.DisplayName != "Иван Друг" || session.CSRFToken == "" {
		t.Fatalf("unexpected registered session: %+v", session)
	}
	status(t, f.request(t, "GET", "/api/v1/auth/me", nil, cookies[0], "", ""), 200)
	status(t, f.request(t, "POST", "/api/v1/auth/register", payload, nil, "", origin), 409)
	status(t, f.request(t, "POST", "/api/v1/auth/login", map[string]string{
		"email": "friend@example.test", "password": testPassword,
	}, nil, "", origin), 200)
}

func TestWorkoutAggregateIsolationAndRollback(t *testing.T) {
	f := start(t)
	f.createUser(t, "one@example.test")
	f.createUser(t, "two@example.test")
	check(t, exercises.Seed(context.Background(), f.pool))
	check(t, exercises.Seed(context.Background(), f.pool))
	owner, account := f.login(t, "one@example.test")
	other, otherAccount := f.login(t, "two@example.test")
	exercisesResponse := f.request(t, "GET", "/api/v1/exercises?q=step-ups", nil, owner, "", "")
	status(t, exercisesResponse, 200)
	step := decode[platform.Collection[exercises.Exercise]](t, exercisesResponse).Items
	if len(step) != 1 {
		t.Fatalf("want one idempotent step-ups seed, got %v", len(step))
	}
	first := exercises.Set{ID: uuid.New(), SetNumber: 1, Side: "both", Repetitions: ptr(int32(10)), PlatformHeightCm: ptr(75.0), IsCompleted: true}
	left := exercises.Set{ID: uuid.New(), SetNumber: 2, Side: "left", Repetitions: ptr(int32(10)), PlatformHeightCm: ptr(50.0), IsCompleted: true}
	right := exercises.Set{ID: uuid.New(), SetNumber: 2, Side: "right", Repetitions: ptr(int32(9)), PlatformHeightCm: ptr(50.0), IsCompleted: true}
	input := workouts.Input{ID: uuid.New(), Type: "strength", Status: "completed", Title: "Кор и поясница", WorkoutDate: "2026-11-25",
		Exercises: []workouts.Entry{{ID: uuid.New(), ExerciseID: step[0].ID, Position: 0, Sets: []exercises.Set{first, left, right}}},
	}
	create := func(input workouts.Input) *httptest.ResponseRecorder {
		return f.request(t, "POST", "/api/v1/workouts", input, owner, account.CSRFToken, origin)
	}
	response := create(input)
	status(t, response, 201)
	stored := decode[workouts.Workout](t, response)
	if stored.DurationSeconds != nil || exercises.WorkingSets(stored.Exercises[0].Sets) != 2 {
		t.Fatal("null duration and logical side grouping were not preserved")
	}
	status(t, create(input), 200)
	path := "/api/v1/workouts/" + input.ID.String()
	status(t, f.request(t, "GET", path, nil, other, "", ""), 404)
	status(t, f.request(t, "PATCH", path, map[string]any{"title": "Foreign", "revision": 1}, other, otherAccount.CSRFToken, origin), 404)
	retry := input
	retry.Title = "New create payload"
	status(t, create(retry), 409)
	page := f.request(t, "GET", "/api/v1/workouts?limit=1&from=2026-11-24&to=2026-11-26", nil, owner, "", "")
	status(t, page, 200)
	if len(decode[platform.Collection[workouts.Workout]](t, page).Items) != 1 {
		t.Fatal("owner listing lost workout")
	}
	status(t, f.request(t, "PATCH", path, map[string]any{"title": "Changed", "revision": 1}, owner, account.CSRFToken, origin), 200)
	status(t, f.request(t, "PATCH", path, map[string]any{"title": "Stale", "revision": 1}, owner, account.CSRFToken, origin), 409)
	foreignParent := workouts.Input{ID: uuid.New(), Type: "strength", Status: "draft", Title: "Second", WorkoutDate: input.WorkoutDate,
		Exercises: []workouts.Entry{{ID: uuid.New(), ExerciseID: step[0].ID, Position: 0, Sets: []exercises.Set{{ID: uuid.New(), SetNumber: 1, Side: "both"}}}},
	}
	status(t, create(foreignParent), 201)
	damaged := input.Exercises[0]
	damaged.Sets = append([]exercises.Set(nil), damaged.Sets...)
	damaged.Sets[0].ID = foreignParent.Exercises[0].Sets[0].ID
	status(t, f.request(t, "PATCH", path, map[string]any{"title": "Must roll back", "revision": 2, "exercises": []workouts.Entry{damaged}}, owner, account.CSRFToken, origin), 409)
	after := decode[workouts.Workout](t, f.request(t, "GET", path, nil, owner, "", ""))
	if after.Title != "Changed" || after.Revision != 2 || len(after.Exercises[0].Sets) != 3 {
		t.Fatalf("failed edit changed stored aggregate: %+v", after)
	}
	damaged.Sets[0].ID = first.ID
	damaged.Sets[0].PlatformHeightCm = nil
	status(t, f.request(t, "PATCH", path, map[string]any{"revision": 2, "exercises": []workouts.Entry{damaged}}, owner, account.CSRFToken, origin), 422)
	dupe := f.request(t, "POST", path+"/duplicate", map[string]any{"id": uuid.New(), "workoutDate": input.WorkoutDate}, owner, account.CSRFToken, origin)
	status(t, dupe, 201)
	copied := decode[workouts.Workout](t, dupe)
	if copied.Status != "draft" || copied.Exercises[0].Sets[0].IsCompleted {
		t.Fatal("duplicate did not reset execution")
	}
	deleteAt := func(etag string) *httptest.ResponseRecorder {
		req := httptest.NewRequest(http.MethodDelete, path, nil)
		req.AddCookie(owner)
		req.Header.Set("Origin", origin)
		req.Header.Set("X-CSRF-Token", account.CSRFToken)
		req.Header.Set("If-Match", etag)
		res := httptest.NewRecorder()
		f.handler.ServeHTTP(res, req)
		return res
	}
	status(t, deleteAt(`"1"`), 412)
	status(t, deleteAt(`"2"`), 204)
	status(t, f.request(t, "GET", path, nil, owner, "", ""), 404)
}

func ptr[T any](value T) *T { return &value }

func TestClimbingCardioRecoveryAnalyticsAndExport(t *testing.T) {
	f := start(t)
	f.createUser(t, "journal@example.test")
	cookie, session := f.login(t, "journal@example.test")
	ctx := context.Background()
	historical, err := fixtures.Historical(ctx, f.pool, session.User.ID)
	check(t, err)
	again, err := fixtures.Historical(ctx, f.pool, session.User.ID)
	check(t, err)
	if historical.ID != again.ID || historical.DurationSeconds != nil || len(historical.Exercises) != 6 || *historical.CardioSegments[0].InclineUnit != "unknown" {
		t.Fatal("historical fixture changed specified fields")
	}
	working := 0
	for _, entry := range historical.Exercises {
		working += exercises.WorkingSets(entry.Sets)
	}
	if working != 18 {
		t.Fatalf("expected 18 historical working sets, got %d", working)
	}
	workout := workouts.Input{ID: uuid.New(), Type: "climbing", Status: "completed", Title: "Боулдеринг", WorkoutDate: "2026-11-25",
		ClimbingDetails: &climbing.Details{CoachFeedback: ptr("Координация"), FingerFatigue: ptr(int16(3))},
		ClimbingAttempts: []climbing.Attempt{
			{ID: uuid.New(), AttemptNumber: 1, ClimbingType: "bouldering", GradingSystem: ptr("v_scale"), Grade: ptr("V4"), Result: "completed", Style: ptr("flash")},
			{ID: uuid.New(), AttemptNumber: 2, ClimbingType: "bouldering", GradingSystem: ptr("fontainebleau"), Grade: ptr("6B"), Result: "completed"},
			{ID: uuid.New(), AttemptNumber: 3, ClimbingType: "bouldering", GradingSystem: ptr("v_scale"), Grade: ptr("V5"), Result: "incomplete"},
		},
	}
	status(t, f.request(t, "POST", "/api/v1/workouts", workout, cookie, session.CSRFToken, origin), 201)
	workout.ClimbingAttempts[2].Style = ptr("flash")
	workout.ID = uuid.New()
	status(t, f.request(t, "POST", "/api/v1/workouts", workout, cookie, session.CSRFToken, origin), 422)
	workout.ClimbingAttempts = nil
	workout.ClimbingDetails = nil
	status(t, f.request(t, "POST", "/api/v1/workouts", workout, cookie, session.CSRFToken, origin), 201)
	data := f.request(t, "GET", "/api/v1/analytics/climbing", nil, cookie, "", "")
	status(t, data, 200)
	stats := decode[analytics.ClimbingStats](t, data)
	if stats.Attempts != 3 || stats.Completed != 2 || len(stats.Groups) != 2 || *stats.Groups[1].HighestGrade != "V4" {
		t.Fatalf("invalid climbing group aggregates: %+v", stats)
	}
	data = f.request(t, "GET", "/api/v1/analytics/cardio", nil, cookie, "", "")
	status(t, data, 200)
	cardio := decode[platform.Collection[analytics.CardioItem]](t, data)
	if len(cardio.Items) != 1 || cardio.Items[0].PaceSecondsPerKm != nil || *cardio.Items[0].Segment.AverageSpeedKmh != 5.5 {
		t.Fatal("cardio did not preserve unknown measurements")
	}
	date := "/api/v1/recovery/2026-11-25"
	first := f.request(t, "PUT", date, map[string]any{"sleepDurationMinutes": 450, "fingerCondition": "normal"}, cookie, session.CSRFToken, origin)
	status(t, first, 200)
	second := f.request(t, "PUT", date, map[string]any{"sleepDurationMinutes": 440, "fatigueLevel": 2}, cookie, session.CSRFToken, origin)
	status(t, second, 200)
	if decode[recovery.Log](t, first).ID != decode[recovery.Log](t, second).ID {
		t.Fatal("same date created another recovery row")
	}
	status(t, f.request(t, "PUT", date, map[string]any{"mood": 6}, cookie, session.CSRFToken, origin), 422)
	body := f.request(t, "POST", "/api/v1/body-metrics", map[string]any{"measuredAt": "2026-11-25T22:40:00Z", "weightKg": 74.2}, cookie, session.CSRFToken, origin)
	status(t, body, 201)
	measurement := decode[recovery.BodyMetric](t, body)
	status(t, f.request(t, "PATCH", "/api/v1/body-metrics/"+measurement.ID.String(), map[string]any{"waistCm": 78.5}, cookie, session.CSRFToken, origin), 200)
	body = f.request(t, "GET", "/api/v1/body-metrics?from=2026-11-26&to=2026-11-26", nil, cookie, "", "")
	status(t, body, 200)
	if len(decode[platform.Collection[recovery.BodyMetric]](t, body).Items) != 1 {
		t.Fatal("body metric date filtering is not user-local")
	}
	jsonFile := f.request(t, "GET", "/api/v1/export/json", nil, cookie, "", "")
	status(t, jsonFile, 200)
	export := decode[struct {
		SchemaVersion int
		Workouts      []workouts.Workout
		Recovery      []recovery.Log
		BodyMetrics   []recovery.BodyMetric
	}](t, jsonFile)
	if export.SchemaVersion != 1 || len(export.Workouts) != 3 || len(export.Recovery) != 1 || len(export.BodyMetrics) != 1 || strings.Contains(jsonFile.Body.String(), "passwordHash") {
		t.Fatal("unexpected account export")
	}
	for _, table := range []string{"workouts", "exercise_sets", "climbing_attempts", "recovery", "body_metrics"} {
		file := f.request(t, "GET", "/api/v1/export/csv?table="+table, nil, cookie, "", "")
		status(t, file, 200)
		if !strings.Contains(file.Header().Get("Content-Disposition"), table) || strings.Count(file.Body.String(), "\n") < 2 {
			t.Fatalf("expected exported rows in %s", table)
		}
	}
	measure := f.request(t, "GET", "/api/v1/analytics/exercises/"+historical.Exercises[0].ExerciseID.String(), nil, cookie, "", "")
	status(t, measure, 200)
	progress := decode[struct {
		Records analytics.ExerciseRecords
		Items   []analytics.ExerciseItem
	}](t, measure)
	if len(progress.Items) != 1 || *progress.Records.MaxPlatformHeightCm != 75 || progress.Items[0].VolumeKg != nil {
		t.Fatal("unexpected strength records")
	}
}

func TestMigrateWorkoutPlacesByAccount(t *testing.T) {
	f := start(t)
	ctx := context.Background()
	check(t, platform.Migrate(ctx, f.pool, true, io.Discard))
	f.createUser(t, "old-a@example.test")
	f.createUser(t, "old-b@example.test")
	_, err := f.pool.Exec(ctx, `
		INSERT INTO places (name, name_key) VALUES ('Old gym', 'old gym'), ('Unused', 'unused');
		INSERT INTO workouts (id, user_id, type, status, title, workout_date, location, creation_payload_hash, place_id)
		SELECT gen_random_uuid(), u.id, 'strength', 'completed', 'Legacy', current_date, p.name, sha256(''::bytea), p.id
		FROM users u CROSS JOIN places p WHERE p.name = 'Old gym';
		INSERT INTO workouts (id, user_id, type, status, title, workout_date, location, creation_payload_hash)
		SELECT gen_random_uuid(), u.id, 'strength', 'completed', 'Legacy', current_date, v.name, sha256(''::bytea)
		FROM users u CROSS JOIN (VALUES ('  Old   Gym '), ('Private park')) AS v(name)
		WHERE u.email = 'old-a@example.test';`)
	check(t, err)
	check(t, platform.Migrate(ctx, f.pool, false, io.Discard))
	for email, want := range map[string]int{"old-a@example.test": 2, "old-b@example.test": 1} {
		cookie, _ := f.login(t, email)
		res := f.request(t, "GET", "/api/v1/places", nil, cookie, "", "")
		status(t, res, 200)
		if items := decode[platform.Collection[places.Place]](t, res).Items; len(items) != want || items[0].Name != "Old gym" || (want == 2 && items[1].Name != "Private park") {
			t.Fatalf("unexpected migrated places for %s: %+v", email, items)
		}
	}
	var missing int
	check(t, f.pool.QueryRow(ctx, "SELECT count(*) FROM workouts WHERE place_id IS NULL").Scan(&missing))
	if missing != 0 {
		t.Fatal("migration left workout locations unlinked")
	}
}

func TestPersonalPlacesAndSavedCardioEstimates(t *testing.T) {
	f := start(t)
	f.createUser(t, "place-owner@example.test")
	f.createUser(t, "place-visitor@example.test")
	owner, account := f.login(t, "place-owner@example.test")
	other, otherAccount := f.login(t, "place-visitor@example.test")
	listPlaces := func(cookie *http.Cookie, query string) []places.Place {
		t.Helper()
		response := f.request(t, "GET", "/api/v1/places"+query, nil, cookie, "", "")
		status(t, response, 200)
		return decode[platform.Collection[places.Place]](t, response).Items
	}
	savePlace := func(cookie *http.Cookie, csrf, name string) places.Place {
		t.Helper()
		response := f.request(t, "POST", "/api/v1/places", map[string]string{"name": name}, cookie, csrf, origin)
		status(t, response, 200)
		return decode[places.Place](t, response)
	}
	place := savePlace(owner, account.CSRFToken, " Скалодром  Север ")
	if place.ID == uuid.Nil || place.Name != "Скалодром Север" {
		t.Fatalf("place was not normalized: %+v", place)
	}
	if items := listPlaces(other, "?q=север&mine=false"); len(items) != 0 {
		t.Fatal("account saw a place saved by another user")
	}
	if repeated := savePlace(owner, account.CSRFToken, "скалодром север"); repeated != place {
		t.Fatal("case-only difference created a duplicate")
	}
	otherPlace := savePlace(other, otherAccount.CSRFToken, "скалодром север")
	if otherPlace.ID == place.ID || otherPlace.Name != "скалодром север" {
		t.Fatal("two accounts shared an identifier or display name")
	}
	private := workouts.Input{ID: uuid.New(), Type: "strength", Status: "draft", Title: "Private", WorkoutDate: "2026-11-26", Location: ptr("Личное  место")}
	create := func(data workouts.Input) *httptest.ResponseRecorder {
		return f.request(t, "POST", "/api/v1/workouts", data, owner, account.CSRFToken, origin)
	}
	response := create(private)
	status(t, response, 201)
	privateWorkout := decode[workouts.Workout](t, response)
	if items := listPlaces(owner, "?mine=true"); len(items) != 1 || privateWorkout.PlaceID == nil || items[0].ID != *privateWorkout.PlaceID || items[0].Name != "Личное место" {
		t.Fatalf("saved workout missing from owner suggestions: %+v", items)
	}
	if items := listPlaces(other, ""); len(items) != 1 || items[0] != otherPlace {
		t.Fatalf("private data in other account's suggestions: %+v", items)
	}
	foreign := private
	foreign.ID, foreign.PlaceID = uuid.New(), &otherPlace.ID
	status(t, create(foreign), 422)
	workoutPath := "/api/v1/workouts/" + private.ID.String()
	status(t, f.request(t, "PATCH", workoutPath, map[string]any{"revision": 1, "placeId": otherPlace.ID}, owner, account.CSRFToken, origin), 422)
	status(t, f.request(t, "PATCH", workoutPath, map[string]any{"revision": 1, "location": "Парк"}, owner, account.CSRFToken, origin), 200)
	if items := listPlaces(owner, "?q=парк"); len(items) != 1 || items[0].Name != "Парк" {
		t.Fatal("edited workout location was not saved")
	}
	if items := listPlaces(owner, "?q=личное"); len(items) != 1 || items[0].ID != *privateWorkout.PlaceID {
		t.Fatal("editing the workout removed its previous saved place")
	}
	for _, sample := range []struct {
		date   string
		weight float64
	}{
		{"2026-11-26T20:00:00Z", 80}, {"2026-11-26T22:00:00Z", 120},
	} {
		status(t, f.request(t, "POST", "/api/v1/body-metrics", map[string]any{"measuredAt": sample.date, "weightKg": sample.weight}, owner, account.CSRFToken, origin), 201)
	}
	session := workouts.Input{ID: uuid.New(), Type: "cardio", Status: "completed", Title: "Treadmill", WorkoutDate: "2026-11-26", PlaceID: &place.ID,
		CardioSegments: []cardio.Segment{{
			ID: uuid.New(), ActivityType: "treadmill_walk", DurationSeconds: ptr(int32(480)), AverageSpeedKmh: ptr(5.5),
			InclineValue: ptr(5.0), InclineUnit: ptr("percent"), AutoDistance: true, AutoElevation: true, AutoCalories: true, DistanceMeters: ptr(1.0),
		}}}
	response = create(session)
	status(t, response, 201)
	stored := decode[workouts.Workout](t, response)
	values := stored.CardioSegments[0]
	if stored.Location == nil || *stored.Location != place.Name ||
		values.DistanceMeters == nil || *values.DistanceMeters != 733.33 ||
		values.ElevationGainMeters == nil || *values.ElevationGainMeters != 36.62 ||
		values.Calories == nil || *values.Calories != 67 {
		t.Fatalf("workout did not resolve place name and estimates: %+v", stored)
	}
	status(t, create(session), 200)
	path := "/api/v1/workouts?location=" + url.QueryEscape("СКАЛОДРОМ Север")
	list := f.request(t, "GET", path, nil, owner, "", "")
	status(t, list, 200)
	if len(decode[platform.Collection[workouts.Workout]](t, list).Items) != 1 {
		t.Fatal("owner history did not filter by place")
	}
	list = f.request(t, "GET", path, nil, other, "", "")
	status(t, list, 200)
	if len(decode[platform.Collection[workouts.Workout]](t, list).Items) != 0 {
		t.Fatal("place filter exposed another account's workouts")
	}
}
