package recovery

import (
	"context"
	"encoding/json"
	"math"
	"time"

	"ridge/internal/platform"
	"ridge/internal/users"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type CheckIn struct {
	SleepDurationMinutes *int16  `json:"sleepDurationMinutes"`
	SleepQuality         *int16  `json:"sleepQuality"`
	FatigueLevel         *int16  `json:"fatigueLevel"`
	MuscleSoreness       *int16  `json:"muscleSoreness"`
	FingerCondition      *string `json:"fingerCondition"`
	Mood                 *int16  `json:"mood"`
	Notes                *string `json:"notes"`
}

type Log struct {
	CheckIn
	ID        uuid.UUID `json:"id"`
	Date      string    `json:"date"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

type BodyInput struct {
	MeasuredAt time.Time `json:"measuredAt"`
	WeightKg   float64   `json:"weightKg"`
	WaistCm    *float64  `json:"waistCm"`
	Notes      *string   `json:"notes"`
}

type BodyMetric struct {
	BodyInput
	ID uuid.UUID `json:"id"`
}

type Service struct{ pool *pgxpool.Pool }

func New(pool *pgxpool.Pool) *Service { return &Service{pool} }

const logColumns = "id,date::text,sleep_duration_minutes,sleep_quality,fatigue_level,muscle_soreness,finger_condition,mood,notes,created_at,updated_at"
const bodyColumns = "id,measured_at,weight_kg,waist_cm,notes"

func (input CheckIn) validate() error {
	if input.SleepDurationMinutes != nil && (*input.SleepDurationMinutes < 0 || *input.SleepDurationMinutes > 1440) {
		return platform.Invalid("sleepDurationMinutes", "Sleep duration must be between 0 and 1440 minutes.")
	}
	for _, value := range []*int16{input.SleepQuality, input.FatigueLevel, input.MuscleSoreness, input.Mood} {
		if value != nil && (*value < 1 || *value > 5) {
			return platform.Invalid("recovery", "Scales must be from 1 to 5.")
		}
	}
	if input.FingerCondition != nil && !platform.OneOf(*input.FingerCondition, "normal", "fatigued", "pain") || !platform.ValidText(input.Notes, 8000, true) {
		return platform.Invalid("recovery", "Invalid finger condition or notes.")
	}
	return nil
}

func (input *BodyInput) validate() error {
	if input.MeasuredAt.IsZero() || input.MeasuredAt.Year() < 1 || input.MeasuredAt.Year() > 9999 ||
		math.IsNaN(input.WeightKg) || input.WeightKg < .01 || input.WeightKg > 99999.99 ||
		input.WaistCm != nil && (math.IsNaN(*input.WaistCm) || *input.WaistCm < .01 || *input.WaistCm > 99999.99) ||
		!platform.ValidText(input.Notes, 8000, true) {
		return platform.Invalid("bodyMetrics", "Enter a timestamp, a positive weight, and optionally a positive waist circumference.")
	}
	input.MeasuredAt = input.MeasuredAt.UTC()
	return nil
}

func scanLog(row pgx.Row) (Log, error) {
	var data Log
	err := row.Scan(&data.ID, &data.Date, &data.SleepDurationMinutes, &data.SleepQuality, &data.FatigueLevel, &data.MuscleSoreness,
		&data.FingerCondition, &data.Mood, &data.Notes, &data.CreatedAt, &data.UpdatedAt)
	return data, err
}

func scanBody(row pgx.Row) (BodyMetric, error) {
	var data BodyMetric
	err := row.Scan(&data.ID, &data.MeasuredAt, &data.WeightKg, &data.WaistCm, &data.Notes)
	return data, err
}

func (s *Service) GetLog(ctx context.Context, user uuid.UUID, date string) (Log, error) {
	return scanLog(s.pool.QueryRow(ctx, "SELECT "+logColumns+" FROM recovery_logs WHERE user_id=$1 AND date=$2::text::date", user, date))
}

func (s *Service) SaveLog(ctx context.Context, user uuid.UUID, date string, input CheckIn) (Log, error) {
	if err := input.validate(); err != nil {
		return Log{}, err
	}
	return scanLog(s.pool.QueryRow(ctx, `INSERT INTO recovery_logs (user_id,date,sleep_duration_minutes,sleep_quality,fatigue_level,muscle_soreness,finger_condition,mood,notes)
		VALUES ($1,$2::text::date,$3,$4,$5,$6,$7,$8,$9)
		ON CONFLICT (user_id,date) DO UPDATE SET sleep_duration_minutes=excluded.sleep_duration_minutes,sleep_quality=excluded.sleep_quality,
		fatigue_level=excluded.fatigue_level,muscle_soreness=excluded.muscle_soreness,finger_condition=excluded.finger_condition,mood=excluded.mood,
		notes=excluded.notes,updated_at=now() RETURNING `+logColumns, user, date, input.SleepDurationMinutes, input.SleepQuality, input.FatigueLevel,
		input.MuscleSoreness, input.FingerCondition, input.Mood, input.Notes))
}

func (s *Service) Logs(ctx context.Context, user uuid.UUID, p platform.Page) ([]Log, error) {
	rows, err := s.pool.Query(ctx, "SELECT "+logColumns+` FROM recovery_logs WHERE user_id=$1
		AND ($2::date IS NULL OR date >= $2) AND ($3::date IS NULL OR date <= $3)
		ORDER BY CASE WHEN $4 THEN date END ASC, CASE WHEN NOT $4 THEN date END DESC LIMIT $5 OFFSET $6`, user, p.From, p.To, p.Ascending, p.Limit+1, p.Offset)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(row pgx.CollectableRow) (Log, error) { return scanLog(row) })
}

func (s *Service) Metrics(ctx context.Context, user users.Profile, p platform.Page) ([]BodyMetric, error) {
	rows, err := s.pool.Query(ctx, "SELECT "+bodyColumns+` FROM body_metrics WHERE user_id=$1
		AND ($2::date IS NULL OR (measured_at AT TIME ZONE $7)::date >= $2)
		AND ($3::date IS NULL OR (measured_at AT TIME ZONE $7)::date <= $3)
		ORDER BY CASE WHEN $4 THEN measured_at END ASC, CASE WHEN NOT $4 THEN measured_at END DESC, id
		LIMIT $5 OFFSET $6`, user.ID, p.From, p.To, p.Ascending, p.Limit+1, p.Offset, user.Timezone)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(row pgx.CollectableRow) (BodyMetric, error) { return scanBody(row) })
}

func (s *Service) CreateMetric(ctx context.Context, user uuid.UUID, body BodyInput) (BodyMetric, error) {
	if err := body.validate(); err != nil {
		return BodyMetric{}, err
	}
	return scanBody(s.pool.QueryRow(ctx, `INSERT INTO body_metrics (user_id,measured_at,weight_kg,waist_cm,notes) VALUES ($1,$2,$3,$4,$5)
		RETURNING `+bodyColumns, user, body.MeasuredAt, body.WeightKg, body.WaistCm, body.Notes))
}

func (s *Service) UpdateMetric(ctx context.Context, user, id uuid.UUID, patch map[string]json.RawMessage) (BodyMetric, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return BodyMetric{}, err
	}
	defer tx.Rollback(ctx)
	current, err := scanBody(tx.QueryRow(ctx, "SELECT "+bodyColumns+" FROM body_metrics WHERE user_id=$1 AND id=$2 FOR UPDATE", user, id))
	if err != nil {
		return BodyMetric{}, err
	}
	form := current.BodyInput
	if err := platform.Overlay(&form, patch); err != nil {
		return BodyMetric{}, err
	}
	if err := form.validate(); err != nil {
		return BodyMetric{}, err
	}
	newValue, err := scanBody(tx.QueryRow(ctx, `UPDATE body_metrics SET measured_at=$3,weight_kg=$4,waist_cm=$5,notes=$6
		WHERE user_id=$1 AND id=$2 RETURNING `+bodyColumns, user, id, form.MeasuredAt, form.WeightKg, form.WaistCm, form.Notes))
	if err != nil {
		return BodyMetric{}, err
	}
	return newValue, tx.Commit(ctx)
}

func (s *Service) DeleteMetric(ctx context.Context, user, id uuid.UUID) error {
	command, err := s.pool.Exec(ctx, "DELETE FROM body_metrics WHERE user_id=$1 AND id=$2", user, id)
	if err == nil && command.RowsAffected() == 0 {
		return pgx.ErrNoRows
	}
	return err
}
