package admin

import (
	"net/http"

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

func (h *Handler) Reset(w http.ResponseWriter, r *http.Request) {

	ctx := r.Context()

	// 1. Delete gyms first (cascades most related data)
	if err := h.queries.ResetGyms(ctx); err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to reset gyms", err)
		return
	}

	// 2. Then delete users
	if err := h.queries.ResetUsers(ctx); err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to reset users", err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}