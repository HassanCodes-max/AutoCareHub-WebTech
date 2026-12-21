import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BarChart3, Link2, Pencil, Plus, Receipt, Trash2, X } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatCard from '../../components/ui/StatCard';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import { FilterSelect, SearchInput } from '../../components/ui/Controls';
import ExpenseFormModal from '../../features/expenses/ExpenseFormModal';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import useVehicles from '../../hooks/useVehicles';
import { expenseApi, getErrorMessage } from '../../services/api';
import { CATEGORY_COLORS, EXPENSE_CATEGORIES } from '../../utils/constants';
import { formatCurrency, formatDate, vehicleName } from '../../utils/format';

export default function Expenses() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState({ open: false, expense: null });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const q = useDebounce(query);

  const filters = {
    vehicle: params.get('vehicle') || '',
    category: params.get('category') || '',
    from: params.get('from') || '',
    to: params.get('to') || '',
  };
  const setFilter = (key) => (value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };
  const hasFilters = Object.values(filters).some(Boolean) || q;

  const { options: vehicleOptions, vehicles } = useVehicles();
  const { data, meta, loading, error, reload } = useAsync(
    () => expenseApi.list({ ...filters, q }),
    [filters.vehicle, filters.category, filters.from, filters.to, q]
  );
  const expenses = data || [];

  const byCategory = expenses.reduce((acc, e) => ({ ...acc, [e.category]: (acc[e.category] || 0) + e.amount }), {});
  const topCategory = Object.entries(byCategory).sort((a, b) => b[1] - a[1])[0];
  const average = expenses.length ? (meta?.total || 0) / expenses.length : 0;

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await expenseApi.remove(toDelete._id);
      toast.success('Expense deleted.');
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Expense Tracking"
        description="Fuel, insurance, registration and every other vehicle cost."
        actions={
          <>
            <Button to="/expenses/reports" variant="secondary" icon={BarChart3}>
              Reports
            </Button>
            <Button icon={Plus} onClick={() => setModal({ open: true, expense: null })} disabled={!vehicles.length}>
              Add expense
            </Button>
          </>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label={hasFilters ? 'Total (filtered)' : 'Total expenses'} value={formatCurrency(meta?.total)} icon={Receipt} accent="green" loading={loading} />
        <StatCard label="Transactions" value={meta?.count ?? 0} hint={`Average ${formatCurrency(average)}`} icon={BarChart3} accent="navy" loading={loading} />
        <StatCard
          label="Highest category"
          value={topCategory ? topCategory[0] : '—'}
          hint={topCategory ? formatCurrency(topCategory[1]) : undefined}
          icon={BarChart3}
          accent="blue"
          loading={loading}
        />
      </div>

      <div className="card mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_auto_auto]">
          <SearchInput value={query} onChange={setQuery} placeholder="Search description" />
          <FilterSelect value={filters.vehicle} onChange={setFilter('vehicle')} options={vehicleOptions} placeholder="All vehicles" className="sm:w-full" />
          <FilterSelect value={filters.category} onChange={setFilter('category')} options={EXPENSE_CATEGORIES} placeholder="All categories" className="sm:w-full" />
          <div className="flex items-center gap-2">
            <input type="date" className="input" value={filters.from} onChange={(e) => setFilter('from')(e.target.value)} aria-label="From date" />
            <span className="text-muted">–</span>
            <input type="date" className="input" value={filters.to} onChange={(e) => setFilter('to')(e.target.value)} aria-label="To date" />
          </div>
          {hasFilters && (
            <Button
              variant="ghost"
              icon={X}
              onClick={() => {
                setQuery('');
                setParams({}, { replace: true });
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <div className="p-5">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : expenses.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title={hasFilters ? 'No expenses match these filters' : 'No expenses yet'}
            message={vehicles.length ? 'Add fuel, insurance and other costs to see where your money goes.' : 'Add a vehicle before recording expenses.'}
            action={
              vehicles.length ? (
                !hasFilters && (
                  <Button icon={Plus} onClick={() => setModal({ open: true, expense: null })}>
                    Add expense
                  </Button>
                )
              ) : (
                <Button to="/vehicles/new" icon={Plus}>
                  Add vehicle
                </Button>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Vehicle</th>
                  <th className="text-right">Amount</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((e) => (
                  <tr key={e._id}>
                    <td className="whitespace-nowrap">{formatDate(e.date)}</td>
                    <td>
                      <span className="inline-flex items-center gap-2 font-medium">
                        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: CATEGORY_COLORS[e.category] }} />
                        {e.category}
                      </span>
                    </td>
                    <td className="max-w-[260px]">
                      <span className="block truncate">{e.description || '—'}</span>
                      {e.maintenanceRecord && (
                        <Link to={`/maintenance/${e.maintenanceRecord}/edit`} className="mt-0.5 inline-flex items-center gap-1 text-xs text-brand-700 hover:underline">
                          <Link2 className="h-3 w-3" /> From service record
                        </Link>
                      )}
                    </td>
                    <td className="whitespace-nowrap">{e.vehicle ? vehicleName(e.vehicle) : '—'}</td>
                    <td className="whitespace-nowrap text-right font-semibold tabular-nums">{formatCurrency(e.amount)}</td>
                    <td>
                      {e.maintenanceRecord ? (
                        <p className="text-right text-xs text-muted">Managed by record</p>
                      ) : (
                        <div className="flex justify-end gap-1.5">
                          <button type="button" onClick={() => setModal({ open: true, expense: e })} className="btn btn-secondary btn-sm btn-icon" aria-label="Edit expense">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setToDelete(e)}
                            className="btn btn-sm btn-icon border border-line bg-surface text-danger-600 hover:bg-danger-50"
                            aria-label="Delete expense"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ExpenseFormModal
        open={modal.open}
        expense={modal.expense}
        onClose={() => setModal({ open: false, expense: null })}
        onSaved={reload}
        vehicleOptions={vehicleOptions}
        defaultVehicle={filters.vehicle}
      />
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete expense?"
        message={toDelete && `${toDelete.category} expense of ${formatCurrency(toDelete.amount)} on ${formatDate(toDelete.date)} will be deleted.`}
      />
    </>
  );
}
