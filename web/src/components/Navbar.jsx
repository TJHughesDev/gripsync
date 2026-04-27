export default function Navbar({ page, navigate }) {
  const gymId = localStorage.getItem('gym_id')
  const gymRole = localStorage.getItem('gym_role')

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('email')
    localStorage.removeItem('gym_id')
    localStorage.removeItem('gym_name')
    localStorage.removeItem('gym_role')
    navigate('auth')
  }

  function goToSchedule() {
    if (!gymId) { navigate('dashboard'); return }
    // Owners go straight to their gym; members pick from their gyms
    navigate(gymRole === 'owner' ? 'schedule' : 'gym-picker')
  }

  const linkClass = (target) =>
    `text-sm font-medium transition-colors ${
      page === target
        ? 'text-blue-600'
        : 'text-gray-500 hover:text-gray-900'
    }`

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
        <span
          className="font-bold text-gray-900 tracking-tight cursor-pointer"
          onClick={() => navigate('dashboard')}
        >
          GripSync
        </span>

        <div className="flex items-center gap-6">
          <button className={linkClass('dashboard')} onClick={() => navigate('dashboard')}>
            Dashboard
          </button>
          <button className={linkClass('schedule')} onClick={goToSchedule}>
            Schedule
          </button>
          <button className={linkClass('bookings')} onClick={() => navigate('bookings')}>
            Bookings
          </button>
          {gymId && gymRole === 'owner' && (
            <button className={linkClass('templates')} onClick={() => navigate('templates')}>
              Classes
            </button>
          )}
          <button
            onClick={logout}
            className="text-sm font-medium text-gray-500 hover:text-red-600 transition-colors"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  )
}
