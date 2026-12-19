const ACCENTS = {
  green: 'bg-brand-50 text-brand-600',
  navy: 'bg-navy-100 text-navy-800',
  blue: 'bg-info-50 text-info-700',
  amber: 'bg-warning-50 text-warning-700',
  red: 'bg-danger-50 text-danger-600',
};

export default function StatCard({ label, value, icon: Icon, accent = 'green', hint, loading }) {
  return (
    <div className="card flex items-start gap-4 p-5">
      {Icon && (
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${ACCENTS[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted">{label}</p>
        {loading ? (
          <div className="mt-2 h-7 w-24 animate-pulse rounded bg-navy-50" />
        ) : (
          <p className="mt-1 truncate text-2xl font-bold tracking-tight text-navy-900">{value}</p>
        )}
        {hint && !loading && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      </div>
    </div>
  );
}
