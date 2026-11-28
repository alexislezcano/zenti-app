import { Routes, Route, Navigate, NavLink, Outlet } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './db.js'
import Hoy from './pages/Hoy.jsx'
import Noche from './pages/Noche.jsx'
import Semana from './pages/Semana.jsx'
import Onboarding from './pages/Onboarding.jsx'

function Layout() {
  const onboarded = useLiveQuery(async () => (await db.settings.get('onboarded'))?.value ?? false, [], undefined)
  if (onboarded === undefined) return null
  if (!onboarded) return <Navigate to="/bienvenida" replace />
  return (
    <div className="shell">
      <Outlet />
      <nav className="nav" aria-label="Principal">
        <NavLink to="/" end>Hoy</NavLink>
        <NavLink to="/noche">Noche</NavLink>
        <NavLink to="/semana">Semana</NavLink>
      </nav>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/bienvenida" element={<div className="shell"><Onboarding /></div>} />
      <Route element={<Layout />}>
        <Route index element={<Hoy />} />
        <Route path="noche" element={<Noche />} />
        <Route path="semana" element={<Semana />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
