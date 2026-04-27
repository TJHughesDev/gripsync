import { useState, useEffect } from 'react'
import { api } from '../services/api'

function GymCard({ gym, onSelectSchedule, onSelectBookings, onSelectClasses }) {
  const isOwner = gym.role === 'owner'

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shrink-0">
          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">{gym.name}</h3>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
            isOwner
              ? 'bg-blue-50 text-blue-700'
              : 'bg-gray-100 text-gray-500'
          }`}>
            {isOwner ? 'Owner' : 'Member'}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onSelectSchedule(gym)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors"
        >
          View Schedule
        </button>
        <button
          onClick={() => onSelectBookings(gym)}
          className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-4 py-2 rounded-lg text-sm transition-colors"
        >
          My Bookings
        </button>
        {isOwner && (
          <button
            onClick={() => onSelectClasses(gym)}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-4 py-2 rounded-lg text-sm transition-colors"
          >
            Manage Classes
          </button>
        )}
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
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
        {email && <p className="text-gray-500 mt-1 text-sm">{email}</p>}
      </div>

      {error && (
        <div className="mb-6 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="animate-pulse bg-gray-100 rounded-2xl h-36" />
          ))}
        </div>
      ) : gyms.length > 0 ? (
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
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          <button
            onClick={() => navigate('create-gym')}
            className="bg-white hover:bg-gray-50 border border-gray-200 rounded-2xl p-8 text-left transition-colors group"
          >
            <div className="w-12 h-12 rounded-xl bg-blue-600 flex items-center justify-center mb-4 group-hover:bg-blue-700 transition-colors">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">Create a gym</h3>
            <p className="text-sm text-gray-500">Start your own gym and manage class schedules.</p>
          </button>

          <button
            onClick={() => navigate('join-gym')}
            className="bg-white hover:bg-gray-50 border border-gray-200 rounded-2xl p-8 text-left transition-colors group"
          >
            <div className="w-12 h-12 rounded-xl bg-green-600 flex items-center justify-center mb-4 group-hover:bg-green-700 transition-colors">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">Join a gym</h3>
            <p className="text-sm text-gray-500">Search for a gym and join as a member.</p>
          </button>
        </div>
      )}
    </div>
  )
}
