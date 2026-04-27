package gym

import (
	"encoding/json"
	"net/http"
	"context"
	"errors"
	"strings"

	"github.com/google/uuid"
	"github.com/tjhughesdev/gripsync/internal/auth"
	"github.com/tjhughesdev/gripsync/internal/database"
	"github.com/tjhughesdev/gripsync/internal/jsonfuncs"
)

type Handler struct {
	queries *database.Queries
	// jwtSecret string
}

func NewHandler(q *database.Queries) *Handler{
	return &Handler{
		queries: q,
		// jwtSecret: secret,
	}
}

func(h *Handler) CreateGym(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.GetUserIDFromContext(r.Context())
	if !ok {
		jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "user not authenticated", nil)
		return
	}

	type params struct {
		Name string `json:"name"`
	}

	var p params
	err := json.NewDecoder(r.Body).Decode(&p)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid json", err)
		return
	}

	_, err = h.queries.GetGymByName(r.Context(), p.Name)
	if err == nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "gym already exists", nil)
		return
	}

	gymID := uuid.New()
	gym, err := h.queries.CreateGym(r.Context(), database.CreateGymParams{
		ID: gymID,
		Name: p.Name,
	})
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "could not create gym", err)
		return
	}

	err = h.queries.CreateGymUser(r.Context(), database.CreateGymUserParams{
		UserID: userID,
		GymID: gymID,
		Role: "owner",
	})
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "could not assign owner", err)
		return
	}

	type gymResponse struct {
		ID        uuid.UUID `json:"id"`
		Name      string    `json:"name"`
		CreatedAt string    `json:"created_at"`
	}

	jsonfuncs.RespondWithJSON(w, http.StatusCreated, gymResponse{
		ID:        gym.ID,
		Name:      gym.Name,
		CreatedAt: gym.CreatedAt.String(),
	})
}

func (h *Handler) DeleteGym(w http.ResponseWriter, r *http.Request) {
	// check if user is gym owner
	userID, ok := auth.GetUserIDFromContext(r.Context())
	if !ok {
		jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "user not authenticated", nil)
		return
	}

	gymIDStr := r.PathValue("gym_id")
	gymID, err := uuid.Parse(gymIDStr)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid gym id", err)
		return
	}

	
	if err = h.CheckGymRole(r.Context(), userID, gymID); err != nil {
		jsonfuncs.RespondWithError(w, http.StatusForbidden, "not gym owner", err)
		return
	}

	if err = h.queries.DeleteGym(r.Context(), gymID); err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "couldn't delete gym", err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) JoinGym(w http.ResponseWriter, r *http.Request) {
	userId, ok := auth.GetUserIDFromContext(r.Context())
	if !ok {
		jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "user not authenticated", nil)
		return
	}

	gymIDStr := r.PathValue("gym_id")
	gymID, err := uuid.Parse(gymIDStr)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid gym id", err)
		return
	}

	if err = h.queries.CreateGymUser(r.Context(), database.CreateGymUserParams{
		UserID: userId,
		GymID:  gymID,
		Role:   "member",
	}); err != nil {
		jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "Could not join gym", err)
	}

	w.WriteHeader(http.StatusCreated)
}


func (h *Handler) SearchGyms(w http.ResponseWriter, r *http.Request) {
	query := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("name")))

	allGyms, err := h.queries.ListGyms(r.Context())
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to search gyms", err)
		return
	}

	type gymResult struct {
		ID   uuid.UUID `json:"id"`
		Name string    `json:"name"`
	}

	results := make([]gymResult, 0)
	for _, g := range allGyms {
		if query == "" || strings.Contains(strings.ToLower(g.Name), query) {
			results = append(results, gymResult{ID: g.ID, Name: g.Name})
		}
	}

	jsonfuncs.RespondWithJSON(w, http.StatusOK, results)
}

func (h *Handler) GetMyGyms(w http.ResponseWriter, r *http.Request) {
	userID, ok := auth.GetUserIDFromContext(r.Context())
	if !ok {
		jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "unauthorized", nil)
		return
	}

	gyms, err := h.queries.GetUserGyms(r.Context(), userID)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to get gyms", err)
		return
	}

	type gymResponse struct {
		ID   uuid.UUID `json:"id"`
		Name string    `json:"name"`
		Role string    `json:"role"`
	}

	results := make([]gymResponse, 0, len(gyms))
	for _, g := range gyms {
		role, _ := h.queries.GetGymUserRole(r.Context(), database.GetGymUserRoleParams{
			UserID: userID,
			GymID:  g.ID,
		})
		results = append(results, gymResponse{ID: g.ID, Name: g.Name, Role: role})
	}

	jsonfuncs.RespondWithJSON(w, http.StatusOK, results)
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