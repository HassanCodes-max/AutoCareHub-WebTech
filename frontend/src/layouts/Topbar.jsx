import { Link } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { initials } from '../utils/format';

export function Avatar({ user, size = 'h-9 w-9' }) {
  if (user?.avatarUrl) {
    return <img src={user.avatarUrl} alt="" className={`${size} rounded-full object-cover ring-2 ring-white`} />;
  }
  return (
    <span className={`${size} flex items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-white ring-2 ring-white`}>
      {initials(user?.name)}
    </span>
  );
}

export default function Topbar({ onMenu, title, actions, profileTo = '/profile' }) {
  const { user } = useAuth();
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/85 px-4 backdrop-blur sm:px-6">
      <button type="button" onClick={onMenu} className="btn btn-ghost btn-icon lg:hidden" aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </button>
      <p className="truncate text-sm font-medium text-muted">{title}</p>
      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        {actions}
        <Link to={profileTo} className="flex items-center gap-3 rounded-full py-1 pl-1 pr-1 transition-colors hover:bg-navy-50 sm:pr-3">
          <Avatar user={user} />
          <span className="hidden text-left sm:block">
            <span className="block text-sm font-semibold leading-tight text-navy-900">{user?.name}</span>
            <span className="block text-xs capitalize leading-tight text-muted">{user?.role === 'admin' ? 'Administrator' : 'Vehicle owner'}</span>
          </span>
        </Link>
      </div>
    </header>
  );
}
