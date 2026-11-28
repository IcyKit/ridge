package exercises

import (
	"context"

	"github.com/jackc/pgx/v5/pgxpool"
)

type builtin struct {
	slug, name, group, equipment, configuration string
}

var catalog = []builtin{
	{"step-ups", "Зашагивания на платформу", "Ноги", "Платформа", "step"},
	{"reverse-lunges", "Обратные выпады", "Ноги", "Гантели", "unilateral-load"},
	{"bulgarian-split-squats", "Болгарские сплит-приседания", "Ноги", "Гантели", "unilateral-load"},
	{"squats", "Приседания", "Ноги", "Штанга", "load"},
	{"leg-press", "Жим ногами", "Ноги", "Тренажёр", "load"},
	{"horizontal-back-extensions", "Горизонтальная гиперэкстензия", "Спина", "Скамья", "optional-load"},
	{"45-degree-back-extensions", "Гиперэкстензия под 45°", "Спина", "Скамья", "optional-load"},
	{"dead-bug", "Мёртвый жук", "Кор", "Коврик", "unilateral"},
	{"bird-dog", "Птица-собака", "Кор", "Коврик", "unilateral"},
	{"front-plank", "Планка", "Кор", "Коврик", "hold"},
	{"side-plank", "Боковая планка", "Кор", "Коврик", "unilateral-hold"},
	{"incline-plank-shoulder-taps", "Касания плеч в наклонной планке", "Кор", "Скамья", "unilateral"},
	{"pallof-press", "Жим Паллофа", "Кор", "Блок", "unilateral-load"},
	{"glute-bridge", "Ягодичный мост", "Ноги", "Коврик", "optional-load"},
	{"pull-ups", "Подтягивания", "Спина", "Перекладина", "optional-load"},
	{"scapular-pull-ups", "Лопаточные подтягивания", "Спина", "Перекладина", "reps"},
	{"dead-hang", "Вис на перекладине", "Хват", "Перекладина", "hold"},
	{"lat-pulldown", "Тяга верхнего блока", "Спина", "Блок", "load"},
	{"seated-cable-row", "Горизонтальная тяга блока", "Спина", "Блок", "load"},
	{"dumbbell-row", "Тяга гантели в наклоне", "Спина", "Гантель", "unilateral-load"},
	{"bench-press", "Жим штанги лёжа", "Грудь", "Штанга", "load"},
	{"dumbbell-press", "Жим гантелей лёжа", "Грудь", "Гантели", "load"},
	{"push-ups", "Отжимания", "Грудь", "Коврик", "optional-load"},
	{"romanian-deadlift", "Румынская тяга", "Ноги", "Штанга", "load"},
	{"farmers-walk", "Прогулка фермера", "Хват", "Гантели", "carry"},
	{"goblet-squat", "Гоблет-приседания", "Ноги", "Гиря", "load"},
	{"deadlift", "Становая тяга", "Ноги", "Штанга", "load"},
	{"hip-thrust", "Подъём таза со штангой", "Ноги", "Штанга", "load"},
	{"calf-raise", "Подъёмы на носки", "Ноги", "Гантели", "optional-load"},
	{"hamstring-curl", "Сгибание ног", "Ноги", "Тренажёр", "load"},
	{"leg-extension", "Разгибание ног", "Ноги", "Тренажёр", "load"},
	{"overhead-press", "Жим над головой", "Плечи", "Штанга", "load"},
	{"dumbbell-lateral-raise", "Подъёмы гантелей в стороны", "Плечи", "Гантели", "load"},
	{"face-pull", "Тяга каната к лицу", "Плечи", "Блок", "load"},
	{"external-rotation", "Наружная ротация плеча", "Плечи", "Резинка", "unilateral"},
	{"dumbbell-curl", "Сгибание рук с гантелями", "Руки", "Гантели", "unilateral-load"},
	{"triceps-pushdown", "Разгибание рук на блоке", "Руки", "Блок", "load"},
	{"reverse-wrist-curl", "Разгибание кисти", "Хват", "Гантели", "unilateral-load"},
	{"fingerboard-hang", "Вис на фингерборде", "Хват", "Фингерборд", "weighted-hold"},
	{"hollow-body-hold", "Удержание лодочки", "Кор", "Коврик", "hold"},
	{"hanging-knee-raise", "Подъёмы коленей в висе", "Кор", "Перекладина", "reps"},
	{"suitcase-carry", "Переноска гири в одной руке", "Хват", "Гиря", "unilateral-carry"},
	{"single-leg-deadlift", "Румынская тяга на одной ноге", "Ноги", "Гантели", "unilateral-load"},
	{"wall-sit", "Стульчик у стены", "Ноги", "Стена", "hold"},
	{"wrist-pronation", "Пронация предплечья", "Хват", "Гантель", "unilateral-load"},
}

func measurement(kind string) Config {
	allowed, required := []string{"repetitions"}, []string{"repetitions"}
	side := "none"
	volume := false
	switch kind {
	case "load":
		allowed, required, volume = []string{"repetitions", "weightKg"}, []string{"repetitions", "weightKg"}, true
	case "optional-load":
		allowed = []string{"repetitions", "weightKg"}
	case "unilateral":
		allowed, side = []string{"repetitions", "side"}, "unilateral"
	case "unilateral-load":
		allowed, side, volume = []string{"repetitions", "weightKg", "side"}, "unilateral", true
	case "step":
		allowed, required, side = []string{"repetitions", "platformHeightCm", "side"}, []string{"repetitions", "platformHeightCm"}, "unilateral"
	case "hold":
		allowed, required = []string{"durationSeconds"}, []string{"durationSeconds"}
	case "weighted-hold":
		allowed, required = []string{"durationSeconds", "weightKg"}, []string{"durationSeconds"}
	case "unilateral-hold":
		allowed, required, side = []string{"durationSeconds", "side"}, []string{"durationSeconds"}, "unilateral"
	case "carry":
		allowed, required = []string{"distanceMeters", "weightKg"}, []string{"distanceMeters"}
	case "unilateral-carry":
		allowed, required, side = []string{"distanceMeters", "weightKg", "side"}, []string{"distanceMeters"}, "unilateral"
	}
	if side == "unilateral" {
		required = append(required, "side")
	}
	return Config{Allowed: append(allowed, "rpe", "restSeconds"), Required: required, SideMode: side, ExternalLoadVolume: volume}
}

func Seed(ctx context.Context, pool *pgxpool.Pool) error {
	tx, err := pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx)
	for _, e := range catalog {
		if _, err := tx.Exec(ctx, `INSERT INTO exercises (name,slug,muscle_groups,equipment,measurement_config)
			VALUES ($1,$2,$3,$4,$5) ON CONFLICT (slug) WHERE owner_user_id IS NULL DO NOTHING`,
			e.name, e.slug, []string{e.group}, []string{e.equipment}, measurement(e.configuration)); err != nil {
			return err
		}
	}
	return tx.Commit(ctx)
}
