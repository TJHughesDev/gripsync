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

-- name: ListBookingsByUser :many
SELECT b.*, cs.start_datetime, cs.gym_id
FROM bookings b
JOIN class_sessions cs ON b.session_id = cs.id
WHERE b.user_id = $1
ORDER BY cs.start_datetime;

-- name: CountBookingsForSession :one
SELECT COUNT(*) FROM bookings
WHERE session_id = $1 AND status = 'booked';