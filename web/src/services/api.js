const BASE_URL = 'http://localhost:8080'

async function request(path, options = {}) {
  const token = localStorage.getItem('token')
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers })

  if (res.status === 204) return null

  const data = await res.json().catch(() => ({ error: 'Unexpected server response' }))

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`)
  }

  return data
}

export const api = {
  register: (email, password) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }),

  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),

  createGym: (name) =>
    request('/gyms', { method: 'POST', body: JSON.stringify({ name }) }),

  getSchedule: (gymId, start) =>
    request(`/gyms/${gymId}/schedule${start ? `?start=${start}` : ''}`),

  bookSession: (sessionId) =>
    request(`/sessions/${sessionId}/book`, { method: 'POST' }),

  cancelBooking: (sessionId) =>
    request(`/sessions/${sessionId}/book`, { method: 'DELETE' }),

  getMyBookings: () =>
    request('/me/bookings'),

  getClassTemplates: (gymId) =>
    request(`/gyms/${gymId}/class-templates`),

  createClassTemplate: (gymId, body) =>
    request(`/gyms/${gymId}/class-templates`, { method: 'POST', body: JSON.stringify(body) }),

  deleteClassTemplate: (gymId, templateId) =>
    request(`/gyms/${gymId}/class-templates/${templateId}`, { method: 'DELETE' }),

  getGymBookings: (gymId) =>
    request(`/gyms/${gymId}/bookings`),

  getMyGyms: () =>
    request('/me/gyms'),

  searchGyms: (name) =>
    request(`/gyms/search?name=${encodeURIComponent(name)}`),

  joinGym: (gymId) =>
    request(`/gyms/${gymId}/join`, { method: 'POST' }),
}
