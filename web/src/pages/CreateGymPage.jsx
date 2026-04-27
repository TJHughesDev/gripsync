import { useState, useEffect } from 'react'
import { api } from '../services/api'

export default function CreateGymPage({ navigate }) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!localStorage.getItem('token')) navigate('auth')
  }, [])

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const gym = await api.createGym(name.trim())
      localStorage.setItem('gym_id', gym.id)
      localStorage.setItem('gym_name', gym.name)
      localStorage.setItem('gym_role', 'owner')
      navigate('dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-5 py-12">
      <button
        onClick={() => navigate('dashboard')}
        className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-200 mb-10 transition-colors group"
      >
        <svg className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back
      </button>

      <div className="max-w-md">
        <h2 className="text-2xl font-bold text-zinc-100 tracking-tight mb-1">Create a gym</h2>
        <p className="text-sm text-zinc-500 mb-8">You'll be set as the owner and can manage class schedules.</p>

        <div className="card p-7">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Gym name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input"
                placeholder="e.g. Iron House"
              />
            </div>

            {error && (
              <div className="text-sm text-red-400 bg-red-500/[0.08] border border-red-500/20 rounded-xl px-4 py-3">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="btn-primary w-full py-3 text-sm"
            >
              {loading ? 'Creating…' : 'Create gym'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
