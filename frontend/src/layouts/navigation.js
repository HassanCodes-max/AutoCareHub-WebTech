import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Car,
  CarFront,
  LayoutDashboard,
  MapPin,
  Receipt,
  Settings,
  ShieldCheck,
  Store,
  User,
  Users,
  Wrench,
} from 'lucide-react';

export const userNav = [
  {
    title: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/vehicles', label: 'My Vehicles', icon: Car },
    ],
  },
  {
    title: 'Maintenance',
    items: [
      { to: '/maintenance', label: 'Service Records', icon: Wrench },
      { to: '/reminders', label: 'Reminders', icon: Bell },
      { to: '/expenses', label: 'Expenses', icon: Receipt, end: true },
      { to: '/expenses/reports', label: 'Expense Reports', icon: BarChart3 },
    ],
  },
  {
    title: 'Services',
    items: [
      { to: '/providers', label: 'Service Providers', icon: MapPin },
      { to: '/assistant', label: 'AI Care Assistant', icon: Bot },
    ],
  },
  {
    title: 'Account',
    items: [{ to: '/profile', label: 'My Profile', icon: User }],
  },
];

export const adminNav = [
  {
    title: 'Administration',
    items: [
      { to: '/admin', label: 'Admin Dashboard', icon: ShieldCheck, end: true },
      { to: '/admin/users', label: 'User Management', icon: Users },
      { to: '/admin/vehicles', label: 'Platform Overview', icon: CarFront },
      { to: '/admin/providers', label: 'Service Providers', icon: Store },
      { to: '/admin/activity', label: 'Platform Activity', icon: Activity },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
];
