import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Car, Gauge } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Badge from '../../components/ui/Badge';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import { FilterSelect, Pagination, SearchInput } from '../../components/ui/Controls';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import { adminApi } from '../../services/api';
import { FUEL_TYPES, VEHICLE_TYPES } from '../../utils/constants';
import { formatCurrency, formatDate, formatKm, formatNumber, vehicleName } from '../../utils/format';

export default function AdminVehicles() {
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [fuel, setFuel] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(query);
  const { data, meta, loading, error, reload } = useAsync(() => adminApi.vehicles({ q, type, fuel, page }), [q, type, fuel, page]);
  const vehicles = data || [];
  const summary = meta?.summary;

  const filter = (setter) => (v) => {
    setter(v);
    setPage(1);
  };

  return (
    <>
      <PageHeader title="Platform Overview" description="All vehicles registered on AutoCare Hub (read-only)." />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <StatCard label="Total vehicles" value={formatNumber(summary?.count)} icon={Car} accent="navy" loading={!summary} />
        <StatCard label="Average mileage" value={formatKm(summary?.avgMileage)} icon={Gauge} accent="green" loading={!summary} />
        <StatCard label="Average model year" value={summary?.avgYear || '—'} icon={CalendarDays} accent="blue" loading={!summary} />
      </div>

      <div className="card mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr]">
          <SearchInput value={query} onChange={filter(setQuery)} placeholder="Search make, model or registration" />
          <FilterSelect value={type} onChange={filter(setType)} options={VEHICLE_TYPES} placeholder="All types" className="sm:w-full" />
          <FilterSelect value={fuel} onChange={filter(setFuel)} options={FUEL_TYPES} placeholder="All fuel types" className="sm:w-full" />
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading && !data ? (
          <TableSkeleton />
        ) : error ? (
          <div className="p-5">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : vehicles.length === 0 ? (
          <EmptyState icon={Car} title="No vehicles found" />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Vehicle</th>
                    <th>Owner</th>
                    <th>Type</th>
                    <th>Mileage</th>
                    <th>Services</th>
                    <th className="text-right">Maintenance cost</th>
                    <th>Added</th>
                  </tr>
                </thead>
                <tbody>
                  {vehicles.map((v) => (
                    <tr key={v._id}>
                      <td>
                        <p className="font-medium text-navy-900">{vehicleName(v)}</p>
                        <p className="font-mono text-xs text-muted">{v.registrationNumber}</p>
                      </td>
                      <td>
                        {v.owner ? (
                          <Link to={`/admin/users/${v.owner._id}`} className="hover:text-brand-700">
                            <span className="block">{v.owner.name}</span>
                            <span className="text-xs text-muted">{v.owner.email}</span>
                          </Link>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <Badge>{v.vehicleType}</Badge>
                        <p className="mt-1 text-xs text-muted">{v.fuelType}</p>
                      </td>
                      <td className="whitespace-nowrap tabular-nums">{formatKm(v.currentMileage)}</td>
                      <td className="tabular-nums">{v.recordCount}</td>
                      <td className="whitespace-nowrap text-right tabular-nums">{formatCurrency(v.maintenanceCost)}</td>
                      <td className="whitespace-nowrap">{formatDate(v.createdAt)}</td>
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
