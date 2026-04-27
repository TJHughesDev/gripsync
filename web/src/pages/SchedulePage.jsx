import { useState, useEffect, useCallback } from 'react'
import { api } from '../services/api'

// ─── Date helpers ─────────────────────────────────────────────────────────────

function getWeekDays(offset = 0) {
  const now = new Date()
  const dow = now.getUTCDay()
  const daysToMon = dow === 0 ? -6 : 1 - dow
  const monday = new Date(Date.UTC(
    now.getUTCFullYear(), now.getUTCMonth(),
    now.getUTCDate() + daysToMon + offset * 7,
  ))
  return Array.from({ length: 7 }, (_, i) => new Date(monday.getTime() + i * 86400000))
}

function toUtcDateStr(d) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

function isToday(d) {
  const n = new Date()
  return d.getUTCFullYear() === n.getUTCFullYear() &&
    d.getUTCMonth() === n.getUTCMonth() &&
    d.getUTCDate() === n.getUTCDate()
}

function formatWeekLabel(days) {
  const fmt = (d, year) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC', ...(year ? { year: 'numeric' } : {}) })
  return `${fmt(days[0])} – ${fmt(days[6], true)}`
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' })
}

function getDurationMins(start, end) {
  return Math.round((new Date(end) - new Date(start)) / 60000)
}

function groupByDay(sessions, weekDays) {
  const index = {}
  weekDays.forEach((d, i) => { index[toUtcDateStr(d)] = i })
  const map = Array.from({ length: 7 }, () => [])
  for (const s of sessions) {
    const d = new Date(s.start_time)
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
    if (index[key] !== undefined) map[index[key]].push(s)
  }
  map.forEach(day => day.sort((a, b) => new Date(a.start_time) - new Date(b.start_time)))
  return map
}

// ─── Accent colours (stable by class name) ───────────────────────────────────

const ACCENTS = ['#3b82f6', '#8b5cf6', '#10b981', '#f97316', '#ef4444', '#14b8a6', '#ec4899']
function accentFor(name) {
  return ACCENTS[name.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % ACCENTS.length]
}

// ─── Class card ──────────────────────────────────────────────────────────────

