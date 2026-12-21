import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import ConfirmDialog from '../ui/ConfirmDialog';
import { hasUnsavedChanges, releaseUnsavedChanges } from '../../hooks/useUnsavedChanges';

/**
 * True when the previous history entry belongs to this app. React Router stores an increasing
 * `idx` in history.state; 0 means this page was opened directly (typed URL, bookmark, external link).
 */
function hasInAppHistory() {
  return (window.history.state?.idx ?? 0) > 0;
}

export function useGoBack(fallback) {
  const navigate = useNavigate();
  return () => {
    releaseUnsavedChanges();
    if (hasInAppHistory()) navigate(-1);
    else navigate(fallback, { replace: true });
  };
}

/**
 * "Back" control: returns to the previous in-app page (keeping its filters and scroll state),
 * or to `fallback` when there is none, so it never leaves the site. Asks first if a form on the
 * page has unsaved changes.
 */
export default function BackButton({ fallback = '/dashboard', label = 'Back', variant = 'link', className = '' }) {
  const goBack = useGoBack(fallback);
  const [confirming, setConfirming] = useState(false);

  const onClick = () => (hasUnsavedChanges() ? setConfirming(true) : goBack());

  const styles =
    variant === 'button'
      ? 'btn btn-secondary'
      : 'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg py-1.5 pr-2 text-sm font-medium text-muted transition-colors hover:text-heading';

  return (
    <>
      <button type="button" onClick={onClick} className={`${styles} ${className}`} aria-label={variant === 'link' ? 'Go back' : undefined}>
        {variant === 'link' && <ArrowLeft className="h-4 w-4" aria-hidden="true" />}
        {label}
      </button>
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          goBack();
        }}
        title="Discard unsaved changes?"
        message="You have changes on this page that have not been saved. If you leave now, they will be lost."
        confirmLabel="Discard changes"
        tone="warning"
      />
    </>
  );
}
