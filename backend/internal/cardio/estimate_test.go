package cardio

import (
	"math"
	"testing"
)

func ptr[T any](value T) *T { return &value }

func TestTreadmillEstimates(t *testing.T) {
	base := Segment{
		ActivityType: "treadmill_walk", DurationSeconds: ptr(int32(480)), AverageSpeedKmh: ptr(5.5),
		InclineValue: ptr(5.0), InclineUnit: ptr("percent"), AutoDistance: true, AutoElevation: true, AutoCalories: true,
	}
	t.Run("saves rounded estimates", func(t *testing.T) {
		segment := base
		segment.Estimate(ptr(80.0))
		if segment.DistanceMeters == nil || *segment.DistanceMeters != 733.33 || segment.ElevationGainMeters == nil ||
			*segment.ElevationGainMeters != 36.62 || segment.Calories == nil || *segment.Calories != 67 {
			t.Fatalf("unexpected estimates: distance=%v elevation=%v calories=%v", segment.DistanceMeters, segment.ElevationGainMeters, segment.Calories)
		}
	})
	t.Run("uses belt length and angle for degrees", func(t *testing.T) {
		segment := base
		segment.AutoDistance = false
		segment.DistanceMeters = ptr(1000.0)
		segment.InclineValue, segment.InclineUnit = ptr(30.0), ptr("degrees")
		segment.Estimate(ptr(80.0))
		if *segment.DistanceMeters != 1000 || segment.ElevationGainMeters == nil || math.Abs(*segment.ElevationGainMeters-500) > 0.01 || segment.Calories != nil {
			t.Fatal("wrong elevation, modified manual distance, or unsupported calorie estimate")
		}
	})
	t.Run("preserves unknown and manual values", func(t *testing.T) {
		segment := base
		segment.InclineUnit = ptr("unknown")
		segment.AutoCalories = false
		segment.Calories = ptr(int32(40))
		segment.Estimate(nil)
		if segment.ElevationGainMeters != nil || segment.Calories == nil || *segment.Calories != 40 {
			t.Fatal("unknown grade caused an estimate or the manual calorie value changed")
		}
	})
}
