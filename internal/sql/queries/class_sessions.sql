-- name: CreateClassSession :one
INSERT INTO class_sessions (
    id, gym_id, template_id, start_datetime, end_datetime, capacity
)
VALUES ($1, $2, $3, $4, $5, $6)
ON CONFLICT (gym_id, start_datetime) DO NOTHING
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

-- name: GetSessionsByGymAndRange :many
SELECT 
    cs.id,
    cs.template_id,
    cs.start_datetime,
    cs.end_datetime,
    cs.capacity,
    ct.name
FROM class_sessions cs
JOIN class_templates ct ON cs.template_id = ct.id
WHERE cs.gym_id = sqlc.arg(gym_id)
  AND cs.start_datetime >= sqlc.arg(start_time)
  AND cs.start_datetime < sqlc.arg(end_time)
ORDER BY cs.start_datetime ASC;

-- name: CancelSession :exec
UPDATE class_sessions
SET is_cancelled = TRUE
WHERE id = $1;

-- name: DeleteExpiredSessions :exec
DELETE FROM class_sessions
WHERE start_datetime < NOW();

