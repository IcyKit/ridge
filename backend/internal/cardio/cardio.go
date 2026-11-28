package cardio

import (
	"math"

	"ridge/internal/platform"

	"github.com/google/uuid"
)

type Segment struct {
	ID                  uuid.UUID `json:"id"`
	Position            int32     `json:"position"`
	ActivityType        string    `json:"activityType"`
	DurationSeconds     *int32    `json:"durationSeconds"`
	DistanceMeters      *float64  `json:"distanceMeters"`
	AverageSpeedKmh     *float64  `json:"averageSpeedKmh"`
	InclineValue        *float64  `json:"inclineValue"`
	InclineUnit         *string   `json:"inclineUnit"`
	ElevationGainMeters *float64  `json:"elevationGainMeters"`
	AverageHeartRate    *int32    `json:"averageHeartRate"`
	MaxHeartRate        *int32    `json:"maxHeartRate"`
	Calories            *int32    `json:"calories"`
	BackpackWeightKg    *float64  `json:"backpackWeightKg"`
	Notes               *string   `json:"notes"`
	AutoDistance        bool      `json:"autoDistance,omitempty"`
	AutoElevation       bool      `json:"autoElevation,omitempty"`
	AutoCalories        bool      `json:"autoCalories,omitempty"`
}

func (s Segment) Validate() error {
	if s.ID == uuid.Nil || s.Position < 0 || !platform.OneOf(s.ActivityType, "treadmill_walk", "running", "cycling", "hiking", "swimming", "kayaking", "other") ||
		!platform.ValidText(s.Notes, 8000, true) || (s.DurationSeconds != nil && *s.DurationSeconds <= 0) || (s.Calories != nil && *s.Calories < 0) {
		return platform.Invalid("cardioSegments", "Invalid cardio segment.")
	}
	for _, value := range []struct {
		value *float64
		max   float64
	}{
		{s.DistanceMeters, 9_999_999_999.99}, {s.AverageSpeedKmh, 99999.99}, {s.ElevationGainMeters, 9_999_999.99}, {s.BackpackWeightKg, 99999.99},
	} {
		if value.value != nil && (math.IsNaN(*value.value) || *value.value < 0 || *value.value > value.max) {
			return platform.Invalid("cardioSegments", "Cardio measurement is out of range.")
		}
	}
	if (s.InclineValue == nil) != (s.InclineUnit == nil) || s.InclineValue != nil &&
		(math.IsNaN(*s.InclineValue) || math.Abs(*s.InclineValue) > 100 || !platform.OneOf(*s.InclineUnit, "percent", "degrees", "unknown")) {
		return platform.Invalid("cardioSegments.inclineUnit", "Record an incline value and unit together.")
	}
	for _, hr := range []*int32{s.AverageHeartRate, s.MaxHeartRate} {
		if hr != nil && (*hr < 1 || *hr > 300) {
			return platform.Invalid("cardioSegments.heartRate", "Heart rate is out of range.")
		}
	}
	if s.AverageHeartRate != nil && s.MaxHeartRate != nil && *s.AverageHeartRate > *s.MaxHeartRate {
		return platform.Invalid("cardioSegments.maxHeartRate", "Maximum heart rate must be at least the average.")
	}
	if s.BackpackWeightKg != nil && s.ActivityType != "hiking" {
		return platform.Invalid("cardioSegments.backpackWeightKg", "Backpack weight applies to hiking.")
	}
	return nil
}

func (s Segment) Pace() *float64 {
	if s.DurationSeconds == nil || s.DistanceMeters == nil || *s.DistanceMeters <= 0 {
		return nil
	}
	pace := float64(*s.DurationSeconds) * 1000 / *s.DistanceMeters
	return &pace
}

// ClearAutomaticValues excludes previously displayed estimates from validation
// and from the original create payload hash.
func (s *Segment) ClearAutomaticValues() {
	if s.AutoDistance {
		s.DistanceMeters = nil
	}
	if s.AutoElevation {
		s.ElevationGainMeters = nil
	}
	if s.AutoCalories {
		s.Calories = nil
	}
}

func (s Segment) treadmillAngle() (float64, bool) {
	if s.ActivityType != "treadmill_walk" || s.InclineValue == nil || s.InclineUnit == nil {
		return 0, false
	}
	switch *s.InclineUnit {
	case "percent":
		return math.Atan(*s.InclineValue / 100), true
	case "degrees":
		return *s.InclineValue * math.Pi / 180, math.Abs(*s.InclineValue) < 90
	default:
		return 0, false
	}
}

func (s Segment) CanEstimateCalories() bool {
	angle, known := s.treadmillAngle()
	return s.AutoCalories && known && angle >= 0 && math.Tan(angle) <= .15+1e-9 &&
		s.DurationSeconds != nil && *s.DurationSeconds > 0 &&
		s.AverageSpeedKmh != nil && *s.AverageSpeedKmh >= 3 && *s.AverageSpeedKmh <= 6
}

// Estimate fills opted-in fields using the persisted units and steady-state
// treadmill walking expenditure. Existing manual measurements are preserved.
func (s *Segment) Estimate(bodyWeightKg *float64) {
	s.ClearAutomaticValues()
	if s.AutoDistance && s.DurationSeconds != nil && *s.DurationSeconds > 0 && s.AverageSpeedKmh != nil && *s.AverageSpeedKmh >= 0 {
		distance := math.Round(*s.AverageSpeedKmh*float64(*s.DurationSeconds)/3.6*100) / 100
		if distance <= 9_999_999_999.99 {
			s.DistanceMeters = &distance
		}
	}
	angle, known := s.treadmillAngle()
	if s.AutoElevation && known && s.DistanceMeters != nil {
		gain := math.Round(*s.DistanceMeters*math.Max(0, math.Sin(angle))*100) / 100
		if gain <= 9_999_999.99 {
			s.ElevationGainMeters = &gain
		}
	}
	if bodyWeightKg != nil && *bodyWeightKg > 0 && s.CanEstimateCalories() {
		speed := *s.AverageSpeedKmh * 1000 / 60
		oxygen := 3.5 + 0.1*speed + 1.8*speed*math.Tan(angle)
		estimate := math.Round(oxygen * *bodyWeightKg / 200 * (float64(*s.DurationSeconds) / 60))
		if estimate <= math.MaxInt32 {
			calories := int32(estimate)
			s.Calories = &calories
		}
	}
}
