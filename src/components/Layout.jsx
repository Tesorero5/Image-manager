import { NavLink, Outlet } from 'react-router-dom'
import '../styles/Layout.css'

const navItems = [
  { to: '/', label: 'Panel', end: true },
  { to: '/upload', label: 'Subir imágenes' },
  { to: '/gallery', label: 'Galería' },
]

export default function Layout() {
  return (
    <div className="layout">
      <aside className="layout__sidebar">
        <div className="layout__brand">Image Manager</div>
        <nav className="layout__nav" aria-label="Navegación principal">
          {navItems.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                isActive ? 'layout__link layout__link--active' : 'layout__link'
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="layout__main">
        <div className="layout__container">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
