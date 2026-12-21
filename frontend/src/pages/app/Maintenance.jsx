import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { List, Pencil, Plus, Rows3, Trash2, Wrench, X } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import { FilterSelect, SearchInput, Tabs } from '../../components/ui/Controls';
import MaintenanceTimeline, { SERVICE_ICONS } from '../../features/maintenance/MaintenanceTimeline';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import useVehicles from '../../hooks/useVehicles';
import { maintenanceApi, getErrorMessage } from '../../services/api';
import { SERVICE_TYPES } from '../../utils/constants';
import { formatCurrency, formatDate, formatKm, vehicleName } from '../../utils/format';

export default function Maintenance() {
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState('table');
  const [query, setQuery] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const q = useDebounce(query);

  const filters = {
    vehicle: params.get('vehicle') || '',
    serviceType: params.get('serviceType') || '',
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
    () => maintenanceApi.list({ ...filters, q }),
    [filters.vehicle, filters.serviceType, filters.from, filters.to, q]
  );
  const records = data || [];

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await maintenanceApi.remove(toDelete._id);
      toast.success('Maintenance record deleted.');
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const newLink = filters.vehicle ? `/maintenance/new?vehicle=${filters.vehicle}` : '/maintenance/new';

  return (
    <>
      <PageHeader
        title="Maintenance Records"
        description="Service history for all of your vehicles."
        actions={
          <Button to={newLink} icon={Plus} disabled={!vehicles.length}>
            Add record
          </Button>
        }
      />

      <div className="card mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_auto_auto]">
          <SearchInput value={query} onChange={setQuery} placeholder="Search description, workshop or parts" />
          <FilterSelect value={filters.vehicle} onChange={setFilter('vehicle')} options={vehicleOptions} placeholder="All vehicles" className="sm:w-full" />
          <FilterSelect value={filters.serviceType} onChange={setFilter('serviceType')} options={SERVICE_TYPES} placeholder="All service types" className="sm:w-full" />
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

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          {meta ? (
            <>
              <span className="font-semibold text-ink">{meta.count}</span> records ·{' '}
              <span className="font-semibold text-ink">{formatCurrency(meta.totalCost)}</span> total
            </>
          ) : (
            ' '
          )}
        </p>
        <Tabs
          value={view}
          onChange={setView}
          tabs={[
            { value: 'table', label: <><Rows3 className="h-4 w-4" /> Table</> },
            { value: 'timeline', label: <><List className="h-4 w-4" /> Timeline</> },
          ]}
        />
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <TableSkeleton />
        ) : error ? (
          <div className="p-5">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : records.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title={hasFilters ? 'No records match these filters' : 'No maintenance records yet'}
            message={
              vehicles.length
                ? hasFilters
                  ? 'Try changing or clearing the filters.'
                  : 'Log your first service to start building the history.'
                : 'Add a vehicle first, then log its services here.'
            }
            action={
              vehicles.length ? (
                !hasFilters && (
                  <Button to={newLink} icon={Plus}>
                    Add record
                  </Button>
                )
              ) : (
                <Button to="/vehicles/new" icon={Plus}>
                  Add vehicle
                </Button>
              )
            }
          />
        ) : view === 'timeline' ? (
          <div className="p-6 pl-9">
            <MaintenanceTimeline records={records} showVehicle />
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Vehicle</th>
                  <th>Date</th>
                  <th>Mileage</th>
                  <th>Workshop</th>
                  <th className="text-right">Cost</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => {
                  const Icon = SERVICE_ICONS[r.serviceType] || Wrench;
                  return (
                    <tr key={r._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium text-heading">{r.serviceType}</p>
                            {r.description && <p className="max-w-[240px] truncate text-xs text-muted">{r.description}</p>}
                          </div>
                        </div>
                      </td>
                      <td>
                        {r.vehicle ? (
                          <Link to={`/vehicles/${r.vehicle._id}`} className="hover:text-brand-700">
                            <span className="block font-medium">{vehicleName(r.vehicle)}</span>
                            <span className="text-xs text-muted">{r.vehicle.registrationNumber}</span>
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="whitespace-nowrap">{formatDate(r.serviceDate)}</td>
                      <td className="whitespace-nowrap tabular-nums">{formatKm(r.mileageAtService)}</td>
                      <td className="max-w-[180px] truncate">{r.workshopName || '—'}</td>
                      <td className="whitespace-nowrap text-right font-semibold tabular-nums">{formatCurrency(r.totalCost)}</td>
                      <td>
                        <div className="flex justify-end gap-1.5">
                          <Link to={`/maintenance/${r._id}/edit`} className="btn btn-secondary btn-sm btn-icon" aria-label="Edit record">
                            <Pencil className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setToDelete(r)}
                            className="btn btn-sm btn-icon border border-line bg-surface text-danger-600 hover:bg-danger-50"
                            aria-label="Delete record"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete maintenance record?"
        message={
          toDelete &&
          `The ${toDelete.serviceType} record from ${formatDate(toDelete.serviceDate)} will be deleted, together with its linked expense and any pending follow-up reminder.`
        }
      />
    </>
  );
}
