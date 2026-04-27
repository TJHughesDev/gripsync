package schedule

import (
	"net/http"
	"strings"
	"time"
	"context"

	"github.com/google/uuid"
	"github.com/tjhughesdev/gripsync/internal/database"
	"github.com/tjhughesdev/gripsync/internal/jsonfuncs"
)

type Handler struct {
	queries *database.Queries
}

func NewHandler(q *database.Queries) *Handler{
	return &Handler{
		queries: q,
	}
}

func (h *Handler) GetSchedule(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	gymIDStr := r.PathValue("gym_id")
	gymID, err := uuid.Parse(gymIDStr)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid gym id", err)
		return
	}

	// ✅ 1. Ensure sessions exist (core engine)
	if err := h.EnsureSessions(ctx, gymID); err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to ensure sessions", err)
		return
	}

	// ✅ 2. Determine week range (optional ?start=YYYY-MM-DD, defaults to current week Monday)
	var startOfWeek time.Time
	if startParam := r.URL.Query().Get("start"); startParam != "" {
		if parsed, err := time.Parse("2006-01-02", startParam); err == nil {
			startOfWeek = time.Date(parsed.Year(), parsed.Month(), parsed.Day(), 0, 0, 0, 0, time.UTC)
		}
	}
	if startOfWeek.IsZero() {
		now := time.Now().UTC()
		daysSinceMonday := int(now.Weekday()) - 1
		if daysSinceMonday < 0 {
			daysSinceMonday = 6
		}
		startOfWeek = time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC).AddDate(0, 0, -daysSinceMonday)
	}

	endOfWeek := startOfWeek.AddDate(0, 0, 7)

	// ✅ 3. Fetch real sessions from DB
	dbSessions, err := h.queries.GetSessionsByGymAndRange(ctx, database.GetSessionsByGymAndRangeParams{
		GymID: gymID,
		StartTime: startOfWeek,
		EndTime: endOfWeek,
	})
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to fetch sessions", err)
		return
	}

	// ✅ 4. Shape response
	type response struct {
		ID          uuid.UUID     `json:"id"`
		TemplateID  uuid.NullUUID `json:"template_id"`
		Name        string        `json:"name"`
		StartTime   time.Time     `json:"start_time"`
		EndTime     time.Time     `json:"end_time"`
		Capacity    int32         `json:"capacity"`
		BookedCount int64         `json:"booked_count"`
	}

	res := make([]response, 0, len(dbSessions))

	for _, s := range dbSessions {
		booked, _ := h.queries.CountBookingsForSession(ctx, s.ID)
		res = append(res, response{
			ID:          s.ID,
			TemplateID:  s.TemplateID,
			Name:        s.Name,
			StartTime:   s.StartDatetime,
			EndTime:     s.EndDatetime,
			Capacity:    s.Capacity,
			BookedCount: booked,
		})
	}

	jsonfuncs.RespondWithJSON(w, http.StatusOK, res)
}



func(h *Handler) EnsureSessions(ctx context.Context, gymID uuid.UUID) error{
	// 1. cleanup
	if err := h.queries.DeleteExpiredSessions(ctx); err != nil {
		return err
	}

    // 2. get templates
	templates, err := h.queries.ListClassTemplatesByGym(ctx, gymID)
	if err != nil {
		return err
	}

	// 3. generate sessions up to +8 weeks
	now := time.Now().UTC()
	endDate := now.AddDate(0, 0, 56)

	for _, tmpl := range templates {

		for d := now; d.Before(endDate); d = d.AddDate(0, 0, 1) {

			// match day of week
			if int32(d.Weekday()) != tmpl.DayOfWeek {
				continue
			}

			// convert str startime to time.time

			t, err := time.Parse("15:04:05", tmpl.StartTime)
			if err != nil {
				t, _ = time.Parse("15:04", tmpl.StartTime)
			}
			start := combineDateAndTime(d, t)
			end := start.Add(time.Duration(tmpl.DurationMinutes) * time.Minute)

			_, err = h.queries.CreateClassSession(ctx, database.CreateClassSessionParams{
				ID:            uuid.New(),
				GymID:         gymID,
				TemplateID:    uuid.NullUUID{UUID: tmpl.ID, Valid: true},
				StartDatetime: start,
				EndDatetime:   end,
				Capacity:      tmpl.Capacity,
			})
			if err != nil {
				msg := err.Error()
				if msg == "sql: no rows in result set" || strings.Contains(msg, "duplicate key") || strings.Contains(msg, "23505") {
					continue
				}
				return err
			}
		}
	}
	return nil
}

func combineDateAndTime(date time.Time, t time.Time) time.Time {
    return time.Date(
        date.Year(), date.Month(), date.Day(),
        t.Hour(), t.Minute(), t.Second(), 0,
        time.UTC,
    )
}