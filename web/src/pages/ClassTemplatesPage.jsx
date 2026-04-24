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

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Class Templates</h2>
          {gymName && <p className="text-gray-500 mt-1 text-sm">{gymName} · Recurring classes</p>}
        </div>
        <button
          onClick={() => { setShowForm((v) => !v); setError('') }}
          className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          {showForm ? 'Cancel' : '+ Add Template'}
        </button>
      </div>

      {error && (
        <div className="mb-6 text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-8">
          <h3 className="font-semibold text-gray-900 mb-5">New class template</h3>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Class name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={field('name')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g. Morning Yoga"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={field('description')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Short description"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Day of week</label>
                <select
                  value={form.day_of_week}
                  onChange={field('day_of_week')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                >
                  {DAYS.map((day, i) => (
                    <option key={day} value={i}>{day}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Start time</label>
                <input
                  type="time"
                  required
                  value={form.start_time}
                  onChange={field('start_time')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Duration (minutes)</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={form.duration_minutes}
                  onChange={field('duration_minutes')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Capacity</label>
                <input
                  type="number"
                  required
                  min="1"
                  value={form.capacity}
                  onChange={field('capacity')}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={submitting || !form.name.trim()}
                className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium px-6 py-2 rounded-lg text-sm transition-colors"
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
            <div key={i} className="animate-pulse bg-gray-100 rounded-xl h-20" />
          ))}
        </div>
      ) : templates.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="font-medium">No class templates yet</p>
          <p className="text-sm mt-1">Add one above to start generating weekly sessions.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {templates.map((tmpl) => (
            <div
              key={tmpl.id}
              className="bg-white rounded-xl border border-gray-100 shadow-sm px-5 py-4 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 truncate">{tmpl.name}</p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-sm text-gray-500">
                  <span>{DAYS[tmpl.day_of_week]}</span>
                  <span className="text-gray-300">·</span>
                  <span>{tmpl.start_time.slice(0, 5)}</span>
                  <span className="text-gray-300">·</span>
                  <span>{tmpl.duration_minutes} min</span>
                  <span className="text-gray-300">·</span>
                  <span>{tmpl.capacity} spots</span>
                  {tmpl.description && (
                    <>
                      <span className="text-gray-300">·</span>
                      <span className="truncate">{tmpl.description}</span>
                    </>
                  )}
                </div>
              </div>

              <button
                onClick={() => handleDelete(tmpl.id)}
                disabled={deletingId === tmpl.id}
                className="shrink-0 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-100 disabled:opacity-50 px-4 py-1.5 rounded-lg transition-colors"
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
