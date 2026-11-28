package climbing

import (
	"regexp"
	"strconv"
	"strings"

	"github.com/google/uuid"
	"ridge/internal/platform"
)

type Details struct {
	TechnicalObservations *string `json:"technicalObservations"`
	CoachFeedback         *string `json:"coachFeedback"`
	FearOfHeight          *int16  `json:"fearOfHeight"`
	FingerFatigue         *int16  `json:"fingerFatigue"`
	ForearmFatigue        *int16  `json:"forearmFatigue"`
}

type Attempt struct {
	ID              uuid.UUID `json:"id"`
	RouteName       *string   `json:"routeName"`
	RouteColor      *string   `json:"routeColor"`
	GradingSystem   *string   `json:"gradingSystem"`
	Grade           *string   `json:"grade"`
	ClimbingType    string    `json:"climbingType"`
	AttemptNumber   int32     `json:"attemptNumber"`
	Result          string    `json:"result"`
	Style           *string   `json:"style"`
	DurationSeconds *int32    `json:"durationSeconds"`
	Notes           *string   `json:"notes"`
}

func (d *Details) Validate() error {
	if d == nil {
		return nil
	}
	if !platform.ValidText(d.TechnicalObservations, 8000, true) || !platform.ValidText(d.CoachFeedback, 8000, true) {
		return platform.Invalid("climbingDetails", "Climbing notes are too long.")
	}
	for _, value := range []*int16{d.FearOfHeight, d.FingerFatigue, d.ForearmFatigue} {
		if value != nil && (*value < 1 || *value > 5) {
			return platform.Invalid("climbingDetails", "Scales must be from 1 to 5.")
		}
	}
	return nil
}

func (a Attempt) Validate() error {
	if a.ID == uuid.Nil || a.AttemptNumber < 1 || !platform.OneOf(a.ClimbingType, "bouldering", "auto_belay", "top_rope", "lead") ||
		!platform.OneOf(a.Result, "completed", "incomplete") || !platform.ValidText(a.RouteName, 160, false) ||
		!platform.ValidText(a.RouteColor, 160, false) || !platform.ValidText(a.Notes, 8000, true) || (a.DurationSeconds != nil && *a.DurationSeconds <= 0) {
		return platform.Invalid("climbingAttempts", "Invalid climbing attempt.")
	}
	if (a.Grade == nil) != (a.GradingSystem == nil) || a.Grade != nil && (!platform.ValidText(a.Grade, 24, false) || !platform.OneOf(*a.GradingSystem, "french", "fontainebleau", "v_scale", "yds")) {
		return platform.Invalid("climbingAttempts.grade", "Specify a grade and a supported grading system together.")
	}
	if a.Style != nil && (a.Result != "completed" || !platform.OneOf(*a.Style, "onsight", "flash", "redpoint", "other")) {
		return platform.Invalid("climbingAttempts.style", "Style applies to a completed ascent.")
	}
	return nil
}

var frenchGrade = regexp.MustCompile(`^([1-9])([abc]?)(\+?)$`)
var vGrade = regexp.MustCompile(`^v([0-9]{1,2})$`)
var ydsGrade = regexp.MustCompile(`^5\.([0-9]{1,2})([abcd]?)$`)

// Rank compares recognized grades only within a single grading system.
func Rank(system, grade string) (int, bool) {
	normalized := strings.ToLower(strings.TrimSpace(grade))
	switch system {
	case "french", "fontainebleau":
		parts := frenchGrade.FindStringSubmatch(normalized)
		if parts == nil {
			return 0, false
		}
		n, _ := strconv.Atoi(parts[1])
		suffix := strings.Index(" abc", parts[2])
		bonus := 0
		if parts[3] == "+" {
			bonus = 1
		}
		return n*8 + suffix*2 + bonus, true
	case "v_scale":
		if normalized == "vb" {
			return -1, true
		}
		parts := vGrade.FindStringSubmatch(normalized)
		if parts == nil {
			return 0, false
		}
		n, _ := strconv.Atoi(parts[1])
		return n, true
	case "yds":
		parts := ydsGrade.FindStringSubmatch(normalized)
		if parts == nil {
			return 0, false
		}
		n, _ := strconv.Atoi(parts[1])
		return n*5 + strings.Index(" abcd", parts[2]), true
	default:
		return 0, false
	}
}
