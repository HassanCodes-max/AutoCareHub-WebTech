import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertOctagon, Bell, CalendarClock, CheckCircle2, Clock, Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatCard from '../../components/ui/StatCard';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import { FilterSelect, Tabs } from '../../components/ui/Controls';
import ReminderItem from '../../features/reminders/ReminderItem';
import ReminderFormModal from '../../features/reminders/ReminderFormModal';
import useAsync from '../../hooks/useAsync';
import useVehicles from '../../hooks/useVehicles';
import { reminderApi, getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/format';

export default function Reminders() {
  const [params, setParams] = useSearchParams();
  const vehicle = params.get('vehicle') || '';
  const [status, setStatus] = useState('active');
  const [modal, setModal] = useState({ open: false, reminder: null });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { options: vehicleOptions, vehicles } = useVehicles();
  const { data, meta, loading, error, reload } = useAsync(() => reminderApi.list({ vehicle }), [vehicle]);
  const counts = meta?.counts || { overdue: 0, due_soon: 0, upcoming: 0, completed: 0 };
  const all = data || [];
  const shown = status === 'active' ? all.filter((r) => r.status !== 'completed') : status ? all.filter((r) => r.status === status) : all;

  const setVehicle = (value) => setParams(value ? { vehicle: value } : {}, { replace: true });

  const toggle = async (r) => {
    try {
      await reminderApi.setCompleted(r._id, !r.isCompleted);
      toast.success(r.isCompleted ? 'Reminder reopened.' : 'Nice! Reminder marked as completed.');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  // Snooze: push the due date one week past today or the current due date (whichever is later).
  const snooze = async (r) => {
    const today = new Date();
    const base = new Date(Math.max(new Date(r.dueDate).getTime(), Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())));
    base.setUTCDate(base.getUTCDate() + 7);
    const dueDate = base.toISOString().slice(0, 10);
    try {
      await reminderApi.update(r._id, { dueDate });
      toast.success(`Snoozed: now due ${formatDate(dueDate)}.`);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await reminderApi.remove(toDelete._id);
      toast.success('Reminder deleted.');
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
        title="Maintenance Reminders"
        description="Date and mileage-based reminders. Status updates automatically from your vehicles' current mileage."
        actions={
          <Button icon={Plus} onClick={() => setModal({ open: true, reminder: null })} disabled={!vehicles.length}>
            New reminder
          </Button>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Overdue" value={counts.overdue} icon={AlertOctagon} accent="red" loading={loading} />
        <StatCard label="Due soon" value={counts.due_soon} hint="Within 14 days or 500 km" icon={Clock} accent="amber" loading={loading} />
        <StatCard label="Upcoming" value={counts.upcoming} icon={CalendarClock} accent="blue" loading={loading} />
        <StatCard label="Completed" value={counts.completed} icon={CheckCircle2} accent="green" loading={loading} />
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Tabs
          value={status}
          onChange={setStatus}
          tabs={[
            { value: 'active', label: 'Active', count: counts.overdue + counts.due_soon + counts.upcoming },
            { value: 'overdue', label: 'Overdue', count: counts.overdue },
            { value: 'due_soon', label: 'Due soon', count: counts.due_soon },
            { value: 'upcoming', label: 'Upcoming', count: counts.upcoming },
            { value: 'completed', label: 'Completed', count: counts.completed },
            { value: '', label: 'All' },
          ]}
        />
        <FilterSelect value={vehicle} onChange={setVehicle} options={vehicleOptions} placeholder="All vehicles" />
      </div>

      {loading ? (
        <div className="card">
          <TableSkeleton rows={4} />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : shown.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Bell}
            title={all.length ? 'Nothing in this view' : 'No reminders yet'}
            message={
              all.length
                ? 'Try another status tab.'
                : 'Create a reminder, or add a next service date to a maintenance record to create one automatically.'
            }
            action={
              !all.length &&
              vehicles.length > 0 && (
                <Button icon={Plus} onClick={() => setModal({ open: true, reminder: null })}>
                  New reminder
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="space-y-3">
          {shown.map((r) => (
            <ReminderItem
              key={r._id}
              reminder={r}
              onToggle={toggle}
              onSnooze={snooze}
              onEdit={(rem) => setModal({ open: true, reminder: rem })}
              onDelete={setToDelete}
            />
          ))}
        </div>
      )}

      <ReminderFormModal
        open={modal.open}
        reminder={modal.reminder}
        onClose={() => setModal({ open: false, reminder: null })}
        onSaved={reload}
        vehicleOptions={vehicleOptions}
        defaultVehicle={vehicle}
      />
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete reminder?"
        message={toDelete && `"${toDelete.title}" will be permanently deleted.`}
      />
    </>
  );
}
