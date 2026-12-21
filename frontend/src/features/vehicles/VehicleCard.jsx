import { Link } from 'react-router-dom';
import { AlertOctagon, Clock, Eye, Fuel, Gauge, Pencil, Settings2, Trash2, Wrench } from 'lucide-react';
import VehicleImage from './VehicleImage';
import Badge from '../../components/ui/Badge';
import { formatCurrency, formatDate, formatKm, vehicleName } from '../../utils/format';

export default function VehicleCard({ vehicle, onDelete }) {
  const s = vehicle.stats || {};
  return (
    <div className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-card-hover">
      <Link to={`/vehicles/${vehicle._id}`} className="relative block">
        <VehicleImage vehicle={vehicle} className="h-40" />
        <div className="absolute left-3 top-3 flex gap-2">
          <Badge tone="navy">{vehicle.vehicleType}</Badge>
        </div>
        {(s.overdueReminders > 0 || s.dueSoonReminders > 0) && (
          <div className="absolute right-3 top-3 flex gap-1.5">
            {s.overdueReminders > 0 && (
              <Badge tone="danger" icon={AlertOctagon} className="bg-surface">
                {s.overdueReminders} overdue
              </Badge>
            )}
            {s.dueSoonReminders > 0 && (
              <Badge tone="warning" icon={Clock} className="bg-surface">
                {s.dueSoonReminders} due soon
              </Badge>
            )}
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/vehicles/${vehicle._id}`} className="block truncate text-lg font-semibold text-heading hover:text-brand-700">
              {vehicleName(vehicle)}
            </Link>
            <p className="mt-0.5 font-mono text-xs font-semibold tracking-wider text-muted">{vehicle.registrationNumber}</p>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div className="flex items-center gap-2 text-muted">
            <Gauge className="h-4 w-4 shrink-0 text-slate-400" />
            <dd className="truncate font-medium text-ink">{formatKm(vehicle.currentMileage)}</dd>
          </div>
          <div className="flex items-center gap-2 text-muted">
            <Fuel className="h-4 w-4 shrink-0 text-slate-400" />
            <dd className="truncate font-medium text-ink">{vehicle.fuelType}</dd>
          </div>
          <div className="flex items-center gap-2 text-muted">
            <Settings2 className="h-4 w-4 shrink-0 text-slate-400" />
            <dd className="truncate font-medium text-ink">{vehicle.transmission}</dd>
          </div>
          <div className="flex items-center gap-2 text-muted">
            <Wrench className="h-4 w-4 shrink-0 text-slate-400" />
            <dd className="truncate font-medium text-ink">{s.recordCount || 0} services</dd>
          </div>
        </dl>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-navy-50 px-3 py-2.5 text-xs">
          <div>
            <p className="text-muted">Total spent</p>
            <p className="text-sm font-semibold text-heading">{formatCurrency(s.totalExpenses)}</p>
          </div>
          <div className="text-right">
            <p className="text-muted">Last service</p>
            <p className="text-sm font-semibold text-heading">{s.lastServiceDate ? formatDate(s.lastServiceDate) : 'None yet'}</p>
          </div>
        </div>

        <div className="mt-4 flex gap-2 pt-1">
          <Link to={`/vehicles/${vehicle._id}`} className="btn btn-secondary btn-sm flex-1">
            <Eye className="h-4 w-4" /> View
          </Link>
          <Link to={`/vehicles/${vehicle._id}/edit`} className="btn btn-secondary btn-sm flex-1">
            <Pencil className="h-4 w-4" /> Edit
          </Link>
          <button
            type="button"
            onClick={() => onDelete(vehicle)}
            className="btn btn-sm btn-icon border border-line bg-surface text-danger-600 hover:bg-danger-50"
            aria-label={`Delete ${vehicleName(vehicle)}`}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
