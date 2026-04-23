-- name: CreateClassSession :one
INSERT INTO class_sessions (
    id, gym_id, template_id,
    start_datetime, end_datetime,
    capacity
)
VALUES ($1,$2,$3,$4,$5,$6)
RETURNING *;

-- name: GetSessionByID :one
SELECT * FROM class_sessions
WHERE id = $1;

-- name: ListSessionsByGym :many
SELECT * FROM class_sessions
WHERE gym_id = $1
ORDER BY start_datetime;

-- name: ListUpcomingSessionsByGym :many
SELECT * FROM class_sessions
WHERE gym_id = $1
AND start_datetime > NOW()
AND is_cancelled = FALSE
ORDER BY start_datetime;

-- name: CancelSession :exec
UPDATE class_sessions
SET is_cancelled = TRUE
WHERE id = $1;