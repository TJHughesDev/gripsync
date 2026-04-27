package database

import (
	"context"
	"time"

	"github.com/google/uuid"
)

type GymBookingRow struct {
	BookingID     uuid.UUID
	SessionID     uuid.UUID
	UserEmail     string
	ClassName     string
	StartDatetime time.Time
	EndDatetime   time.Time
}

const getGymBookings = `
SELECT
    b.id,
    b.session_id,
    u.email,
    ct.name,
    cs.start_datetime,
    cs.end_datetime
FROM bookings b
JOIN class_sessions cs ON b.session_id = cs.id
JOIN class_templates ct ON cs.template_id = ct.id
JOIN users u ON b.user_id = u.id
WHERE cs.gym_id = $1
  AND b.status = 'booked'
ORDER BY cs.start_datetime ASC, u.email ASC
`

func (q *Queries) GetGymBookings(ctx context.Context, gymID uuid.UUID) ([]GymBookingRow, error) {
	rows, err := q.db.QueryContext(ctx, getGymBookings, gymID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var items []GymBookingRow
	for rows.Next() {
		var i GymBookingRow
		if err := rows.Scan(
			&i.BookingID,
			&i.SessionID,
			&i.UserEmail,
			&i.ClassName,
			&i.StartDatetime,
			&i.EndDatetime,
		); err != nil {
			return nil, err
		}
		items = append(items, i)
	}
	return items, rows.Err()
}
