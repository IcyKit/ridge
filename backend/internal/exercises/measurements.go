package exercises

import (
	"math"
	"slices"

	"ridge/internal/platform"

	"github.com/google/uuid"
)

type Config struct {
	Allowed            []string `json:"allowed"`
	Required           []string `json:"required"`
	SideMode           string   `json:"sideMode"`
	ExternalLoadVolume bool     `json:"externalLoadVolume"`
}

type Set struct {
	ID               uuid.UUID `json:"id"`
	SetNumber        int32     `json:"setNumber"`
	Repetitions      *int32    `json:"repetitions"`
	WeightKg         *float64  `json:"weightKg"`
	DurationSeconds  *int32    `json:"durationSeconds"`
	PlatformHeightCm *float64  `json:"platformHeightCm"`
	DistanceMeters   *float64  `json:"distanceMeters"`
	Side             string    `json:"side"`
	RPE              *float64  `json:"rpe"`
	RestSeconds      *int32    `json:"restSeconds"`
	IsWarmup         bool      `json:"isWarmup"`
	IsCompleted      bool      `json:"isCompleted"`
	Notes            *string   `json:"notes"`
}

var supported = []string{"repetitions", "weightKg", "durationSeconds", "platformHeightCm", "distanceMeters", "side", "rpe", "restSeconds"}

func (c Config) Validate() error {
	if len(c.Allowed) == 0 || !platform.OneOf(c.SideMode, "none", "unilateral") {
		return platform.Invalid("measurementConfig", "Choose metrics and a supported side mode.")
	}
	seen := map[string]bool{}
	primary := false
	for _, field := range c.Allowed {
		if !slices.Contains(supported, field) || seen[field] {
			return platform.Invalid("measurementConfig.allowed", "Unknown or repeated metric.")
		}
		if platform.OneOf(field, "repetitions", "durationSeconds", "platformHeightCm", "distanceMeters", "weightKg") {
			primary = true
		}
		seen[field] = true
	}
	if !primary || seen["side"] != (c.SideMode == "unilateral") {
		return platform.Invalid("measurementConfig.sideMode", "Metrics must agree with side mode.")
	}
	required := map[string]bool{}
	for _, field := range c.Required {
		if !seen[field] || required[field] {
			return platform.Invalid("measurementConfig.required", "Required metrics must be unique and allowed.")
		}
		required[field] = true
	}
	if c.ExternalLoadVolume && (!seen["weightKg"] || !seen["repetitions"] || seen["durationSeconds"] || seen["distanceMeters"] || seen["platformHeightCm"]) {
		return platform.Invalid("measurementConfig.externalLoadVolume", "Volume requires repetitions and external load without another primary measurement.")
	}
	return nil
}

func (c Config) ValidateSets(sets []Set) error {
	type group struct {
		side   string
		warmup bool
	}
	groups := map[int32]group{}
	sides := map[struct {
		number int32
		side   string
	}]bool{}
	ids := map[uuid.UUID]bool{}
	if len(sets) > 200 {
		return platform.Invalid("sets", "Too many sets in one exercise.")
	}
	for _, set := range sets {
		if set.ID == uuid.Nil || ids[set.ID] || set.SetNumber < 1 || !platform.ValidText(set.Notes, 8000, true) {
			return platform.Invalid("sets", "Invalid set identifier, number, or notes.")
		}
		ids[set.ID] = true
		if c.SideMode == "unilateral" && !platform.OneOf(set.Side, "left", "right", "both") ||
			c.SideMode == "none" && set.Side != "not_applicable" {
			return platform.Invalid("sets.side", "The selected side does not apply to this exercise.")
		}
		key := struct {
			number int32
			side   string
		}{set.SetNumber, set.Side}
		if sides[key] {
			return platform.Invalid("sets.side", "Each side can be recorded once per set number.")
		}
		sides[key] = true
		if previous, exists := groups[set.SetNumber]; exists && (!platform.OneOf(previous.side, "left", "right") || !platform.OneOf(set.Side, "left", "right") || previous.warmup != set.IsWarmup) {
			return platform.Invalid("sets.side", "Record either both sides together or a left/right pair with the same warm-up status.")
		}
		groups[set.SetNumber] = group{set.Side, set.IsWarmup}
		present := map[string]bool{
			"repetitions": set.Repetitions != nil, "weightKg": set.WeightKg != nil, "durationSeconds": set.DurationSeconds != nil,
			"platformHeightCm": set.PlatformHeightCm != nil, "distanceMeters": set.DistanceMeters != nil, "side": set.Side != "not_applicable",
			"rpe": set.RPE != nil, "restSeconds": set.RestSeconds != nil,
		}
		for field, exists := range present {
			if exists && !slices.Contains(c.Allowed, field) {
				return platform.Invalid("sets."+field, "Metric is not allowed for this exercise.")
			}
		}
		if set.IsCompleted {
			for _, field := range c.Required {
				if !present[field] {
					return platform.Invalid("sets."+field, "A completed set requires this metric.")
				}
			}
		}
		if (set.Repetitions != nil && *set.Repetitions < 1) || (set.DurationSeconds != nil && *set.DurationSeconds < 1) ||
			(set.RestSeconds != nil && *set.RestSeconds < 0) || !validNumber(set.WeightKg, 0, 99999.99) ||
			!validNumber(set.PlatformHeightCm, .01, 9999.99) || !validNumber(set.DistanceMeters, .01, 9_999_999_999.99) ||
			!validNumber(set.RPE, 0, 10) {
			return platform.Invalid("sets", "Measurement is out of range.")
		}
	}
	return nil
}

func validNumber(value *float64, minValue, maxValue float64) bool {
	return value == nil || (!math.IsNaN(*value) && *value >= minValue && *value <= maxValue)
}

func WorkingSets(sets []Set) int {
	complete := make(map[int32]bool)
	for _, set := range sets {
		prior, exists := complete[set.SetNumber]
		complete[set.SetNumber] = (!exists || prior) && set.IsCompleted && !set.IsWarmup
	}
	total := 0
	for _, done := range complete {
		if done {
			total++
		}
	}
	return total
}
