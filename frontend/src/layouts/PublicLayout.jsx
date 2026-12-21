import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from '../components/brand/Logo';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { TAGLINE } from '../utils/constants';
import ThemeToggle from '../components/theme/ThemeToggle';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/#features', label: 'Features', hash: true },
  { to: '/#how-it-works', label: 'How it works', hash: true },
  { to: '/about', label: 'About' },
];

function NavItem({ link, onClick }) {
  const base = 'rounded-lg px-3 py-2 text-sm font-medium transition-colors';
  if (link.hash) {
    return (
      <a href={link.to} onClick={onClick} className={`${base} text-muted hover:text-heading`}>
        {link.label}
      </a>
    );
  }
  return (
    <NavLink
      to={link.to}
      end={link.end}
      onClick={onClick}
      className={({ isActive }) => `${base} ${isActive ? 'text-heading' : 'text-muted hover:text-heading'}`}
    >
      {link.label}
    </NavLink>
  );
}

export default function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { isAuthenticated, isAdmin } = useAuth();
  const appHome = isAdmin ? '/admin' : '/dashboard';

  return (
    <div className="flex min-h-screen flex-col bg-surface dark:bg-page">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-surface/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex">
            {links.map((l) => (
              <NavItem key={l.label} link={l} />
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            <ThemeToggle />
            {isAuthenticated ? (
              <Button to={appHome}>Open dashboard</Button>
            ) : (
              <>
                <Button to="/login" variant="ghost">
                  Log in
                </Button>
                <Button to="/register">Get started</Button>
              </>
            )}
          </div>
          <div className="flex items-center gap-1 md:hidden">
            <ThemeToggle />
            <button type="button" className="btn btn-ghost btn-icon" onClick={() => setOpen(!open)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {open && (
          <div className="border-t border-line bg-surface px-4 pb-4 md:hidden">
            <nav className="flex flex-col py-2">
              {links.map((l) => (
                <NavItem key={l.label} link={l} onClick={() => setOpen(false)} />
              ))}
            </nav>
            <div className="grid grid-cols-2 gap-2">
              {isAuthenticated ? (
                <Button to={appHome} className="col-span-2">
                  Open dashboard
                </Button>
              ) : (
                <>
                  <Button to="/login" variant="secondary">
                    Log in
                  </Button>
                  <Button to="/register">Get started</Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-navy-900 text-slate-400">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="md:col-span-2">
            <Logo light />
            <p className="mt-4 max-w-sm text-sm leading-relaxed">
              {TAGLINE} Track vehicles, service history, expenses and reminders, and get AI-assisted maintenance guidance.
            </p>
          </div>
          <div>
            <p className="mb-3 text-sm font-semibold text-white">Product</p>
            <ul className="space-y-2 text-sm">
              <li>
                <a href="/#features" className="hover:text-white">
                  Features
                </a>
              </li>
              <li>
                <a href="/#assistant" className="hover:text-white">
                  AI Assistant
                </a>
              </li>
              <li>
                <Link to="/register" className="hover:text-white">
                  Create account
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="mb-3 text-sm font-semibold text-white">Project</p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/about" className="hover:text-white">
                  About AutoCare Hub
                </Link>
              </li>
              <li>Team AutoSync</li>
              <li>Institute of Space Technology</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <p className="mx-auto max-w-7xl px-4 py-5 text-xs sm:px-6 lg:px-8">
            © {new Date().getFullYear()} AutoCare Hub · Web Technologies semester project, Department of Computing, IST Islamabad.
          </p>
        </div>
      </footer>
    </div>
  );
}
