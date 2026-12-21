import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertOctagon, Bell, Bot, Car, ChevronRight, Clock, MapPin, Plus, Receipt, Sparkles, Wrench } from 'lucide-react';
import { toast } from 'react-toastify';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import ChartTooltip from '../../components/ui/ChartTooltip';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import ReminderItem from '../../features/reminders/ReminderItem';
import VehicleImage from '../../features/vehicles/VehicleImage';
import { SERVICE_ICONS } from '../../features/maintenance/MaintenanceTimeline';
import useAsync from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { dashboardApi, reminderApi, getErrorMessage } from '../../services/api';
import { CHART } from '../../utils/constants';
import { formatCompactCurrency, formatCurrency, formatDate, formatKm, monthName, vehicleName } from '../../utils/format';

const quickActions = [
  { to: '/vehicles/new', label: 'Add vehicle', icon: Car },
  { to: '/maintenance/new', label: 'Log service', icon: Wrench },
  { to: '/expenses', label: 'Add expense', icon: Receipt },
  { to: '/reminders', label: 'New reminder', icon: Bell },
  { to: '/providers', label: 'Find a mechanic', icon: MapPin },
  { to: '/assistant', label: 'Ask AI assistant', icon: Bot },
];

function Section({ title, link, linkLabel = 'View all', children, className = '' }) {
  return (
    <div className={`card p-5 sm:p-6 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{title}</h2>
        {link && (
          <Link to={link} className="inline-flex items-center gap-0.5 text-sm font-medium text-brand-600 hover:text-brand-700">
            {linkLabel} <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      {children}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => dashboardApi.get(), []);

  const toggle = async (r) => {
    try {
      await reminderApi.setCompleted(r._id, true);
      toast.success('Reminder marked as completed.');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (error) return <ErrorState message={error} onRetry={reload} />;

  const stats = data?.stats;
  const rc = data?.reminderCounts;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const chartData = (data?.expenseOverview || []).map((m) => ({ ...m, label: `${monthName(m.month)} ${String(m.year).slice(2)}` }));
  const noVehicles = data && data.stats.totalVehicles === 0;

  return (
    <>
      <section className="card relative mb-6 overflow-hidden p-5 sm:p-6" aria-labelledby="welcome-heading">
        <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-brand-500/10 blur-2xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <h1 id="welcome-heading" className="text-2xl font-bold tracking-tight">
              {greeting}, {user?.name?.split(' ')[0]}
            </h1>
            <p className="mt-1 text-sm text-muted">Here is the latest on your vehicles and upcoming maintenance.</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Link
              to="/assistant"
              className="group inline-flex h-10 items-center gap-2 rounded-full border border-brand-200 bg-brand-50 pl-1.5 pr-4 text-sm font-semibold text-brand-700 transition-colors hover:border-brand-500 hover:bg-brand-100"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-500 text-navy-950" aria-hidden="true">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              Ask AI Assistant
            </Link>
            {!noVehicles && (
              <Button to="/maintenance/new" icon={Plus} variant="secondary">
                Log service
              </Button>
            )}
          </div>
        </div>
      </section>

      {rc && (rc.overdue > 0 || rc.due_soon > 0) && (
        <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-danger-100 bg-danger-50/70 p-4 sm:flex-row sm:items-center">
          <AlertOctagon className="h-5 w-5 shrink-0 text-danger-600" />
          <p className="flex-1 text-sm text-danger-700">
            {rc.overdue > 0 && (
              <>
                <strong>{rc.overdue}</strong> overdue service{rc.overdue > 1 ? 's' : ''}
              </>
            )}
            {rc.overdue > 0 && rc.due_soon > 0 && ' and '}
            {rc.due_soon > 0 && (
              <>
                <strong>{rc.due_soon}</strong> due soon
              </>
            )}
            . Review your reminders to stay on schedule.
          </p>
          <Button to="/reminders" variant="secondary" size="sm">
            Review reminders
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total vehicles" value={stats?.totalVehicles} icon={Car} accent="navy" loading={loading} />
        <StatCard label="Maintenance records" value={stats?.totalRecords} icon={Wrench} accent="green" loading={loading} />
        <StatCard label="Total expenses" value={formatCurrency(stats?.totalExpenses)} icon={Receipt} accent="blue" loading={loading} />
        <StatCard
          label="Upcoming reminders"
          value={stats?.pendingReminders}
          hint={rc ? `${rc.overdue} overdue · ${rc.due_soon} due soon` : undefined}
          icon={Clock}
          accent="amber"
          loading={loading}
        />
      </div>

      {noVehicles ? (
        <div className="card mt-6">
          <EmptyState
            icon={Car}
            title="Welcome to AutoCare Hub!"
            message="Start by adding your first vehicle. Your dashboard will fill in as you log services, expenses and reminders."
            action={
              <Button to="/vehicles/new" icon={Plus}>
                Add your first vehicle
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <Section title="Upcoming service schedule" link="/reminders" className="xl:col-span-2">
              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-16" />
                  <Skeleton className="h-16" />
                  <Skeleton className="h-16" />
                </div>
              ) : data.upcomingReminders.length ? (
                <div className="space-y-3">
                  {data.upcomingReminders.map((r) => (
                    <ReminderItem key={r._id} reminder={r} onToggle={toggle} compact />
                  ))}
                </div>
              ) : (
                <EmptyState icon={Bell} title="You're all caught up" message="No pending reminders right now." />
              )}
            </Section>

            <Section title="Quick actions">
              <div className="grid grid-cols-2 gap-3">
                {quickActions.map(({ to, label, icon: Icon }) => (
                  <Link
                    key={to}
                    to={to}
                    className="flex flex-col items-start gap-3 rounded-xl border border-line p-4 text-sm font-medium text-heading transition-colors hover:border-brand-200 hover:bg-brand-50/50"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-900 text-brand-500 dark:bg-navy-100">
                      <Icon className="h-4 w-4" />
                    </span>
                    {label}
                  </Link>
                ))}
              </div>
            </Section>
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-3">
            <Section title="Expense overview" link="/expenses/reports" linkLabel="Reports" className="xl:col-span-2">
              <p className="-mt-2 mb-4 text-xs text-muted">Total expenses for the last six months</p>
              {loading ? (
                <Skeleton className="h-64" />
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barCategoryGap="28%">
                      <CartesianGrid vertical={false} stroke={CHART.grid} />
                      <XAxis dataKey="label" tick={{ fill: CHART.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: CHART.axis, fontSize: 12 }} axisLine={false} tickLine={false} width={64} tickFormatter={formatCompactCurrency} />
                      <Tooltip cursor={{ fill: CHART.cursor }} content={<ChartTooltip />} />
                      <Bar dataKey="total" name="Expenses" fill={CHART.primary} radius={[4, 4, 0, 0]} maxBarSize={44} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Section>

            <Section title="Recent maintenance" link="/maintenance">
              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-12" />
                  <Skeleton className="h-12" />
                  <Skeleton className="h-12" />
                </div>
              ) : data.recentRecords.length ? (
                <ul className="divide-y divide-line">
                  {data.recentRecords.map((r) => {
                    const Icon = SERVICE_ICONS[r.serviceType] || Wrench;
                    return (
                      <li key={r._id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-heading">{r.serviceType}</p>
                          <p className="truncate text-xs text-muted">{vehicleName(r.vehicle)}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-semibold tabular-nums">{formatCurrency(r.totalCost)}</p>
                          <p className="text-xs text-muted">{formatDate(r.serviceDate)}</p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-sm text-muted">No services logged yet.</p>
              )}
            </Section>
          </div>

          <Section title="Vehicle summary" link="/vehicles" className="mt-6">
            {loading ? (
              <Skeleton className="h-24" />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.vehicleSummary.map((v) => (
                  <Link
                    key={v._id}
                    to={`/vehicles/${v._id}`}
                    className="flex items-center gap-4 rounded-xl border border-line p-3 transition-colors hover:border-brand-200 hover:bg-brand-50/40"
                  >
                    <div className="w-20 shrink-0 overflow-hidden rounded-lg">
                      <VehicleImage vehicle={v} className="h-16" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-heading">{vehicleName(v)}</p>
                      <p className="text-xs text-muted">
                        {formatKm(v.currentMileage)} · {v.recordCount} services
                      </p>
                      <p className="mt-1 text-xs">
                        <span className="font-semibold text-heading">{formatCurrency(v.totalExpenses)}</span>
                        <span className="text-muted"> spent</span>
                        {v.pendingReminders > 0 && <span className="text-muted"> · {v.pendingReminders} reminders</span>}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Section>
        </>
      )}
    </>
  );
}
