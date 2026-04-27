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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-pulse text-gray-400 text-sm">Loading…</div>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Select a gym</h2>
        <p className="text-sm text-gray-500 mt-1">Choose which gym's schedule to view.</p>
      </div>

      {error && (
        <div className="mb-6 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {(gyms || []).map(gym => (
          <button
            key={gym.id}
            onClick={() => selectGym(gym)}
            className="w-full bg-white hover:bg-gray-50 border border-gray-200 rounded-xl px-5 py-4 flex items-center justify-between gap-4 text-left transition-colors group"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
                <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 truncate">{gym.name}</p>
                <p className="text-xs text-gray-400 capitalize">{gym.role}</p>
              </div>
            </div>
            <svg className="w-4 h-4 text-gray-400 group-hover:text-blue-600 shrink-0 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  )
}
