import { useState, useEffect } from 'react'
import { api } from '../services/api'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const EMPTY_FORM = {
  name: '',
  description: '',
  day_of_week: 1,
  start_time: '09:00',
  duration_minutes: 60,
  capacity: 20,
}

export default function ClassTemplatesPage({ navigate }) {
  const gymId = localStorage.getItem('gym_id')
  const gymName = localStorage.getItem('gym_name')

  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    if (!localStorage.getItem('token')) { navigate('auth'); return }
    if (!gymId) { navigate('dashboard'); return }
    loadTemplates()
  }, [])

  async function loadTemplates() {
    setLoading(true)
    setError('')
    try {
      const data = await api.getClassTemplates(gymId)
      setTemplates(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(e) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const created = await api.createClassTemplate(gymId, {
        name: form.name.trim(),
        description: form.description.trim(),
        day_of_week: Number(form.day_of_week),
        start_time: form.start_time,
        duration_minutes: Number(form.duration_minutes),
        capacity: Number(form.capacity),
      })
      setTemplates((prev) => [...prev, created])
      setForm(EMPTY_FORM)
      setShowForm(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(templateId) {
    setDeletingId(templateId)
    setError('')
    try {
      await api.deleteClassTemplate(gymId, templateId)
      setTemplates((prev) => prev.filter((t) => t.id !== templateId))
    } catch (err) {
      setError(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  function field(key) {
    return (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))
  }

  const inputClass = 'w-full bg-zinc-800/60 border border-white/[0.07] rounded-xl px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500/50 transition-all'

  return (
    <div className="max-w-4xl mx-auto px-5 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-zinc-100 tracking-tight">Class Templates</h2>
          {gymName && <p className="text-zinc-500 mt-1 text-sm">{gymName} · Recurring classes</p>}
        </div>
        <button
          onClick={() => { setShowForm((v) => !v); setError('') }}
          className={showForm ? 'btn-secondary px-4 py-2 text-sm' : 'btn-primary px-4 py-2 text-sm'}
        >
          {showForm ? 'Cancel' : '+ Add Template'}
        </button>
      </div>

      {error && (
        <div className="mb-6 text-sm text-red-400 bg-red-500/[0.08] border border-red-500/20 rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {showForm && (
        <div className="card p-6 mb-8">
          <h3 className="font-semibold text-zinc-200 mb-5">New class template</h3>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Class name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={field('name')}
                  className={inputClass}
                  placeholder="e.g. Morning Yoga"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">
                  Description <span className="text-zinc-700 normal-case font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={field('description')}
                  className={inputClass}
                  placeholder="Short description"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Day of week</label>
                <select
                  value={form.day_of_week}
                  onChange={field('day_of_week')}
                  className={inputClass + ' bg-zinc-800'}
                >
                  {DAYS.map((day, i) => (
                    <option key={day} value={i}>{day}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Start time</label>
                <input
                  type="time"
                  required
                  value={form.start_time}
                  onChange={field('start_time')}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Duration (minutes)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={form.duration_minutes}
                  onChange={field('duration_minutes')}
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-2">Capacity</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={form.capacity}
                  onChange={field('capacity')}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={submitting || !form.name.trim()}
                className="btn-primary px-6 py-2.5 text-sm"
              >
                {submitting ? 'Creating…' : 'Create template'}
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse bg-zinc-900 rounded-xl h-20 border border-white/[0.06]" />
          ))}
        </div>
      ) : templates.length === 0 ? (
        <div className="text-center py-24">
          <p className="font-semibold text-zinc-500">No class templates yet</p>
          <p className="text-sm text-zinc-600 mt-1">Add one above to start generating weekly sessions.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map((tmpl) => (
            <div
              key={tmpl.id}
              className="bg-zinc-900 rounded-xl border border-white/[0.06] px-5 py-4 flex items-center justify-between gap-4 hover:border-white/[0.1] transition-colors"
            >
              <div className="min-w-0">
                <p className="font-semibold text-zinc-100 truncate">{tmpl.name}</p>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1 text-sm text-zinc-500">
                  <span>{DAYS[tmpl.day_of_week]}</span>
                  <span className="text-zinc-700">·</span>
                  <span className="tabular-nums">{tmpl.start_time.slice(0, 5)}</span>
                  <span className="text-zinc-700">·</span>
                  <span>{tmpl.duration_minutes} min</span>
                  <span className="text-zinc-700">·</span>
                  <span>{tmpl.capacity} spots</span>
                  {tmpl.description && (
                    <>
                      <span className="text-zinc-700">·</span>
                      <span className="truncate text-zinc-600">{tmpl.description}</span>
                    </>
                  )}
                </div>
              </div>

              <button
                onClick={() => handleDelete(tmpl.id)}
                disabled={deletingId === tmpl.id}
                className="shrink-0 text-xs font-semibold text-red-400 bg-red-500/[0.08] hover:bg-red-500/[0.14] border border-red-500/20 disabled:opacity-40 px-4 py-1.5 rounded-lg transition-colors"
              >
                {deletingId === tmpl.id ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
