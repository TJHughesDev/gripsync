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
    navigate(gymRole === 'owner' ? 'schedule' : 'gym-picker')
  }

  const linkClass = (target) =>
    `text-sm font-medium transition-colors relative ${
      page === target
        ? 'text-zinc-100'
        : 'text-zinc-500 hover:text-zinc-200'
    }`

  return (
    <nav className="bg-zinc-950/90 backdrop-blur-md border-b border-white/[0.06] sticky top-0 z-10">
      <div className="max-w-screen-xl mx-auto px-5 h-14 flex items-center justify-between">
        <button
          className="flex items-center gap-2 group"
          onClick={() => navigate('dashboard')}
        >
          <span className="text-base font-black tracking-tight text-white">
            GRIP<span className="text-orange-500">SYNC</span>
          </span>
        </button>

        <div className="flex items-center gap-1">
          {[
            { label: 'Dashboard', target: 'dashboard', onClick: () => navigate('dashboard') },
            { label: 'Schedule', target: 'schedule', onClick: goToSchedule },
            { label: 'Bookings', target: 'bookings', onClick: () => navigate('bookings') },
            ...(gymId && gymRole === 'owner'
              ? [{ label: 'Classes', target: 'templates', onClick: () => navigate('templates') }]
              : []),
          ].map(({ label, target, onClick }) => (
            <button
              key={target}
              className={`${linkClass(target)} px-3 py-1.5 rounded-lg ${
                page === target ? 'bg-white/[0.06]' : 'hover:bg-white/[0.04]'
              }`}
              onClick={onClick}
            >
              {label}
              {page === target && (
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-orange-500 -mb-[7px]" />
              )}
            </button>
          ))}

          <div className="w-px h-4 bg-white/10 mx-2" />

          <button
            onClick={logout}
            className="text-sm font-medium text-zinc-600 hover:text-red-400 transition-colors px-3 py-1.5"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  )
}
