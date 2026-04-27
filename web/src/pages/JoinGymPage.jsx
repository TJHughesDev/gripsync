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
    <div className="max-w-4xl mx-auto px-5 py-10">
      <button
        onClick={() => navigate('dashboard')}
        className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-200 mb-10 transition-colors group"
      >
        <svg className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </button>

      <div className="max-w-lg">
        <h2 className="text-2xl font-bold text-zinc-100 tracking-tight mb-1">Join a gym</h2>
        <p className="text-sm text-zinc-500 mb-8">Search by name and join as a member.</p>

        <form onSubmit={handleSearch} className="flex gap-2 mb-6">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search gym name…"
            className="input flex-1"
          />
          <button
            type="submit"
            disabled={searching || !query.trim()}
            className="btn-primary px-5 py-2.5 text-sm shrink-0"
          >
            {searching ? 'Searching…' : 'Search'}
          </button>
        </form>

        {error && (
          <div className="mb-4 text-sm text-red-400 bg-red-500/[0.08] border border-red-500/20 rounded-xl px-4 py-3">
            {error}
          </div>
        )}

        {searched && results.length === 0 && (
          <div className="text-center py-16">
            <p className="font-semibold text-zinc-500">No gyms found</p>
            <p className="text-sm text-zinc-600 mt-1">Try a different name.</p>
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
                  className="bg-zinc-900 rounded-xl border border-white/[0.06] px-5 py-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/[0.08] flex items-center justify-center shrink-0">
                      <svg className="w-4 h-4 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-2 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                    <span className="font-medium text-zinc-100 truncate">{gym.name}</span>
                  </div>

                  {isMember ? (
                    <span className="shrink-0 text-xs font-semibold text-green-400 bg-green-500/10 border border-green-500/20 px-3 py-1.5 rounded-lg">
                      Already joined
                    </span>
                  ) : (
                    <button
                      onClick={() => handleJoin(gym)}
                      disabled={isJoining}
                      className="shrink-0 btn-primary px-4 py-1.5 text-xs"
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
