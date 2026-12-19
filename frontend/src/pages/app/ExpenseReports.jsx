import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CalendarRange, PieChart as PieIcon, Receipt, Table2, TrendingUp, Trophy, Wallet } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import ChartTooltip from '../../components/ui/ChartTooltip';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import { FilterSelect } from '../../components/ui/Controls';
import useAsync from '../../hooks/useAsync';
import useVehicles from '../../hooks/useVehicles';
import { expenseApi } from '../../services/api';
import { CATEGORY_COLORS, CHART } from '../../utils/constants';
import { formatCompactCurrency, formatCurrency, formatDate, monthName, vehicleName } from '../../utils/format';

const axisProps = { tick: { fill: CHART.axis, fontSize: 12 }, axisLine: false, tickLine: false };

function ChartCard({ title, subtitle, children, action }) {
  return (
    <div className="card p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export default function ExpenseReports() {
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [vehicle, setVehicle] = useState('');
  const [showTable, setShowTable] = useState(false);
  const { options: vehicleOptions } = useVehicles();
  const { data, loading, error, reload } = useAsync(() => expenseApi.summary({ year, vehicle }), [year, vehicle]);

  const yearOptions = (data?.availableYears || [Number(year)]).map(String);
  const monthly = (data?.monthly || []).map((m) => ({ ...m, label: monthName(m.month) }));
  const categories = (data?.byCategory || []).map((c) => ({ ...c, fill: CATEGORY_COLORS[c.category] }));

  return (
    <>
      <PageHeader
        title="Expense Reports"
        description="Monthly and yearly summaries calculated from your recorded expenses."
        actions={
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <FilterSelect value={vehicle} onChange={setVehicle} options={vehicleOptions} placeholder="All vehicles" label="Vehicle" />
            <select className="input sm:w-28" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Year">
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.count === 0 ? (
        <div className="card">
          <EmptyState icon={Receipt} title={`No expenses in ${data.year}`} message="Record expenses or choose another year to see reports." />
        </div>
      ) : (
        <div className={`space-y-6 transition-opacity ${loading ? 'opacity-60' : ''}`}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label={`Total in ${data.year}`} value={formatCurrency(data.total)} hint={`${data.count} transactions`} icon={Wallet} accent="green" />
            <StatCard label="This month" value={formatCurrency(data.thisMonthTotal)} icon={CalendarRange} accent="navy" />
            <StatCard label="Monthly average" value={formatCurrency(data.averageMonthly)} icon={TrendingUp} accent="blue" />
            <StatCard
              label="Highest category"
              value={data.highestCategory?.category || '—'}
              hint={data.highestCategory ? formatCurrency(data.highestCategory.total) : undefined}
              icon={Trophy}
              accent="amber"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-5">
            <div className="xl:col-span-3">
              <ChartCard
                title="Monthly expenses"
                subtitle={`January - December ${data.year}`}
                action={
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowTable(!showTable)}>
                    <Table2 className="h-4 w-4" /> {showTable ? 'Hide table' : 'Show table'}
                  </button>
                }
              >
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthly} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barCategoryGap="22%">
                      <CartesianGrid vertical={false} stroke={CHART.grid} />
                      <XAxis dataKey="label" {...axisProps} />
                      <YAxis {...axisProps} width={64} tickFormatter={formatCompactCurrency} />
                      <Tooltip cursor={{ fill: 'rgba(23,42,70,0.05)' }} content={<ChartTooltip />} />
                      <Bar dataKey="total" name="Expenses" fill={CHART.primary} radius={[4, 4, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                {showTable && (
                  <div className="table-wrap mt-4 rounded-lg border border-line">
                    <table className="table min-w-0">
                      <thead>
                        <tr>
                          <th>Month</th>
                          <th className="text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {monthly.map((m) => (
                          <tr key={m.month}>
                            <td>{m.label}</td>
                            <td className="text-right tabular-nums">{formatCurrency(m.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </ChartCard>
            </div>

            <div className="xl:col-span-2">
              <ChartCard title="Spending by category" subtitle={`Share of ${formatCurrency(data.total)}`}>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={categories} dataKey="total" nameKey="category" innerRadius="58%" outerRadius="90%" paddingAngle={1} stroke="#fff" strokeWidth={2}>
                        {categories.map((c) => (
                          <Cell key={c.category} fill={c.fill} />
                        ))}
                      </Pie>
                      <Tooltip content={<ChartTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="mt-4 space-y-2">
                  {categories.map((c) => (
                    <li key={c.category} className="flex items-center gap-2 text-sm">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: c.fill }} />
                      <span className="text-ink">{c.category}</span>
                      <span className="ml-auto tabular-nums text-muted">{((c.total / data.total) * 100).toFixed(1)}%</span>
                      <span className="w-28 text-right font-semibold tabular-nums text-navy-900">{formatCurrency(c.total)}</span>
                    </li>
                  ))}
                </ul>
              </ChartCard>
            </div>
          </div>

          <div className="grid gap-6 xl:grid-cols-5">
            <div className="xl:col-span-3">
              <ChartCard title="Vehicle comparison" subtitle={`Spending per vehicle in ${data.year}`}>
                {data.byVehicle.length ? (
                  <div style={{ height: Math.max(160, data.byVehicle.length * 56 + 60) }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.byVehicle} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }} barCategoryGap="28%">
                        <CartesianGrid horizontal={false} stroke={CHART.grid} />
                        <XAxis type="number" {...axisProps} tickFormatter={formatCompactCurrency} />
                        <YAxis type="category" dataKey="name" {...axisProps} width={120} />
                        <Tooltip cursor={{ fill: 'rgba(23,42,70,0.05)' }} content={<ChartTooltip />} />
                        <Legend
                          iconType="square"
                          iconSize={10}
                          wrapperStyle={{ fontSize: 12 }}
                          formatter={(value) => <span style={{ color: CHART.axis }}>{value}</span>}
                        />
                        <Bar dataKey="fuel" name="Fuel" stackId="v" fill={CATEGORY_COLORS.Fuel} stroke="#fff" strokeWidth={2} />
                        <Bar dataKey="maintenance" name="Maintenance & repairs" stackId="v" fill={CATEGORY_COLORS.Maintenance} stroke="#fff" strokeWidth={2} />
                        <Bar dataKey="other" name="Other costs" stackId="v" fill={CATEGORY_COLORS.Other} stroke="#fff" strokeWidth={2} radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="text-sm text-muted">No vehicle data for this period.</p>
                )}
              </ChartCard>
            </div>

            <div className="xl:col-span-2">
              <ChartCard title="Yearly summary" subtitle="Total expenses per year">
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.yearly} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke={CHART.grid} />
                      <XAxis dataKey="year" {...axisProps} />
                      <YAxis {...axisProps} width={64} tickFormatter={formatCompactCurrency} />
                      <Tooltip cursor={{ fill: 'rgba(23,42,70,0.05)' }} content={<ChartTooltip />} />
                      <Bar dataKey="total" name="Total" fill={CHART.navy} radius={[4, 4, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
            </div>
          </div>

          <ChartCard title="Recent transactions">
            <ul className="divide-y divide-line">
              {data.recent.map((e) => (
                <li key={e._id} className="flex items-center gap-3 py-3 text-sm">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ background: `${CATEGORY_COLORS[e.category]}1A` }}>
                    <PieIcon className="h-4 w-4" style={{ color: CATEGORY_COLORS[e.category] }} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-navy-900">{e.description || e.category}</p>
                    <p className="text-xs text-muted">
                      {e.category} · {vehicleName(e.vehicle)} · {formatDate(e.date)}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums text-navy-900">{formatCurrency(e.amount)}</span>
                </li>
              ))}
            </ul>
          </ChartCard>
        </div>
      )}
    </>
  );
}
