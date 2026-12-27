import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function OptiRouteMark({ className = 'w-5 h-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8.5 15.5L10.8 10.8L15.5 8.5L13.2 13.2L8.5 15.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1.25" fill="#b45309" />
    </svg>
  )
}

export default function Navbar() {
  const { user } = useAuth()

  return (
    <header className="sticky top-0 z-40 border-b border-[rgba(31,27,22,0.09)] bg-[#f7f4ee]/92 backdrop-blur-sm">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        <div className="flex items-center gap-8">
          <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2.5 text-[#1f1b16]">
            <OptiRouteMark className="w-5 h-5 text-[#1f1b16]" />
            <span className="text-[17px] font-semibold tracking-tight leading-none">
              OptiRoute
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-6 text-[14px] text-[#5e554a]">
            <a href="#cities" className="hover:text-[#1f1b16]">
              Cities
            </a>
            <a href="#workflow" className="hover:text-[#1f1b16]">
              How it works
            </a>
          </nav>
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <Link
              to="/dashboard"
              className="h-9 px-4 rounded-lg inline-flex items-center text-[14px] font-medium bg-[#1f1b16] text-[#fdfbf7] hover:bg-[#332d26] active:scale-[0.98]"
            >
              Open workspace
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="text-[14px] font-medium text-[#5e554a] hover:text-[#1f1b16] px-2 py-1"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="h-9 px-4 rounded-lg inline-flex items-center text-[14px] font-medium bg-[#1f1b16] text-[#fdfbf7] hover:bg-[#332d26] active:scale-[0.98]"
              >
                Start planning
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
