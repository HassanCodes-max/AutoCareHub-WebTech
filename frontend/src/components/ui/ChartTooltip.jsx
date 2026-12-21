import { formatCurrency } from '../../utils/format';

// Shared Recharts tooltip so every chart reads the same way.
export default function ChartTooltip({ active, payload, label, formatter = formatCurrency, labelFormatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-card-hover">
      {label !== undefined && label !== '' && (
        <p className="mb-1 font-semibold text-heading">{labelFormatter ? labelFormatter(label) : label}</p>
      )}
      {payload.map((p) => (
        <div key={p.dataKey || p.name} className="flex items-center gap-2 text-ink">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: p.payload?.fill || p.color || p.fill }} />
          <span className="text-muted">{p.name}</span>
          <span className="ml-auto pl-3 font-semibold tabular-nums">{formatter(p.value)}</span>
        </div>
      ))}
    </div>
  );
}
