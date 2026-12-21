import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { mediaUrl } from '../services/api';
import { initials } from '../utils/format';
import ThemeToggle from '../components/theme/ThemeToggle';

// Profile photo, or the user's initials when there is no photo (or it fails to load).
export function Avatar({ user, size = 'h-9 w-9', src }) {
  const url = src || mediaUrl(user?.avatarUrl);
  const [failedUrl, setFailedUrl] = useState('');
  if (url && failedUrl !== url) {
    return <img src={url} alt="" className={`${size} shrink-0 rounded-full object-cover ring-2 ring-surface`} onError={() => setFailedUrl(url)} />;
  }
  return (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-navy-800 text-xs font-bold text-white ring-2 ring-surface`}>
      {initials(user?.name)}
    </span>
  );
}

export default function Topbar({ onMenu, title, actions, profileTo = '/profile' }) {
  const { user } = useAuth();
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur sm:px-6">
      <button type="button" onClick={onMenu} className="btn btn-ghost btn-icon lg:hidden" aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </button>
      <p className="truncate text-sm font-medium text-muted">{title}</p>
      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        {actions}
        <ThemeToggle />
        <Link to={profileTo} className="flex items-center gap-3 rounded-full py-1 pl-1 pr-1 transition-colors hover:bg-navy-50 sm:pr-3">
          <Avatar user={user} />
          <span className="hidden text-left sm:block">
            <span className="block text-sm font-semibold leading-tight text-heading">{user?.name}</span>
            <span className="block text-xs capitalize leading-tight text-muted">{user?.role === 'admin' ? 'Administrator' : 'Vehicle owner'}</span>
          </span>
        </Link>
      </div>
    </header>
  );
}
