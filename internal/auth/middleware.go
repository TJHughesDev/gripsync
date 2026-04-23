package auth

import (
	"context"
	"net/http"
	"strings"

	"github.com/google/uuid"
	"github.com/tjhughesdev/gripsync/internal/jsonfuncs"
)


// ---- Context key ----

// Custom type avoids collisions with other context values
type contextKey string

const userIDKey contextKey = "userID"


// ---- Helper to retrieve userID ----

func GetUserIDFromContext(ctx context.Context) (uuid.UUID, bool) {
	userID, ok := ctx.Value(userIDKey).(uuid.UUID)
	return userID, ok
}


// ---- Middleware ----

// Takes jwtSecret as config → returns middleware → wraps handlers
func AuthMiddleware(jwtSecret string) func(http.Handler) http.Handler {

	// middleware
	return func(next http.Handler) http.Handler {

		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {

			// 1. Get Authorization header
			authHeader := r.Header.Get("Authorization")
			if authHeader == "" {
				jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "missing authorization header", nil)
				return
			}

			// 2. Expect "Bearer <token>"
			parts := strings.Split(authHeader, " ")
			if len(parts) != 2 || parts[0] != "Bearer" {
				jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "invalid authorization format", nil)
				return
			}

			tokenString := parts[1]

			// 3. Validate JWT (signature + expiry)
			userID, err := ValidateJWT(tokenString, jwtSecret)
			if err != nil {
				jsonfuncs.RespondWithError(w, http.StatusUnauthorized, "invalid or expired token", err)
				return
			}

			// 4. Attach userID to request context
			ctx := context.WithValue(r.Context(), userIDKey, userID)

			// 5. Continue to the actual handler
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// you need to inject config (jwtSecret)
// Go uses closures to “remember” that config

