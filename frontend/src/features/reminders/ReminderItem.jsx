import { AlarmClock, CalendarDays, Check, Gauge, MailCheck, MailWarning, MailX, Pencil, RotateCcw, Trash2 } from 'lucide-react';
import { StatusBadge } from '../../components/ui/Badge';
import { formatDate, formatKm, formatNumber, relativeDays, vehicleName } from '../../utils/format';

const BORDER = {
  overdue: 'border-l-danger-500',
  due_soon: 'border-l-warning-500',
  upcoming: 'border-l-info-500',
  completed: 'border-l-brand-500',
};

export function dueSummary(r) {
  const parts = [];
  if (r.status !== 'completed') {
    if (r.daysLeft !== null && r.daysLeft !== undefined) parts.push(relativeDays(r.daysLeft));
    if (r.kmLeft !== null && r.kmLeft !== undefined) {
      parts.push(r.kmLeft > 0 ? `${formatNumber(r.kmLeft)} km to go` : `${formatNumber(Math.abs(r.kmLeft))} km past due`);
    }
  }
  return parts.join(' · ');
}

// Short, honest description of the email side of a reminder.
function EmailStatus({ r }) {
  if (r.status === 'completed') return null;
  if (r.emailEnabled === false) {
    return (
      <span className="inline-flex items-center gap-1" title="Email reminders are off for this reminder">
        <MailX className="h-3.5 w-3.5" /> Email off
      </span>
    );
  }
  const e = r.email || {};
  if (e.lastStatus === 'failed') {
    return (
      <span className="inline-flex items-center gap-1 text-warning-700" title={e.lastError || ''}>
        <MailWarning className="h-3.5 w-3.5" /> Email not delivered yet
      </span>
    );
  }
  if (e.lastStatus === 'sent' && e.lastSentAt) {
    return (
      <span className="inline-flex items-center gap-1">
        <MailCheck className="h-3.5 w-3.5 text-brand-600" /> Emailed {formatDate(e.lastSentAt)}
      </span>
    );
  }
  return null;
}

export default function ReminderItem({ reminder: r, onToggle, onEdit, onDelete, onSnooze, compact = false, showVehicle = true }) {
  return (
    <div className={`flex flex-col gap-3 rounded-xl border border-line border-l-4 bg-surface p-4 sm:flex-row sm:items-center ${BORDER[r.status]}`}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className={`font-semibold ${r.status === 'completed' ? 'text-muted line-through' : 'text-heading'}`}>{r.title}</p>
          <StatusBadge status={r.status} />
        </div>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
          {showVehicle && r.vehicle && <span>{vehicleName(r.vehicle)}</span>}
          {r.dueDate && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5" /> {formatDate(r.dueDate)}
            </span>
          )}
          {r.dueMileage != null && (
            <span className="inline-flex items-center gap-1">
              <Gauge className="h-3.5 w-3.5" /> {formatKm(r.dueMileage)}
            </span>
          )}
          {dueSummary(r) && <span className="font-medium text-ink">{dueSummary(r)}</span>}
          {r.status === 'completed' && r.completedAt && <span>Completed {formatDate(r.completedAt)}</span>}
          {!compact && <EmailStatus r={r} />}
        </div>
        {!compact && r.description && <p className="mt-1.5 text-sm text-ink/80">{r.description}</p>}
      </div>
      {onToggle && (
        <div className="flex shrink-0 gap-1.5">
          <button
            type="button"
            onClick={() => onToggle(r)}
            className={`btn btn-sm ${r.isCompleted ? 'btn-secondary' : 'btn-primary'}`}
            title={r.isCompleted ? 'Reopen reminder' : 'Mark as completed'}
          >
            {r.isCompleted ? <RotateCcw className="h-4 w-4" /> : <Check className="h-4 w-4" />}
            {r.isCompleted ? 'Reopen' : 'Done'}
          </button>
          {onSnooze && !r.isCompleted && r.dueDate && (
            <button
              type="button"
              onClick={() => onSnooze(r)}
              className="btn btn-secondary btn-sm btn-icon"
              aria-label="Snooze: move the due date one week later"
              title="Snooze 1 week"
            >
              <AlarmClock className="h-4 w-4" />
            </button>
          )}
          {onEdit && (
            <button type="button" onClick={() => onEdit(r)} className="btn btn-secondary btn-sm btn-icon" aria-label="Edit reminder">
              <Pencil className="h-4 w-4" />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(r)}
              className="btn btn-sm btn-icon border border-line bg-surface text-danger-600 hover:bg-danger-50"
              aria-label="Delete reminder"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
