import { NavLink } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
import Logo from '../components/brand/Logo';

// One sidebar design for the whole app; the user and admin areas only pass different sections.
export default function Sidebar({ sections, homeTo, badge, open, onClose, onLogout, footer }) {
  const content = (
    <div className="flex h-full flex-col bg-navy-900 text-slate-300 dark:border-r dark:border-white/10">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo to={homeTo} light />
        <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 lg:hidden" aria-label="Close menu">
          <X className="h-5 w-5" />
        </button>
      </div>
      {badge && (
        <div className="px-5 pb-2">
          <span className="inline-flex rounded-md bg-brand-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-brand-500">
            {badge}
          </span>
        </div>
      )}

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
        {sections.map((section) => (
          <div key={section.title}>
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{section.title}</p>
            <ul className="space-y-1">
              {section.items.map(({ to, label, icon: Icon, end }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive ? 'bg-navy-800 text-white' : 'hover:bg-white/5 hover:text-white'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <Icon className={`h-[18px] w-[18px] ${isActive ? 'text-brand-500' : 'text-slate-400 group-hover:text-slate-200'}`} />
                        {label}
                        {isActive && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-500" />}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-2 border-t border-white/10 p-3">
        {footer}
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <LogOut className="h-[18px] w-[18px]" />
          Log out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{content}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/60" onClick={onClose} />
          <aside className="relative h-full w-72 max-w-[85vw] shadow-pop">{content}</aside>
        </div>
      )}
    </>
  );
}
