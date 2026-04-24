package classes

import (
	"net/http"
	"database/sql"
	"encoding/json"
	"context"
	"errors"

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

	type templateResponse struct {
		ID              uuid.UUID `json:"id"`
		GymID           uuid.UUID `json:"gym_id"`
		Name            string    `json:"name"`
		Description     string    `json:"description"`
		DayOfWeek       int32     `json:"day_of_week"`
		StartTime       string    `json:"start_time"`
		DurationMinutes int32     `json:"duration_minutes"`
		Capacity        int32     `json:"capacity"`
	}

	jsonfuncs.RespondWithJSON(w, http.StatusCreated, templateResponse{
		ID:              template.ID,
		GymID:           template.GymID,
		Name:            template.Name,
		Description:     template.Description.String,
		DayOfWeek:       template.DayOfWeek,
		StartTime:       template.StartTime,
		DurationMinutes: template.DurationMinutes,
		Capacity:        template.Capacity,
	})
}



func (h *Handler) DeleteClassTemplate(w http.ResponseWriter, r *http.Request) {
    userID, _ := auth.GetUserIDFromContext(r.Context())

    gymID, err := uuid.Parse(r.PathValue("gym_id"))
    templateID, err2 := uuid.Parse(r.PathValue("template_id"))
    if err != nil || err2 != nil {
        jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid uuid", nil)
        return
    }

    // 🔒 Verify Ownership
    if err := h.CheckGymRole(r.Context(), userID, gymID); err != nil {
        jsonfuncs.RespondWithError(w, http.StatusForbidden, err.Error(), nil)
        return
    }

    if err := h.queries.DeleteClassTemplate(r.Context(), templateID); err != nil {
        jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to delete", err)
        return
    }

    w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) ListClassTemplates(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.GetUserIDFromContext(r.Context())
	if !ok {
		jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "unauthorized", nil)
		return
	}

	gymID, err := uuid.Parse(r.PathValue("gym_id"))
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid gym id", err)
		return
	}

	if err := h.CheckGymRole(r.Context(), userID, gymID); err != nil {
		jsonfuncs.RespondWithError(w, http.StatusForbidden, err.Error(), nil)
		return
	}

	templates, err := h.queries.ListClassTemplatesByGym(r.Context(), gymID)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to list templates", err)
		return
	}

	type templateResponse struct {
		ID              uuid.UUID `json:"id"`
		GymID           uuid.UUID `json:"gym_id"`
		Name            string    `json:"name"`
		Description     string    `json:"description"`
		DayOfWeek       int32     `json:"day_of_week"`
		StartTime       string    `json:"start_time"`
		DurationMinutes int32     `json:"duration_minutes"`
		Capacity        int32     `json:"capacity"`
	}

	res := make([]templateResponse, 0, len(templates))
	for _, t := range templates {
		res = append(res, templateResponse{
			ID:              t.ID,
			GymID:           t.GymID,
			Name:            t.Name,
			Description:     t.Description.String,
			DayOfWeek:       t.DayOfWeek,
			StartTime:       t.StartTime,
			DurationMinutes: t.DurationMinutes,
			Capacity:        t.Capacity,
		})
	}

	jsonfuncs.RespondWithJSON(w, http.StatusOK, res)
}

func (h *Handler) CheckGymRole(ctx context.Context, userID, gymID uuid.UUID) error {
    role, err := h.queries.GetGymUserRole(ctx, database.GetGymUserRoleParams{
        UserID: userID,
        GymID:  gymID,
    })
    
    if err != nil {
        return errors.New("you are not a member of this gym")
    }

    
    if role != "owner" {
		return errors.New("not gym owner")
	}

    return nil
}
