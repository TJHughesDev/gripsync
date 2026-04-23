package users

import (
	"github.com/tjhughesdev/gripsync/internal/database"
)

type Handler struct {
	queries *database.Queries
}

func NewHandler(q *database.Queries) *Handler{
	return &Handler{
		queries: q,
	}
}