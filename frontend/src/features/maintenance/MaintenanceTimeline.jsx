import { Link } from 'react-router-dom';
import { Battery, CircleDot, Cog, Disc3, Droplets, SearchCheck, Wind, Wrench } from 'lucide-react';
import { formatCurrency, formatDate, formatKm, vehicleName } from '../../utils/format';

export const SERVICE_ICONS = {
  'Oil Change': Droplets,
  'Engine Repair': Cog,
  'Brake Service': Disc3,
  'Tire Replacement': CircleDot,
  'Battery Replacement': Battery,
  'Air Filter Replacement': Wind,
  'General Inspection': SearchCheck,
  'Other Repair': Wrench,
};

export default function MaintenanceTimeline({ records, showVehicle = false }) {
  return (
    <ol className="relative space-y-6 border-l-2 border-line pl-6">
      {records.map((r) => {
        const Icon = SERVICE_ICONS[r.serviceType] || Wrench;
        return (
          <li key={r._id} className="relative">
            <span className="absolute -left-[37px] flex h-7 w-7 items-center justify-center rounded-full bg-white text-brand-600 ring-2 ring-brand-200">
              <Icon className="h-3.5 w-3.5" />
            </span>
            <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <Link to={`/maintenance/${r._id}/edit`} className="font-semibold text-navy-900 hover:text-brand-700">
                  {r.serviceType}
                </Link>
                <p className="text-xs text-muted">
                  {formatDate(r.serviceDate)} · {formatKm(r.mileageAtService)}
                  {r.workshopName && ` · ${r.workshopName}`}
                  {showVehicle && r.vehicle && ` · ${vehicleName(r.vehicle)}`}
                </p>
                {r.description && <p className="mt-1.5 text-sm text-ink/80">{r.description}</p>}
                {r.partsReplaced?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {r.partsReplaced.map((p) => (
                      <span key={p} className="rounded-md bg-navy-50 px-2 py-0.5 text-xs text-navy-700">
                        {p}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <p className="shrink-0 text-sm font-semibold text-navy-900 tabular-nums">{formatCurrency(r.totalCost)}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
