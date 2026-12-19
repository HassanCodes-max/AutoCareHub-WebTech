import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bell, Bot, CalendarDays, Fuel, Gauge, Palette, Pencil, Plus, Receipt, Settings2, Trash2, Wrench } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import StatCard from '../../components/ui/StatCard';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import VehicleImage from '../../features/vehicles/VehicleImage';
import MaintenanceTimeline from '../../features/maintenance/MaintenanceTimeline';
import ReminderItem from '../../features/reminders/ReminderItem';
import ReminderFormModal from '../../features/reminders/ReminderFormModal';
import ExpenseFormModal from '../../features/expenses/ExpenseFormModal';
import useAsync from '../../hooks/useAsync';
import { reminderApi, vehicleApi, getErrorMessage } from '../../services/api';
import { CATEGORY_COLORS } from '../../utils/constants';
import { formatCurrency, formatDate, formatKm, vehicleName } from '../../utils/format';

export default function VehicleDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => vehicleApi.get(id), [id]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);

  const vehicleOptions = useMemo(
    () => (data ? [{ value: data.vehicle._id, label: `${vehicleName(data.vehicle)} · ${data.vehicle.registrationNumber}` }] : []),
    [data]
  );

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { vehicle: v, recentRecords, reminders, expenseByCategory, stats } = data;
  const pending = reminders.filter((r) => r.status !== 'completed');
  const maxCategory = Math.max(...expenseByCategory.map((e) => e.total), 1);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await vehicleApi.remove(v._id);
      toast.success('Vehicle deleted.');
      navigate('/vehicles');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
    }
  };

  const toggleReminder = async (r) => {
    try {
      await reminderApi.setCompleted(r._id, !r.isCompleted);
      toast.success(r.isCompleted ? 'Reminder reopened.' : 'Reminder marked as completed.');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const specs = [
    { icon: Gauge, label: 'Current mileage', value: formatKm(v.currentMileage) },
    { icon: Fuel, label: 'Fuel type', value: v.fuelType },
    { icon: Settings2, label: 'Transmission', value: v.transmission },
    { icon: CalendarDays, label: 'Purchase date', value: formatDate(v.purchaseDate) },
    { icon: Palette, label: 'Colour', value: v.color || '—' },
  ];

  return (
    <>
      <PageHeader
        title={vehicleName(v)}
        description={`Registration ${v.registrationNumber}`}
        backTo="/vehicles"
        backLabel="All vehicles"
        actions={
          <>
            <Button to={`/assistant?vehicle=${v._id}`} variant="secondary" icon={Bot}>
              Ask AI
            </Button>
            <Button to={`/vehicles/${v._id}/edit`} variant="secondary" icon={Pencil}>
              Edit
            </Button>
            <Button variant="secondary" icon={Trash2} className="text-danger-600 hover:bg-danger-50" onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card overflow-hidden lg:col-span-1">
          <VehicleImage vehicle={v} className="h-52" />
          <div className="p-5">
            <div className="flex flex-wrap gap-2">
              <Badge tone="navy">{v.vehicleType}</Badge>
              <Badge>{v.year}</Badge>
            </div>
            <dl className="mt-4 divide-y divide-line">
              {specs.map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <dt className="flex items-center gap-2 text-muted">
                    <Icon className="h-4 w-4 text-slate-400" /> {label}
                  </dt>
                  <dd className="font-medium text-navy-900">{value}</dd>
                </div>
              ))}
            </dl>
            {v.notes && <p className="mt-3 rounded-lg bg-navy-50 p-3 text-sm text-ink/80">{v.notes}</p>}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Service records" value={stats.recordCount} icon={Wrench} accent="navy" hint={`Last: ${formatDate(stats.lastServiceDate)}`} />
            <StatCard label="Maintenance cost" value={formatCurrency(stats.maintenanceCost)} icon={Settings2} accent="green" />
            <StatCard label="All expenses" value={formatCurrency(stats.totalExpenses)} icon={Receipt} accent="blue" />
          </div>

          <div className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-semibold">Quick actions</h2>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <Button to={`/maintenance/new?vehicle=${v._id}`} icon={Wrench}>
                Log service
              </Button>
              <Button variant="secondary" icon={Receipt} onClick={() => setExpenseOpen(true)}>
                Add expense
              </Button>
              <Button variant="secondary" icon={Bell} onClick={() => setReminderOpen(true)}>
                Add reminder
              </Button>
            </div>
          </div>

          <div className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold">Pending reminders</h2>
              <Link to={`/reminders?vehicle=${v._id}`} className="text-sm font-medium text-brand-600 hover:text-brand-700">
                View all
              </Link>
            </div>
            {pending.length ? (
              <div className="space-y-3">
                {pending.map((r) => (
                  <ReminderItem key={r._id} reminder={r} onToggle={toggleReminder} compact showVehicle={false} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">No pending reminders for this vehicle.</p>
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="card p-5 sm:p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-base font-semibold">Maintenance history</h2>
            <Link to={`/maintenance?vehicle=${v._id}`} className="text-sm font-medium text-brand-600 hover:text-brand-700">
              Full history
            </Link>
          </div>
          {recentRecords.length ? (
            <div className="pl-3">
              <MaintenanceTimeline records={recentRecords} />
            </div>
          ) : (
            <EmptyState
              icon={Wrench}
              title="No service records yet"
              message="Log the first service for this vehicle."
              action={
                <Button to={`/maintenance/new?vehicle=${v._id}`} icon={Plus}>
                  Log service
                </Button>
              }
            />
          )}
        </div>

        <div className="card p-5 sm:p-6">
          <h2 className="text-base font-semibold">Spending by category</h2>
          {expenseByCategory.length ? (
            <ul className="mt-5 space-y-4">
              {expenseByCategory.map((e) => (
                <li key={e.category}>
                  <div className="mb-1.5 flex justify-between text-sm">
                    <span className="flex items-center gap-2 text-ink">
                      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: CATEGORY_COLORS[e.category] }} />
                      {e.category}
                    </span>
                    <span className="font-semibold tabular-nums text-navy-900">{formatCurrency(e.total)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-navy-50">
                    <div className="h-full rounded-full" style={{ width: `${(e.total / maxCategory) * 100}%`, background: CATEGORY_COLORS[e.category] }} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-muted">No expenses recorded yet.</p>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete vehicle?"
        confirmLabel="Delete vehicle"
        message={`${vehicleName(v)} and all of its maintenance records, expenses and reminders will be permanently deleted.`}
      />
      <ReminderFormModal open={reminderOpen} onClose={() => setReminderOpen(false)} onSaved={reload} vehicleOptions={vehicleOptions} defaultVehicle={v._id} />
      <ExpenseFormModal open={expenseOpen} onClose={() => setExpenseOpen(false)} onSaved={reload} vehicleOptions={vehicleOptions} defaultVehicle={v._id} />
    </>
  );
}
