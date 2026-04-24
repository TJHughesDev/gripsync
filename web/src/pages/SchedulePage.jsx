import { useState, useEffect } from 'react'
import { api } from '../services/api'

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

function formatDayHeading(timestamp) {
  return new Date(timestamp).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

function getDurationMins(start, end) {
  return Math.round((new Date(end) - new Date(start)) / 60000)
}

function groupByDay(sessions) {
  const map = {}
  for (const session of sessions) {
    const key = formatDayHeading(session.start_time)
    if (!map[key]) map[key] = []
    map[key].push(session)
  }
  const sorted = Object.entries(map).sort(
    ([, a], [, b]) => new Date(a[0].start_time) - new Date(b[0].start_time)
  )
  return sorted
}

export default function SchedulePage({ navigate }) {
  const gymId = localStorage.getItem('gym_id')
  const gymName = localStorage.getItem('gym_name')

  const [sessions, setSessions] = useState([])
  const [bookedIds, setBookedIds] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bookingId, setBookingId] = useState(null)

  useEffect(() => {
    if (!localStorage.getItem('token')) { navigate('auth'); return }
    if (!gymId) { navigate('dashboard'); return }
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    setError('')
    try {
      const [schedule, bookings] = await Promise.all([
        api.getSchedule(gymId),
        api.getMyBookings(),
      ])
      setSessions(schedule || [])
      setBookedIds(new Set((bookings || []).map((b) => b.SessionID)))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleBook(sessionId) {
    setBookingId(sessionId)
    try {
      await api.bookSession(sessionId)
      setBookedIds((prev) => new Set([...prev, sessionId]))
    } catch (err) {
      setError(err.message)
    } finally {
      setBookingId(null)
    }
  }

  const days = groupByDay(sessions)

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Schedule</h2>
        {gymName && <p className="text-gray-500 mt-1 text-sm">{gymName} · This week</p>}
      </div>

      {error && (
        <div className="mb-6 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-40 mb-3" />
              <div className="bg-gray-100 rounded-xl h-20" />
            </div>
          ))}
        </div>
      ) : days.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="font-medium">No classes this week</p>
          <p className="text-sm mt-1">Add class templates to see them here.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {days.map(([day, daySessions]) => (
            <div key={day}>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                {day}
              </h3>
              <div className="space-y-3">
                {daySessions.map((session) => {
                  const alreadyBooked = bookedIds.has(session.id)
                  const isBooking = bookingId === session.id
                  const duration = getDurationMins(session.start_time, session.end_time)

                  return (
                    <div
                      key={session.id}
                      className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 truncate">{session.name}</p>
                        <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                          <span>{formatTime(session.start_time)}</span>
                          <span className="text-gray-300">·</span>
                          <span>{duration} min</span>
                          <span className="text-gray-300">·</span>
                          <span>{session.capacity} spots</span>
                        </div>
                      </div>

                      {alreadyBooked ? (
                        <span className="shrink-0 inline-flex items-center gap-1.5 text-green-700 bg-green-50 border border-green-100 text-xs font-medium px-3 py-1.5 rounded-lg">
                          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          Booked
                        </span>
                      ) : (
                        <button
                          onClick={() => handleBook(session.id)}
                          disabled={isBooking}
                          className="shrink-0 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-1.5 rounded-lg transition-colors"
                        >
                          {isBooking ? 'Booking…' : 'Book'}
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