function ClassCard({ session, booked, booking, onBook }) {
  const available = session.capacity - session.booked_count
  const isFull = available <= 0
  const isBooking = booking === session.id
  const color = accentFor(session.name)
  const duration = getDurationMins(session.start_time, session.end_time)

  return (
    <div
      className="bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden"
      style={{ borderLeft: `3px solid ${color}` }}
    >
      <div className="p-2.5">
        <p className="text-[11px] text-gray-400 leading-tight">
          {formatTime(session.start_time)} – {formatTime(session.end_time)}
        </p>

        <p className="text-sm font-semibold leading-tight mt-0.5 truncate" style={{ color }}>
          {session.name}
        </p>

        <p className="text-[11px] text-gray-400 mt-0.5">{duration} min</p>

        <span className={`mt-1.5 inline-block text-[11px] font-medium px-1.5 py-0.5 rounded-full
          ${isFull ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
          Bookings: {session.booked_count}/{session.capacity}
        </span>

        <div className="mt-2">
          {booked ? (
            <div className="flex items-center gap-1 text-[11px] font-semibold text-green-600">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Booked
            </div>
          ) : isFull ? (
            <p className="text-[11px] text-gray-400 font-medium">Full</p>
          ) : (
            <button
              onClick={() => onBook(session.id)}
              disabled={isBooking}
              className="w-full flex items-center justify-center gap-1 border border-gray-200 hover:border-blue-400 hover:text-blue-600 text-gray-500 text-[11px] font-semibold py-1 rounded transition-colors disabled:opacity-50"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              {isBooking ? '...' : 'BOOK'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const DAY_NAMES = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']

export default function SchedulePage({ navigate }) {
  const gymId = localStorage.getItem('gym_id')
  const gymName = localStorage.getItem('gym_name')

  const [weekOffset, setWeekOffset] = useState(0)
  const [sessions, setSessions] = useState([])
  const [bookedIds, setBookedIds] = useState(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bookingId, setBookingId] = useState(null)

  const weekDays = getWeekDays(weekOffset)

  useEffect(() => {
    if (!localStorage.getItem('token')) { navigate('auth'); return }
    if (!gymId) { navigate('dashboard'); return }
  }, [])

  useEffect(() => {
    if (!gymId) return
    loadData()
  }, [weekOffset])

  async function loadData() {
    setLoading(true)
    setError('')
    try {
      const startStr = toUtcDateStr(weekDays[0])
      const [schedule, bookings] = await Promise.all([
        api.getSchedule(gymId, startStr),
        api.getMyBookings(),
      ])
      setSessions(schedule || [])
      setBookedIds(new Set((bookings || []).map(b => b.SessionID)))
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
      setBookedIds(prev => new Set([...prev, sessionId]))
      // Update booked_count locally
      setSessions(prev => prev.map(s =>
        s.id === sessionId ? { ...s, booked_count: s.booked_count + 1 } : s
      ))
    } catch (err) {
      setError(err.message)
    } finally {
      setBookingId(null)
    }
  }

  const dayMap = groupByDay(sessions, weekDays)
  const hasAnySessions = dayMap.some(d => d.length > 0)

  return (
    <div className="px-4 py-6 max-w-screen-xl mx-auto">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Schedule</h2>
          {gymName && <p className="text-sm text-gray-500">{gymName}</p>}
        </div>

        {/* Week navigator */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setWeekOffset(o => Math.max(0, o - 1))}
            disabled={weekOffset === 0}
            className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <span className="text-sm font-medium text-gray-700 min-w-[160px] text-center">
            {formatWeekLabel(weekDays)}
          </span>

          <button
            onClick={() => setWeekOffset(o => Math.min(7, o + 1))}
            disabled={weekOffset === 7}
            className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {/* Timetable grid */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="min-w-[640px]">

          {/* Day headers */}
          <div className="grid grid-cols-7 border-b border-gray-200">
            {weekDays.map((day, i) => {
              const today = isToday(day)
              return (
                <div
                  key={i}
                  className={`py-3 text-center border-r border-gray-200 last:border-r-0 ${today ? 'bg-blue-50' : ''}`}
                >
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">
                    {DAY_NAMES[i]}
                  </p>
                  <div className={`w-8 h-8 mx-auto mt-1 rounded-full flex items-center justify-center text-base font-bold
                    ${today ? 'bg-blue-600 text-white' : 'text-gray-700'}`}>
                    {day.getUTCDate()}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Sessions */}
          {loading ? (
            <div className="grid grid-cols-7">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="p-2 border-r border-gray-200 last:border-r-0 min-h-[300px]">
                  <div className="animate-pulse space-y-2">
                    <div className="bg-gray-100 rounded-lg h-24" />
                    <div className="bg-gray-100 rounded-lg h-20" />
                  </div>
                </div>
              ))}
            </div>
          ) : !hasAnySessions ? (
            <div className="py-20 text-center text-gray-400">
              <p className="font-medium">No classes this week</p>
              <p className="text-sm mt-1">Add class templates to generate sessions.</p>
            </div>
          ) : (
            <div className="grid grid-cols-7">
              {dayMap.map((daySessions, i) => (
                <div
                  key={i}
                  className={`p-2 space-y-2 border-r border-gray-200 last:border-r-0 min-h-[300px] ${isToday(weekDays[i]) ? 'bg-blue-50/30' : 'bg-gray-50/50'}`}
                >
                  {daySessions.map(session => (
                    <ClassCard
                      key={session.id}
                      session={session}
                      booked={bookedIds.has(session.id)}
                      booking={bookingId}
                      onBook={handleBook}
                    />
                  ))}
                </div>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
