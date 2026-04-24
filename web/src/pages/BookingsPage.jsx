import { useState, useEffect } from 'react'
import { api } from '../services/api'

function formatDateTime(timestamp) {
  return new Date(timestamp).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

export default function BookingsPage({ navigate }) {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancellingId, setCancellingId] = useState(null)

  useEffect(() => {
    if (!localStorage.getItem('token')) { navigate('auth'); return }
    loadBookings()
  }, [])

  async function loadBookings() {
    setLoading(true)
    setError('')
    try {
      const data = await api.getMyBookings()
      setBookings(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleCancel(sessionId) {
    setCancellingId(sessionId)
    try {
      await api.cancelBooking(sessionId)
      setBookings((prev) => prev.filter((b) => b.SessionID !== sessionId))
    } catch (err) {
      setError(err.message)
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">My Bookings</h2>
        <p className="text-gray-500 mt-1 text-sm">Your upcoming class reservations</p>
      </div>

      {error && (
        <div className="mb-6 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse bg-gray-100 rounded-xl h-20" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="font-medium">No bookings yet</p>
          <p className="text-sm mt-1">
            Head to{' '}
            <button
              className="text-blue-500 hover:underline"
              onClick={() => navigate('schedule')}
            >
              Schedule
            </button>{' '}
            to book a class.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => (
            <div
              key={booking.SessionID}
              className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 truncate">{booking.Name}</p>
                <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                  <span>{formatDateTime(booking.StartDatetime)}</span>
                </div>
              </div>

              <button
                onClick={() => handleCancel(booking.SessionID)}
                disabled={cancellingId === booking.SessionID}
                className="shrink-0 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-100 disabled:opacity-50 px-4 py-1.5 rounded-lg transition-colors"
              >
                {cancellingId === booking.SessionID ? 'Cancelling…' : 'Cancel'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
