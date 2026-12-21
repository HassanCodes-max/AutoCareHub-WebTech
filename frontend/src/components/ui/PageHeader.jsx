import BackButton from '../navigation/BackButton';

/**
 * Page title block. `backTo` adds a Back control: it returns to the previous in-app page and
 * uses `backTo` only when the page was opened directly (no in-app history).
 */
export default function PageHeader({ title, description, actions, backTo }) {
  return (
    <div className="mb-6">
      {backTo && (
        <div className="mb-2">
          <BackButton fallback={backTo} />
        </div>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}
