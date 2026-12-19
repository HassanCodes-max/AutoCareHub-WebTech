import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import ChartTooltip from '../../components/ui/ChartTooltip';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import { FilterSelect, Pagination } from '../../components/ui/Controls';
import useAsync from '../../hooks/useAsync';
import { adminApi } from '../../services/api';
import { CHART } from '../../utils/constants';
import { formatDate, formatDateTime } from '../../utils/format';

const AREAS = [
  { value: 'user', label: 'Accounts' },
  { value: 'vehicle', label: 'Vehicles' },
  { value: 'maintenance', label: 'Maintenance' },
  { value: 'expense', label: 'Expenses' },
  { value: 'reminder', label: 'Reminders' },
  { value: 'provider', label: 'Providers' },
  { value: 'ai', label: 'AI assistant' },
  { value: 'admin', label: 'Admin actions' },
];
const areaLabel = (name) => AREAS.find((a) => a.value === name)?.label || name;
const axisProps = { tick: { fill: CHART.axis, fontSize: 12 }, axisLine: false, tickLine: false };

export default function AdminActivity() {
  const [area, setArea] = useState('');
  const [page, setPage] = useState(1);
  const { data, meta, loading, error, reload } = useAsync(() => adminApi.activity({ action: area ? `${area}.` : '', page, limit: 25 }), [area, page]);
  const logs = data || [];
  const daily = (meta?.dailyActivity || []).map((d) => ({ ...d, label: formatDate(d.date, { year: undefined }) }));
  const maxArea = Math.max(...(meta?.byArea || []).map((a) => a.count), 1);

  return (
    <>
      <PageHeader title="Platform Activity" description="Audit log of important actions performed on the platform." />

      {meta && (
        <div className="mb-6 grid gap-6 xl:grid-cols-3">
          <div className="card p-5 sm:p-6 xl:col-span-2">
            <h2 className="text-base font-semibold">Daily activity</h2>
            <p className="mb-4 text-xs text-muted">Logged actions over the last 14 days</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={daily} margin={{ top: 4, right: 4, left: -16, bottom: 0 }} barCategoryGap="25%">
                  <CartesianGrid vertical={false} stroke={CHART.grid} />
                  <XAxis dataKey="label" {...axisProps} interval="preserveStartEnd" />
                  <YAxis {...axisProps} allowDecimals={false} />
                  <Tooltip cursor={{ fill: 'rgba(23,42,70,0.05)' }} content={<ChartTooltip formatter={(v) => v} />} />
                  <Bar dataKey="count" name="Actions" fill={CHART.primary} radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card p-5 sm:p-6">
            <h2 className="mb-4 text-base font-semibold">Activity by area</h2>
            <ul className="space-y-3">
              {meta.byArea.map((a) => (
                <li key={a.name}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{areaLabel(a.name)}</span>
                    <span className="font-semibold tabular-nums">{a.count}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-navy-50">
                    <div className="h-full rounded-full bg-navy-800" style={{ width: `${(a.count / maxArea) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="mb-4 flex justify-end">
        <FilterSelect
          value={area}
          onChange={(v) => {
            setArea(v);
            setPage(1);
          }}
          options={AREAS}
          placeholder="All areas"
        />
      </div>

      <div className="card overflow-hidden">
        {loading && !data ? (
          <TableSkeleton />
        ) : error ? (
          <div className="p-5">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : logs.length === 0 ? (
          <EmptyState icon={Activity} title="No activity recorded" />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>User</th>
                    <th>Action</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l._id}>
                      <td className="whitespace-nowrap text-muted">{formatDateTime(l.createdAt)}</td>
                      <td>
                        {l.user ? (
                          <Link to={`/admin/users/${l.user._id}`} className="hover:text-brand-700">
                            <span className="block font-medium">{l.user.name}</span>
                            <span className="text-xs text-muted">{l.user.email}</span>
                          </Link>
                        ) : (
                          <span className="text-muted">System</span>
                        )}
                      </td>
                      <td>
                        <span className="rounded-md bg-navy-50 px-2 py-1 font-mono text-xs font-semibold text-navy-800">{l.action}</span>
                      </td>
                      <td className="max-w-[300px] truncate text-muted">{l.details || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={meta?.page} pages={meta?.pages} onChange={setPage} />
          </>
        )}
      </div>
    </>
  );
}
