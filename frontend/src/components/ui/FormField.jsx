import { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export function Field({ label, error, hint, required, children, className = '', htmlFor, messageId }) {
  return (
    <div className={className}>
      {label && (
        <label className="label" htmlFor={htmlFor}>
          {label}
          {required && (
            <span className="ml-0.5 text-danger-500" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p id={messageId} className="mt-1 flex items-start gap-1 text-xs font-medium text-danger-600" role="alert">
          <span aria-hidden="true">⚠</span>
          {error}
        </p>
      ) : (
        hint && (
          <p id={messageId} className="mt-1 text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

/** Text input with a persistent label, inline error/hint, and an optional trailing control. */
export function Input({ label, error, hint, required, className = '', end, ...props }) {
  const id = useId();
  const messageId = `${id}-msg`;
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className} htmlFor={id} messageId={messageId}>
      <div className="relative">
        <input
          id={id}
          className={`input ${error ? 'input-error' : ''} ${end ? 'pr-11' : ''}`}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error || hint ? messageId : undefined}
          {...props}
        />
        {end && <div className="absolute inset-y-0 right-1 flex items-center">{end}</div>}
      </div>
    </Field>
  );
}

/** Password field with an accessible show/hide toggle. */
export function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      end={
        <button
          type="button"
          className="rounded-md p-2 text-muted transition-colors hover:text-heading"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
    />
  );
}

/** Moves keyboard focus to the first invalid field of a form after errors render. */
export function focusFirstError(form) {
  setTimeout(() => form?.querySelector('[aria-invalid="true"]')?.focus(), 0);
}

export function Select({ label, error, hint, required, options = [], placeholder, className = '', ...props }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className} htmlFor={id}>
      <select id={id} className={`input pr-8 ${error ? 'input-error' : ''}`} required={required} aria-invalid={Boolean(error)} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((opt) =>
          typeof opt === 'string' ? (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ) : (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          )
        )}
      </select>
    </Field>
  );
}

export function Textarea({ label, error, hint, required, className = '', rows = 3, ...props }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className} htmlFor={id}>
      <textarea id={id} rows={rows} className={`input ${error ? 'input-error' : ''}`} required={required} {...props} />
    </Field>
  );
}
