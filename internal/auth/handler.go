package auth

import (
	"encoding/json"
	// "fmt"
	"net/http"
	"time"

	"github.com/google/uuid"
	"github.com/tjhughesdev/gripsync/internal/database"
	"github.com/tjhughesdev/gripsync/internal/jsonfuncs"
)

type Handler struct {
	queries *database.Queries
	jwtSecret string
}

func NewHandler(q *database.Queries, secret string) *Handler{
	return &Handler{
		queries: q,
		jwtSecret: secret,
	}
}

func (h *Handler) Register(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "application/json")

	// Request body
	type parameters struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}

	// Response shape (don’t return password hash)
	type userResponse struct {
		ID    uuid.UUID `json:"id"`
		Email string    `json:"email"`
	}

	var params parameters

	// 1. Decode JSON
	err := json.NewDecoder(r.Body).Decode(&params)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid JSON payload", err)
		return
	}

	// (Optional but sensible)
	if params.Email == "" || params.Password == "" {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "email and password required", nil)
		return
	}

	// 2. Hash password
	hashedPassword, err := hashPassword(params.Password)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "error hashing password", err)
		return
	}

	// 3. Create user (DB enforces unique email)
	user, err := h.queries.CreateUser(r.Context(), database.CreateUserParams{
		ID:           uuid.New(),
		Email:        params.Email,
		PasswordHash: hashedPassword,
	})
	if err != nil {
		// Most likely a unique constraint violation
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "email already in use", err)
		return
	}

	// 4. Respond
	jsonfuncs.RespondWithJSON(w, http.StatusCreated, userResponse{
		ID:    user.ID,
		Email: user.Email,
	})
}


func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	type parameters struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}

	type response struct {
		Token string `json:"token"`
	}

	var params parameters

	err := json.NewDecoder(r.Body).Decode(&params)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusBadRequest, "invalid request body", err)
		return
	}

	// 1. Get user from DB
	user, err := h.queries.GetUserByEmail(r.Context(), params.Email)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "invalid credentials", err)
		return
	}

	// 2. Check password
	_, err = CheckPasswordHash(params.Password, user.PasswordHash)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "invalid credentials", err)
		return
	}

	// 3. Create JWT
	expiresIn := 24 * time.Hour
	token, err := MakeJWT(user.ID, h.jwtSecret, expiresIn)
	if err != nil {
		jsonfuncs.RespondWithError(w, http.StatusInternalServerError, "could not create token", err)
		return
	}

	// 4. Return token
	jsonfuncs.RespondWithJSON(w, http.StatusOK, response{
		Token: token,
	})
}




// you need to inject config (jwtSecret)
// Go uses closures to “remember” that config
// it keeps your code clean, testable, and scalable