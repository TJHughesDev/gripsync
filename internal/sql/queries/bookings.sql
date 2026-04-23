-- name: CreateBooking :one
INSERT INTO bookings (
    id, user_id, session_id, status
)
VALUES ($1,$2,$3,'booked')
RETURNING *;

-- name: CancelBooking :exec
UPDATE bookings
SET status = 'cancelled'
WHERE user_id = $1 AND session_id = $2;

-- name: GetBooking :one
SELECT * FROM bookings
WHERE user_id = $1 AND session_id = $2;

-- name: GetBookingsByUser :many
SELECT 
    b.session_id,
    cs.start_datetime,
    cs.end_datetime,
    cs.gym_id,
    ct.name
FROM bookings b
JOIN class_sessions cs ON b.session_id = cs.id
JOIN class_templates ct ON cs.template_id = ct.id
WHERE b.user_id = $1
  AND b.status = 'booked'
ORDER BY cs.start_datetime ASC;

-- name: CountBookingsForSession :one
SELECT COUNT(*) FROM bookings
WHERE session_id = $1 AND status = 'booked';