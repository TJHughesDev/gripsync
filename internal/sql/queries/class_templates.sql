-- name: CreateClassTemplate :one
INSERT INTO class_templates (
    id, gym_id, name, description,
    day_of_week, start_time, duration_minutes,
    capacity, instructor_user_id
)
VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
RETURNING *;

-- name: GetClassTemplateByID :one
SELECT * FROM class_templates
WHERE id = $1;

-- name: ListClassTemplatesByGym :many
SELECT * FROM class_templates
WHERE gym_id = $1
ORDER BY day_of_week, start_time;

-- name: DeleteClassTemplate :exec
DELETE FROM class_templates
WHERE id = $1;