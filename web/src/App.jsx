import { useState } from 'react'
import Navbar from './components/Navbar'
import AuthPage from './pages/AuthPage'
import DashboardPage from './pages/DashboardPage'
import CreateGymPage from './pages/CreateGymPage'
import SchedulePage from './pages/SchedulePage'
import BookingsPage from './pages/BookingsPage'
import ClassTemplatesPage from './pages/ClassTemplatesPage'
import JoinGymPage from './pages/JoinGymPage'
import GymPickerPage from './pages/GymPickerPage'

export default function App() {
  const [page, setPage] = useState(() =>
    localStorage.getItem('token') ? 'dashboard' : 'auth'
  )

  function navigate(to) {
    setPage(to)
    window.scrollTo(0, 0)
  }

  const showNav = page !== 'auth'

  return (
    <div className="min-h-screen bg-zinc-950">
      {showNav && <Navbar page={page} navigate={navigate} />}

      {page === 'auth' && <AuthPage navigate={navigate} />}
      {page === 'dashboard' && <DashboardPage navigate={navigate} />}
      {page === 'create-gym' && <CreateGymPage navigate={navigate} />}
      {page === 'schedule' && <SchedulePage navigate={navigate} />}
      {page === 'bookings' && <BookingsPage navigate={navigate} />}
      {page === 'templates' && <ClassTemplatesPage navigate={navigate} />}
      {page === 'join-gym' && <JoinGymPage navigate={navigate} />}
      {page === 'gym-picker' && <GymPickerPage navigate={navigate} />}
    </div>
  )
}
