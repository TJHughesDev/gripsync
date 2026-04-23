package bookings

import (
	"github.com/google/uuid"
	"net/http"

	// "github.com/tjhughesdev/gripsync/internal/auth"
	"github.com/tjhughesdev/gripsync/internal/auth"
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

func (h *Handler) BookSession(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	// ---------------------------
	// 1. Get user from context
	// ---------------------------
	userID, ok := auth.GetUserIDFromContext(ctx)
	if !ok {
		jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "user not authenticated", nil)
		return
	}

	// ---------------------------
	// 2. Get session_id from URL
	// ---------------------------
	sessionIDStr := r.PathValue("session_id")
	sessionID, err := uuid.Parse(sessionIDStr)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid session id", err)
		return
	}

	// ---------------------------
	// 3. Get session (we need gym_id + capacity)
	// ---------------------------
	session, err := h.queries.GetSessionByID(ctx, sessionID)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusNotFound, "session not found", err)
		return
	}

	// ---------------------------
	// 4. Check user is part of gym
	// ---------------------------
	_, err = h.queries.GetGymUser(ctx, database.GetGymUserParams{
		UserID: userID,
		GymID:  session.GymID,
	})
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusForbidden, "not a member of this gym", err)
		return
	}

	// ---------------------------
	// 5. Prevent duplicate booking
	// ---------------------------
	_, err = h.queries.GetBooking(ctx, database.GetBookingParams{
		UserID:    userID,
		SessionID: sessionID,
	})
	if err == nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "already booked", nil)
		return
	}

	// ---------------------------
	// 6. Check capacity
	// ---------------------------
	count, err := h.queries.CountBookingsForSession(ctx, sessionID)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to check capacity", err)
		return
	}

	if count >= int64(session.Capacity) {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "class is full", nil)
		return
	}

	// ---------------------------
	// 7. Create booking
	// ---------------------------
	booking, err := h.queries.CreateBooking(ctx, database.CreateBookingParams{
		ID:        uuid.New(),
		UserID:    userID,
		SessionID: sessionID,
	})
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to create booking", err)
		return
	}

	// ---------------------------
	// 8. Return success
	// ---------------------------
	jsonfuncs.RespondWithJSON(w, http.StatusCreated, booking)
}

func (h *Handler) CancelBooking(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	// 1. Auth
	userID, ok := auth.GetUserIDFromContext(ctx)
	if !ok {
		jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "user not authenticated", nil)
		return
	}

	// 2. Parse session_id
	sessionIDStr := r.PathValue("session_id")
	sessionID, err := uuid.Parse(sessionIDStr)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid session id", err)
		return
	}

	// 3. Ensure booking exists
	_, err = h.queries.GetBooking(ctx, database.GetBookingParams{
		UserID:    userID,
		SessionID: sessionID,
	})
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusNotFound, "booking not found", err)
		return
	}

	// 4. Cancel booking
	err = h.queries.CancelBooking(ctx, database.CancelBookingParams{
		UserID:    userID,
		SessionID: sessionID,
	})
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to cancel booking", err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) GetUserBookings(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()

	// 1. Auth
	userID, ok := auth.GetUserIDFromContext(ctx)
	if !ok {
		jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "user not authenticated", nil)
		return
	}

	// 2. Fetch bookings
	bookings, err := h.queries.GetBookingsByUser(ctx, userID)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "failed to get bookings", err)
		return
	}

	// 3. Return
	jsonfuncs.RespondWithJSON(w, http.StatusOK, bookings)
}