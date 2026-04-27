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

const ACCENTS = ['#f97316', '#8b5cf6', '#22c55e', '#3b82f6', '#ec4899', '#14b8a6', '#eab308']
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
      className="rounded-lg overflow-hidden border border-white/[0.06]"
      style={{ borderLeftColor: color, borderLeftWidth: '3px' }}
    >
      <div className="p-2.5 bg-zinc-800/70">
        <p className="text-[10px] text-zinc-500 leading-tight font-medium tabular-nums">
          {formatTime(session.start_time)} · {duration}m
        </p>
        <p className="text-xs font-bold leading-tight mt-1 truncate" style={{ color }}>
          {session.name}
        </p>

        <div className="flex items-center justify-between mt-2 gap-1">
          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
            isFull
              ? 'bg-red-500/10 text-red-400'
              : 'bg-white/[0.06] text-zinc-500'
          }`}>
            {session.booked_count}/{session.capacity}
          </span>
        </div>

        <div className="mt-1.5">
          {booked ? (
            <div className="flex items-center gap-1 text-[10px] font-bold text-green-400">
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              Booked
            </div>
          ) : isFull ? (
            <p className="text-[10px] text-zinc-600 font-semibold">Full</p>
          ) : (
            <button
              onClick={() => onBook(session.id)}
              disabled={isBooking}
              className="w-full text-[10px] font-bold py-1 rounded-md bg-white/[0.04] hover:bg-orange-500/20 hover:text-orange-400 text-zinc-500 border border-white/[0.06] hover:border-orange-500/30 transition-all disabled:opacity-40"
            >
              {isBooking ? '…' : 'BOOK'}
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
    <div className="px-5 py-8 max-w-screen-xl mx-auto">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-zinc-100 tracking-tight">Schedule</h2>
          {gymName && <p className="text-sm text-zinc-500 mt-0.5">{gymName}</p>}
        </div>

        {/* Week navigator */}
        <div className="flex items-center gap-2 bg-zinc-900 border border-white/[0.06] rounded-xl p-1">
          <button
            onClick={() => setWeekOffset(o => Math.max(0, o - 1))}
            disabled={weekOffset === 0}
            className="p-1.5 rounded-lg hover:bg-white/[0.06] disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-4 h-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <span className="text-sm font-medium text-zinc-300 min-w-[160px] text-center px-1">
            {formatWeekLabel(weekDays)}
          </span>

          <button
            onClick={() => setWeekOffset(o => Math.min(7, o + 1))}
            disabled={weekOffset === 7}
            className="p-1.5 rounded-lg hover:bg-white/[0.06] disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-4 h-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-5 text-sm text-red-400 bg-red-500/[0.08] border border-red-500/20 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {/* Timetable grid */}
      <div className="overflow-x-auto rounded-2xl border border-white/[0.06] bg-zinc-900 shadow-2xl shadow-black/30">
        <div className="min-w-[640px]">

          {/* Day headers */}
          <div className="grid grid-cols-7 border-b border-white/[0.06]">
            {weekDays.map((day, i) => {
              const today = isToday(day)
              return (
                <div
                  key={i}
                  className={`py-3 text-center border-r border-white/[0.04] last:border-r-0 ${
                    today ? 'bg-orange-500/[0.06]' : ''
                  }`}
                >
                  <p className={`text-[10px] font-bold uppercase tracking-widest ${
                    today ? 'text-orange-400' : 'text-zinc-600'
                  }`}>
                    {DAY_NAMES[i]}
                  </p>
                  <div className={`w-8 h-8 mx-auto mt-1.5 rounded-full flex items-center justify-center text-sm font-bold ${
                    today ? 'bg-orange-500 text-white' : 'text-zinc-400'
                  }`}>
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
                <div key={i} className="p-2 border-r border-white/[0.04] last:border-r-0 min-h-[300px]">
                  <div className="space-y-2">
                    <div className="animate-pulse bg-zinc-800 rounded-lg h-20" />
                    <div className="animate-pulse bg-zinc-800 rounded-lg h-16" />
                  </div>
                </div>
              ))}
            </div>
          ) : !hasAnySessions ? (
            <div className="py-24 text-center">
              <p className="font-semibold text-zinc-500">No classes this week</p>
              <p className="text-sm text-zinc-600 mt-1">Add class templates to generate sessions.</p>
            </div>
          ) : (
            <div className="grid grid-cols-7">
              {dayMap.map((daySessions, i) => (
                <div
                  key={i}
                  className={`p-2 space-y-2 border-r border-white/[0.04] last:border-r-0 min-h-[300px] ${
                    isToday(weekDays[i]) ? 'bg-orange-500/[0.03]' : ''
                  }`}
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
