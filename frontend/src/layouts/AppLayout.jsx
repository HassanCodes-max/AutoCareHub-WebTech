import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { userNav } from './navigation';
import { useAuth } from '../context/AuthContext';

function currentTitle(pathname) {
  for (const section of userNav) {
    const match = section.items.filter((i) => pathname.startsWith(i.to)).sort((a, b) => b.to.length - a.to.length)[0];
    if (match) return match.label;
  }
  return '';
}

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleLogout = async () => {
    await logout();
    toast.success('You have been logged out.');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-page">
      <Sidebar
        sections={userNav}
        homeTo="/dashboard"
        open={open}
        onClose={() => setOpen(false)}
        onLogout={handleLogout}
        footer={
          isAdmin && (
            <Link
              to="/admin"
              className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10"
            >
              <ShieldCheck className="h-[18px] w-[18px] text-brand-500" />
              Admin panel
            </Link>
          )
        }
      />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setOpen(true)} title={currentTitle(pathname)} />
        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
