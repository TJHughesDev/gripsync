-- name: CreateGym :one
INSERT INTO gyms (id, name)
VALUES ($1, $2)
RETURNING *;

-- name: GetGymByID :one
SELECT * FROM gyms
WHERE id = $1;

-- name: GetGymByName :one
SELECT * FROM gyms
WHERE name = $1;

-- name: ListGyms :many
SELECT * FROM gyms
ORDER BY created_at DESC;

-- name: CreateGymUser :exec
INSERT INTO gym_users (user_id, gym_id, role)
VALUES ($1, $2, $3);

-- name: GetGymUsers :many
SELECT * FROM gym_users
WHERE gym_id = $1;

-- name: GetGymUser :one
SELECT * FROM gym_users
WHERE gym_id = $1 and user_id = $2;

-- name: GetUserGyms :many
SELECT g.*
FROM gyms g
JOIN gym_users gu ON g.id = gu.gym_id
WHERE gu.user_id = $1;

-- name: GetGymUserRole :one
SELECT role FROM gym_users
WHERE user_id = $1 AND gym_id = $2;

-- name: DeleteGym :exec
DELETE FROM gyms WHERE id = $1;

-- name: ResetGyms :exec
DELETE FROM gyms;
