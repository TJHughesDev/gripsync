import { useState, useEffect } from 'react'
import { api } from '../services/api'

function GymCard({ gym, onSelectSchedule, onSelectBookings, onSelectClasses }) {
  const isOwner = gym.role === 'owner'

  return (
    <div className="card p-6 hover:border-white/[0.1] transition-colors">
      <div className="flex items-start justify-between gap-3 mb-6">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            isOwner ? 'bg-orange-500/10 border border-orange-500/20' : 'bg-white/[0.05] border border-white/[0.08]'
          }`}>
            <svg className={`w-5 h-5 ${isOwner ? 'text-orange-500' : 'text-zinc-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-zinc-100 truncate">{gym.name}</h3>
          </div>
        </div>
        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
          isOwner
            ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20'
            : 'bg-white/[0.05] text-zinc-500 border border-white/[0.06]'
        }`}>
          {isOwner ? 'Owner' : 'Member'}
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onSelectSchedule(gym)}
          className="btn-primary px-4 py-2 text-sm"
        >
          View Schedule
        </button>
        <button
          onClick={() => onSelectBookings(gym)}
          className="btn-secondary px-4 py-2 text-sm"
        >
          My Bookings
        </button>
        {isOwner && (
          <button
            onClick={() => onSelectClasses(gym)}
            className="btn-secondary px-4 py-2 text-sm"
          >
            Manage Classes
          </button>
        )}
      </div>
    </div>
  )
}

function EmptyDashboard({ navigate }) {
  return (
    <div>
      <p className="text-zinc-500 text-sm mb-6">You're not part of any gym yet. Get started below.</p>
      <div className="grid sm:grid-cols-2 gap-4">
        <button
          onClick={() => navigate('create-gym')}
          className="bg-zinc-900 hover:bg-zinc-800/80 border border-white/[0.06] hover:border-orange-500/30 rounded-2xl p-7 text-left transition-all group"
        >
          <div className="w-11 h-11 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center mb-4 group-hover:bg-orange-500/20 transition-colors">
            <svg className="w-5 h-5 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          </div>
          <h3 className="font-semibold text-zinc-100 mb-1">Create a gym</h3>
          <p className="text-sm text-zinc-500">Set up your gym and start managing class schedules.</p>
        </button>

        <button
          onClick={() => navigate('join-gym')}
          className="bg-zinc-900 hover:bg-zinc-800/80 border border-white/[0.06] hover:border-zinc-600 rounded-2xl p-7 text-left transition-all group"
        >
          <div className="w-11 h-11 rounded-xl bg-white/[0.05] border border-white/[0.08] flex items-center justify-center mb-4 group-hover:bg-white/[0.08] transition-colors">
            <svg className="w-5 h-5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <h3 className="font-semibold text-zinc-100 mb-1">Join a gym</h3>
          <p className="text-sm text-zinc-500">Search for a gym and join as a member.</p>
        </button>
      </div>
    </div>
  )
}

export default function DashboardPage({ navigate }) {
  const email = localStorage.getItem('email')
  const [gyms, setGyms] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!localStorage.getItem('token')) { navigate('auth'); return }
    loadGyms()
  }, [])

  async function loadGyms() {
    setLoading(true)
    setError('')
    try {
      const data = await api.getMyGyms()
      setGyms(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function selectGym(gym, destination) {
    localStorage.setItem('gym_id', gym.id)
    localStorage.setItem('gym_name', gym.name)
    localStorage.setItem('gym_role', gym.role)
    navigate(destination)
  }

  return (
    <div className="max-w-4xl mx-auto px-5 py-12">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-zinc-100 tracking-tight">Dashboard</h2>
        {email && <p className="text-zinc-500 mt-1 text-sm">{email}</p>}
      </div>

      {error && (
        <div className="mb-6 text-sm text-red-400 bg-red-500/[0.08] border border-red-500/20 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="animate-pulse bg-zinc-900 rounded-2xl h-36 border border-white/[0.06]" />
          ))}
        </div>
      ) : gyms.length > 0 ? (
        <div>
          <div className="space-y-4">
            {gyms.map((gym) => (
              <GymCard
                key={gym.id}
                gym={gym}
                onSelectSchedule={(g) => selectGym(g, 'schedule')}
                onSelectBookings={(g) => selectGym(g, 'bookings')}
                onSelectClasses={(g) => selectGym(g, 'templates')}
              />
            ))}
          </div>
          <div className="mt-6 flex gap-3">
            <button
              onClick={() => navigate('create-gym')}
              className="btn-ghost text-sm"
            >
              + Create another gym
            </button>
            <button
              onClick={() => navigate('join-gym')}
              className="btn-ghost text-sm"
            >
              + Join a gym
            </button>
          </div>
        </div>
      ) : (
        <EmptyDashboard navigate={navigate} />
      )}
    </div>
  )
}
