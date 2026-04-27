import { useEffect, useState } from 'react'
import { api } from '../services/api'

export default function GymPickerPage({ navigate }) {
  const [gyms, setGyms] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!localStorage.getItem('token')) { navigate('auth'); return }
    api.getMyGyms()
      .then((data) => {
        const list = data || []
        if (list.length === 0) {
          navigate('dashboard')
        } else if (list.length === 1) {
          selectGym(list[0])
        } else {
          setGyms(list)
        }
      })
      .catch(err => setError(err.message))
  }, [])

  function selectGym(gym) {
    localStorage.setItem('gym_id', gym.id)
    localStorage.setItem('gym_name', gym.name)
    localStorage.setItem('gym_role', gym.role)
    navigate('schedule')
  }

  if (!gyms && !error) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-zinc-600 text-sm animate-pulse">Loading…</div>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto px-5 py-12">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-zinc-100 tracking-tight">Select a gym</h2>
        <p className="text-sm text-zinc-500 mt-1">Choose which gym's schedule to view.</p>
      </div>

      {error && (
        <div className="mb-6 text-sm text-red-400 bg-red-500/[0.08] border border-red-500/20 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {(gyms || []).map(gym => (
          <button
            key={gym.id}
            onClick={() => selectGym(gym)}
            className="w-full bg-zinc-900 hover:bg-zinc-800/80 border border-white/[0.06] hover:border-orange-500/30 rounded-xl px-5 py-4 flex items-center justify-between gap-4 text-left transition-all group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0 group-hover:bg-orange-500/20 transition-colors">
                <svg className="w-4 h-4 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-zinc-100 truncate">{gym.name}</p>
                <p className="text-xs text-zinc-600 capitalize mt-0.5">{gym.role}</p>
              </div>
            </div>
            <svg className="w-4 h-4 text-zinc-600 group-hover:text-orange-500 shrink-0 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  )
}
