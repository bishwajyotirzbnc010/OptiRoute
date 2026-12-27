import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  Compass,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Route,
  Settings,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { OptiRouteMark } from './Navbar'

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Overview', icon: Compass },
      { to: '/planner', label: 'Plan itinerary', icon: Route },
    ],
  },
  {
    label: 'Explore',
    items: [
      { to: '/hotspots', label: 'Hotspots', icon: MapPin },
      { to: '/reviews', label: 'Community reviews', icon: MessageSquare },
    ],
  },
  {
    label: 'Account',
    items: [{ to: '/profile', label: 'Profile settings', icon: Settings }],
  },
]

export default function AppShell({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const navLinkClass = ({ isActive }) =>
    `h-9 px-3 rounded-lg flex items-center gap-2.5 text-[14px] font-medium ${
      isActive
        ? 'bg-[#efe9df] text-[#1f1b16] border border-[rgba(31,27,22,0.09)]'
        : 'text-[#5e554a] hover:text-[#1f1b16] hover:bg-[#efe9df]/60 border border-transparent'
    }`

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between p-4">
      <div>
        <Link
          to="/dashboard"
          className="h-10 px-3 flex items-center gap-2.5 text-[#1f1b16] mb-4"
        >
          <OptiRouteMark className="w-5 h-5" />
          <span className="text-[17px] font-semibold tracking-tight leading-none">
            OptiRoute
          </span>
        </Link>

        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="mt-6 first:mt-2">
            <div className="px-3 mb-2 text-[12px] font-medium text-[#7b7266]">
              {group.label}
            </div>
            <div className="flex flex-col gap-1">
              {group.items.map((item) => {
                const Icon = item.icon
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={navLinkClass}
                  >
                    <span className="w-4 h-4 flex items-center justify-center shrink-0 text-[#7b7266]">
                      <Icon className="w-4 h-4" strokeWidth={1.5} />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="pt-4 border-t border-[rgba(31,27,22,0.09)]">
        <div className="px-3 py-2">
          <div className="text-[14px] font-medium text-[#1f1b16] truncate">
            {user?.full_name}
          </div>
          <div className="text-[12px] text-[#7b7266] truncate">
            {user?.preferred_city || 'Kathmandu'} · {user?.preferred_theme}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-1 w-full h-9 px-3 rounded-lg flex items-center gap-2.5 text-[14px] text-[#5e554a] hover:text-[#b91c1c] hover:bg-[#efe9df]/60 cursor-pointer"
        >
          <span className="w-4 h-4 flex items-center justify-center shrink-0">
            <LogOut className="w-4 h-4" strokeWidth={1.5} />
          </span>
          <span>Sign out</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-[#1f1b16] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[rgba(31,27,22,0.09)] bg-[#fdfbf7]">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1f1b16]/30"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-[#fdfbf7] border-r border-[rgba(31,27,22,0.09)] h-full">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute top-4 right-4 h-8 w-8 rounded-lg flex items-center justify-center text-[#5e554a] hover:bg-[#efe9df] cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 border-b border-[rgba(31,27,22,0.09)] bg-[#fdfbf7]/80 backdrop-blur-sm px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden h-9 w-9 rounded-lg border border-[rgba(31,27,22,0.09)] flex items-center justify-center text-[#5e554a] hover:bg-[#efe9df] cursor-pointer"
            >
              <Menu className="w-4 h-4" strokeWidth={1.5} />
            </button>
            <div className="min-w-0">
              <h1 className="text-[18px] font-medium text-[#1f1b16] truncate leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[13px] text-[#7b7266] truncate">{subtitle}</p>
              )}
            </div>
          </div>

          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </header>

        <main className="flex-1 w-full max-w-[1440px] px-6 lg:px-8 py-6 lg:py-8 animate-enter">
          {children}
        </main>
      </div>
    </div>
  )
}
