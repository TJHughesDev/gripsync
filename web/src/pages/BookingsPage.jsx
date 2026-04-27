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

// ─── Member view ─────────────────────────────────────────────────────────────

function MemberBookings({ navigate }) {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [cancellingId, setCancellingId] = useState(null)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    setError('')
    try {
      setBookings((await api.getMyBookings()) || [])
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

  if (loading) return <SkeletonList />

  if (bookings.length === 0) {
    return (
      <EmptyState
        message="No bookings yet"
        sub={
          <>
            Head to{' '}
            <button className="text-blue-500 hover:underline" onClick={() => navigate('schedule')}>
              Schedule
            </button>{' '}
            to book a class.
          </>
        }
      />
    )
  }

  return (
    <>
      {error && <ErrorBanner msg={error} />}
      <div className="space-y-3">
        {bookings.map((b) => (
          <div
            key={b.SessionID}
            className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="font-semibold text-gray-900 truncate">{b.Name}</p>
              <p className="text-sm text-gray-500 mt-0.5">{formatDateTime(b.StartDatetime)}</p>
            </div>
            <button
              onClick={() => handleCancel(b.SessionID)}
              disabled={cancellingId === b.SessionID}
              className="shrink-0 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-100 disabled:opacity-50 px-4 py-1.5 rounded-lg transition-colors"
            >
              {cancellingId === b.SessionID ? 'Cancelling…' : 'Cancel'}
            </button>
          </div>
        ))}
      </div>
    </>
  )
}

// ─── Owner view ──────────────────────────────────────────────────────────────

function GymBookings() {
  const gymId = localStorage.getItem('gym_id')
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    setError('')
    try {
      setBookings((await api.getGymBookings(gymId)) || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <SkeletonList />

  if (bookings.length === 0) {
    return <EmptyState message="No bookings yet" sub="Members haven't booked any classes." />
  }

  return (
    <>
      {error && <ErrorBanner msg={error} />}
      <div className="space-y-3">
        {bookings.map((b) => (
          <div
            key={b.booking_id}
            className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="font-semibold text-gray-900 truncate">{b.name}</p>
              <div className="flex items-center gap-3 mt-0.5 text-sm text-gray-500">
                <span>{formatDateTime(b.start_datetime)}</span>
                <span className="text-gray-300">·</span>
                <span className="truncate">{b.user_email}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

// ─── Shared helpers ───────────────────────────────────────────────────────────

function SkeletonList() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <div key={i} className="animate-pulse bg-gray-100 rounded-xl h-20" />
      ))}
    </div>
  )
}

function EmptyState({ message, sub }) {
  return (
    <div className="text-center py-20 text-gray-400">
      <p className="font-medium">{message}</p>
      {sub && <p className="text-sm mt-1">{sub}</p>}
    </div>
  )
}

function ErrorBanner({ msg }) {
  return (
    <div className="mb-6 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
      {msg}
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function BookingsPage({ navigate }) {
  const gymRole = localStorage.getItem('gym_role')
  const gymName = localStorage.getItem('gym_name')
  const isOwner = gymRole === 'owner'

  useEffect(() => {
    if (!localStorage.getItem('token')) navigate('auth')
  }, [])

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">
          {isOwner ? 'Class Bookings' : 'My Bookings'}
        </h2>
        <p className="text-gray-500 mt-1 text-sm">
          {isOwner
            ? `All member bookings for ${gymName}`
            : 'Your upcoming class reservations'}
        </p>
      </div>

      {isOwner ? (
        <GymBookings />
      ) : (
        <MemberBookings navigate={navigate} />
      )}
    </div>
  )
}
