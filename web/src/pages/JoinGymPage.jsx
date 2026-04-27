import { useState, useEffect } from 'react'
import { api } from '../services/api'

export default function JoinGymPage({ navigate }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [myGymIds, setMyGymIds] = useState(new Set())
  const [searched, setSearched] = useState(false)
  const [searching, setSearching] = useState(false)
  const [joiningId, setJoiningId] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!localStorage.getItem('token')) { navigate('auth'); return }
    api.getMyGyms().then((gyms) => {
      setMyGymIds(new Set((gyms || []).map((g) => g.id)))
    }).catch(() => {})
  }, [])

  async function handleSearch(e) {
    e.preventDefault()
    if (!query.trim()) return
    setSearching(true)
    setError('')
    setSearched(false)
    try {
      const data = await api.searchGyms(query.trim())
      setResults(data || [])
      setSearched(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setSearching(false)
    }
  }

  async function handleJoin(gym) {
    setJoiningId(gym.id)
    setError('')
    try {
      await api.joinGym(gym.id)
      localStorage.setItem('gym_id', gym.id)
      localStorage.setItem('gym_name', gym.name)
      localStorage.setItem('gym_role', 'member')
      navigate('dashboard')
    } catch (err) {
      setError(err.message)
      setJoiningId(null)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <button
        onClick={() => navigate('dashboard')}
        className="text-sm text-gray-500 hover:text-gray-900 flex items-center gap-1 mb-8 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </button>

      <div className="max-w-lg">
        <h2 className="text-2xl font-bold text-gray-900 mb-1">Join a gym</h2>
        <p className="text-sm text-gray-500 mb-8">Search by name and request to join.</p>

        <form onSubmit={handleSearch} className="flex gap-2 mb-6">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search gym name…"
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            type="submit"
            disabled={searching || !query.trim()}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium px-4 py-2 rounded-lg text-sm transition-colors shrink-0"
          >
            {searching ? 'Searching…' : 'Search'}
          </button>
        </form>

        {error && (
          <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        {searched && results.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p className="font-medium">No gyms found</p>
            <p className="text-sm mt-1">Try a different name.</p>
          </div>
        )}

        {results.length > 0 && (
          <div className="space-y-3">
            {results.map((gym) => {
              const isMember = myGymIds.has(gym.id)
              const isJoining = joiningId === gym.id

              return (
                <div
                  key={gym.id}
                  className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                    <span className="font-medium text-gray-900 truncate">{gym.name}</span>
                  </div>

                  {isMember ? (
                    <span className="shrink-0 text-xs font-medium text-green-700 bg-green-50 border border-green-100 px-3 py-1.5 rounded-lg">
                      Already joined
                    </span>
                  ) : (
                    <button
                      onClick={() => handleJoin(gym)}
                      disabled={isJoining}
                      className="shrink-0 bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white text-xs font-semibold px-4 py-1.5 rounded-lg transition-colors"
                    >
                      {isJoining ? 'Joining…' : 'Join'}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
