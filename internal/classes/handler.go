package classes

import (
	"net/http"
	"database/sql"
	"time"
	"encoding/json"
	"sort"

	"github.com/google/uuid"
	"github.com/tjhughesdev/gripsync/internal/database"
	"github.com/tjhughesdev/gripsync/internal/auth"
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

func (h *Handler) CreateClassTemplate(w http.ResponseWriter, r *http.Request) {

	userID, ok := auth.GetUserIDFromContext(r.Context())
	if !ok {
		jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "unauthorized", nil)
		return
	}

	gymIDStr := r.PathValue("gym_id")
	gymID, err := uuid.Parse(gymIDStr)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid gym id", err)
		return
	}

	// 🔒 Check role
	role, err := h.queries.GetGymUserRole(r.Context(), database.GetGymUserRoleParams{
		UserID: userID,
		GymID:  gymID,
	})
	if err != nil || role != "owner" {
		jsonfuncs.RespondWithError(w, http.StatusForbidden, "not gym owner", err)
		return
	}

	type params struct {
		Name        string `json:"name"`
		Description string `json:"description"`
		DayOfWeek   int32  `json:"day_of_week"`
		StartTime   string `json:"start_time"` // "18:00"
		Duration    int32  `json:"duration_minutes"`
		Capacity    int32  `json:"capacity"`
	}

	var p params
	if err := json.NewDecoder(r.Body).Decode(&p); err != nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid body", err)
		return
	}

	template, err := h.queries.CreateClassTemplate(r.Context(), database.CreateClassTemplateParams{
		ID:              uuid.New(),
		GymID:           gymID,
		Name:            p.Name,
		Description:     sql.NullString{String: p.Description, Valid: p.Description != ""},
		DayOfWeek:       p.DayOfWeek,
		StartTime:       p.StartTime,
		DurationMinutes: p.Duration,
		Capacity:        p.Capacity,
	})

	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to create template", err)
		return
	}

	jsonfuncs.RespondWithJSON(w, http.StatusCreated, template)
}



// func (h *Handler) DeleteClassTemplate(w http.ResponseWriter, r *http.Request) {
//     userID, _ := auth.GetUserIDFromContext(r.Context())

//     gymID, err := uuid.Parse(r.PathValue("gym_id"))
//     templateID, err2 := uuid.Parse(r.PathValue("template_id"))
//     if err != nil || err2 != nil {
//         jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid uuid", nil)
//         return
//     }

//     // 🔒 Verify Ownership
//     if err := h.CheckGymRole(r.Context(), userID, gymID); err != nil {
//         jsonfuncs.RespondWithError(w, http.StatusForbidden, err.Error(), nil)
//         return
//     }

//     if err := h.queries.DeleteClassTemplate(r.Context(), templateID); err != nil {
//         jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to delete", err)
//         return
//     }

//     w.WriteHeader(http.StatusNoContent)
// }


func (h *Handler) GetSchedule(w http.ResponseWriter, r *http.Request) {
	gymIDStr := r.PathValue("gym_id")
	gymID, err := uuid.Parse(gymIDStr)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid gym id", err)
		return
	}

	templates, err := h.queries.ListClassTemplatesByGym(r.Context(), gymID)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to get templates", err)
		return
	}

	type session struct {
		TemplateID uuid.UUID `json:"template_id"`
		Name       string    `json:"name"`
		StartTime  time.Time `json:"start_time"`
		EndTime    time.Time `json:"end_time"`
		Capacity   int32     `json:"capacity"`
	}

	sessions := make([]session, 0)
    now := time.Now().UTC()

    // 1. Find the most recent Monday
    // Go's Sunday is 0, Monday is 1. 
    // We calculate how many days to subtract to get back to Monday.
    daysSinceMonday := int(now.Weekday()) - 1
    if daysSinceMonday < 0 { 
        daysSinceMonday = 6 // It's Sunday, so Monday was 6 days ago
    }
    
    // This is the Monday of the current week at 00:00:00
    startOfWeek := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, time.UTC).
        AddDate(0, 0, -daysSinceMonday)

    // 2. Loop through exactly 7 days starting from that Monday
    for i := 0; i < 7; i++ {
        currentDay := startOfWeek.AddDate(0, 0, i)

        for _, t := range templates {
            // Check if this template belongs on this weekday
            if int32(currentDay.Weekday()) != t.DayOfWeek {
                continue
            }

            // Parse our custom string time "18:00:00"
            parsedTime, _ := time.Parse("15:04:05", t.StartTime)

            start := time.Date(
                currentDay.Year(), currentDay.Month(), currentDay.Day(),
                parsedTime.Hour(), parsedTime.Minute(), 0, 0,
                time.UTC,
            )

            sessions = append(sessions, session{
                TemplateID: t.ID,
                Name:       t.Name,
                StartTime:  start,
                EndTime:    start.Add(time.Duration(t.DurationMinutes) * time.Minute),
                Capacity:   t.Capacity,
            })
        }
    }

    // Sort chronologically
    sort.Slice(sessions, func(i, j int) bool {
        return sessions[i].StartTime.Before(sessions[j].StartTime)
    })

    jsonfuncs.RespondWithJSON(w, http.StatusOK, sessions)
}