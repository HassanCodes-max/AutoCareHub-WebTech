import { AlertOctagon, CheckCircle2, Clock, CalendarClock } from 'lucide-react';
import { REMINDER_STATUS } from '../../utils/constants';

const TONES = {
  neutral: 'bg-navy-50 text-navy-700 ring-navy-100',
  success: 'bg-brand-50 text-brand-700 ring-brand-200',
  warning: 'bg-warning-50 text-warning-700 ring-warning-100',
  danger: 'bg-danger-50 text-danger-700 ring-danger-100',
  info: 'bg-info-50 text-info-700 ring-info-100',
  navy: 'bg-navy-900 text-white ring-navy-900',
};

export default function Badge({ tone = 'neutral', icon: Icon, children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONES[tone]} ${className}`}
    >
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {children}
    </span>
  );
}

const STATUS_ICONS = { overdue: AlertOctagon, due_soon: Clock, upcoming: CalendarClock, completed: CheckCircle2 };

// Status is always shown with an icon and a label, never colour alone.
export function StatusBadge({ status }) {
  const cfg = REMINDER_STATUS[status] || REMINDER_STATUS.upcoming;
  return (
    <Badge tone={cfg.tone} icon={STATUS_ICONS[status]}>
      {cfg.label}
    </Badge>
  );
}
