import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, Bot, Car, ChevronRight, Receipt, Store, UserCheck, Users, Wrench } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import ChartTooltip from '../../components/ui/ChartTooltip';
import { ErrorState, PageLoader } from '../../components/ui/Feedback';
import useAsync from '../../hooks/useAsync';
import { adminApi } from '../../services/api';
import { CHART, SERIES_COLORS, VEHICLE_TYPES } from '../../utils/constants';
import { formatCurrency, formatDate, formatNumber, monthName } from '../../utils/format';

const axisProps = { tick: { fill: CHART.axis, fontSize: 12 }, axisLine: false, tickLine: false };
const countFormat = (v) => formatNumber(v);
// Colour follows the vehicle type, so filters never repaint a type.
const typeColor = (name) => SERIES_COLORS[VEHICLE_TYPES.indexOf(name)] || SERIES_COLORS[6];

function Panel({ title, subtitle, children, link }) {
  return (
    <div className="card p-5 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
        {link && (
          <Link to={link} className="inline-flex items-center text-sm font-medium text-brand-600 hover:text-brand-700">
            View <ChevronRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      {children}
    </div>
  );
}

export default function AdminDashboard() {
  const { data, loading, error, reload } = useAsync(() => adminApi.stats(), []);
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const t = data.totals;
  const growth = data.userGrowth.map((g) => ({ ...g, label: `${monthName(g.month)} ${String(g.year).slice(2)}` }));
  const types = data.vehiclesByType.map((v) => ({ ...v, fill: typeColor(v.name) }));

  return (
    <>
      <PageHeader title="Admin Dashboard" description="Platform-wide statistics across all AutoCare Hub users." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered users" value={formatNumber(t.users)} hint={`${t.activeUsers} active · ${t.admins} admin(s)`} icon={Users} accent="navy" />
        <StatCard label="Vehicles" value={formatNumber(t.vehicles)} icon={Car} accent="green" />
        <StatCard label="Maintenance records" value={formatNumber(t.maintenanceRecords)} icon={Wrench} accent="blue" />
        <StatCard label="Service providers" value={formatNumber(t.providers)} hint={`${t.activeProviders} listed publicly`} icon={Store} accent="amber" />
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Expenses recorded" value={formatCurrency(t.expenseAmount)} hint={`${formatNumber(t.expenses)} transactions`} icon={Receipt} accent="green" />
        <StatCard label="Pending reminders" value={formatNumber(t.pendingReminders)} icon={UserCheck} accent="navy" />
        <StatCard label="AI conversations" value={formatNumber(t.aiConversations)} icon={Bot} accent="blue" />
        <StatCard label="Activity (7 days)" value={formatNumber(t.activityThisWeek)} icon={Activity} accent="amber" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Panel title="New user registrations" subtitle="Last six months">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={growth} margin={{ top: 4, right: 4, left: -16, bottom: 0 }} barCategoryGap="30%">
                  <CartesianGrid vertical={false} stroke={CHART.grid} />
                  <XAxis dataKey="label" {...axisProps} />
                  <YAxis {...axisProps} allowDecimals={false} />
                  <Tooltip cursor={{ fill: 'rgba(23,42,70,0.05)' }} content={<ChartTooltip formatter={countFormat} />} />
                  <Bar dataKey="count" name="New users" fill={CHART.primary} radius={[4, 4, 0, 0]} maxBarSize={44} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>
        </div>

        <Panel title="Vehicles by type" link="/admin/vehicles">
          {types.length ? (
            <>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={types} dataKey="count" nameKey="name" innerRadius="55%" outerRadius="90%" stroke="#fff" strokeWidth={2}>
                      {types.map((t2) => (
                        <Cell key={t2.name} fill={t2.fill} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip formatter={countFormat} />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-3 space-y-1.5">
                {types.map((v) => (
                  <li key={v.name} className="flex items-center gap-2 text-sm">
                    <span className="h-2.5 w-2.5 rounded-sm" style={{ background: v.fill }} />
                    {v.name}
                    <span className="ml-auto font-semibold tabular-nums">{v.count}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-sm text-muted">No vehicles registered yet.</p>
          )}
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <Panel title="Maintenance by service type" subtitle="Number of records across all users">
            {data.servicesByType.length ? (
              <div style={{ height: data.servicesByType.length * 38 + 30 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.servicesByType} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }} barCategoryGap="25%">
                    <CartesianGrid horizontal={false} stroke={CHART.grid} />
                    <XAxis type="number" {...axisProps} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" {...axisProps} width={150} />
                    <Tooltip cursor={{ fill: 'rgba(23,42,70,0.05)' }} content={<ChartTooltip formatter={countFormat} />} />
                    <Bar dataKey="count" name="Records" fill={CHART.navy} radius={[0, 4, 4, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-muted">No maintenance records yet.</p>
            )}
          </Panel>
        </div>

        <Panel title="Newest users" link="/admin/users">
          <ul className="divide-y divide-line">
            {data.recentUsers.map((u) => (
              <li key={u._id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <Link to={`/admin/users/${u._id}`} className="block truncate text-sm font-medium text-navy-900 hover:text-brand-700">
                    {u.name}
                  </Link>
                  <p className="truncate text-xs text-muted">
                    {u.email} · {formatDate(u.createdAt)}
                  </p>
                </div>
                {!u.isActive ? <Badge tone="danger">Inactive</Badge> : u.role === 'admin' && <Badge tone="navy">Admin</Badge>}
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
