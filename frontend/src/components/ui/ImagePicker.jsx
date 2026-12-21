import { useEffect, useId, useRef, useState } from 'react';
import { ImagePlus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import Button from './Button';
import ConfirmDialog from './ConfirmDialog';

const ALLOWED = ['image/png', 'image/jpeg', 'image/webp'];
const EXTENSIONS = /\.(png|jpe?g|webp)$/i;

/** Client-side checks (the server re-validates the actual file bytes). */
export function checkImageFile(file, maxMb) {
  if (!file) return 'No file selected.';
  const typeOk = ALLOWED.includes(file.type) || (!file.type && EXTENSIONS.test(file.name));
  if (!typeOk) return 'Please choose a PNG, JPG or WebP image.';
  if (file.size > maxMb * 1024 * 1024) return `This image is ${(file.size / 1048576).toFixed(1)} MB. The maximum is ${maxMb} MB.`;
  return '';
}

/**
 * Shrinks large photos before upload (keeps the aspect ratio) so uploads are faster and use
 * less storage. PNG stays PNG to keep transparency (logos); other images become JPEG.
 * Falls back to the original file if the browser cannot decode it.
 */
async function downscale(file, maxDimension) {
  if (!maxDimension || typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 1024 * 1024) {
      bitmap.close?.();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.88));
    if (!blob || blob.size >= file.size) return file;
    const name = file.name.replace(/\.[^.]+$/, '') + (type === 'image/png' ? '.png' : '.jpg');
    return new File([blob], name, { type });
  } catch {
    return file;
  }
}

/**
 * Image selection with the browser's native file picker. Only the file the user chooses is
 * read; nothing else on the device is accessed, and cancelling the picker changes nothing.
 *
 * Immediate mode (onUpload/onRemove): Save uploads right away with a progress bar.
 * Deferred mode (deferred + onChange): the parent form uploads when it is saved.
 */
export default function ImagePicker({
  label,
  currentUrl,
  fallback,
  alt = '',
  shape = 'rect',
  fit = 'cover',
  previewClass = 'h-44',
  maxMb = 5,
  maxDimension = 1600,
  hint,
  onUpload,
  onRemove,
  removeLabel = 'Remove photo',
  removeConfirm = 'The photo will be removed.',
  deferred = false,
  onChange,
  disabled = false,
}) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [pending, setPending] = useState(null); // { file, url }
  const [removed, setRemoved] = useState(false); // deferred mode only
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [brokenUrl, setBrokenUrl] = useState('');

  useEffect(() => () => pending && URL.revokeObjectURL(pending.url), [pending]);

  const shown = pending?.url || (!removed && currentUrl && brokenUrl !== currentUrl ? currentUrl : '');

  const choose = () => inputRef.current?.click();

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allows picking the same file again later
    if (!file) return; // user cancelled the picker
    const problem = checkImageFile(file, maxMb);
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    const prepared = await downscale(file, maxDimension);
    const next = { file: prepared, url: URL.createObjectURL(prepared) };
    setPending(next);
    setRemoved(false);
    if (deferred) onChange?.({ file: prepared, remove: false });
  };

  const cancel = () => {
    setPending(null);
    setError('');
    if (deferred) onChange?.({ file: null, remove: removed });
  };

  const save = async () => {
    if (!pending) return;
    setBusy(true);
    setProgress(0);
    setError('');
    try {
      await onUpload(pending.file, setProgress);
      setPending(null);
    } catch (err) {
      // The previous image stays in place when an upload fails.
      setError(err?.userMessage || err?.response?.data?.message || 'Upload failed. Check your connection and try again.');
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const remove = async () => {
    setConfirmRemove(false);
    if (deferred) {
      setPending(null);
      setRemoved(true);
      onChange?.({ file: null, remove: true });
      return;
    }
    setBusy(true);
    try {
      await onRemove();
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not remove the image. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const undoRemove = () => {
    setRemoved(false);
    onChange?.({ file: null, remove: false });
  };

  const imgClass = `${fit === 'contain' ? 'object-contain' : 'object-cover'}`;
  const preview =
    shape === 'circle' ? (
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full bg-navy-50 ring-4 ring-surface">
        {shown ? <img src={shown} alt={alt} className={`h-full w-full ${imgClass}`} onError={() => setBrokenUrl(currentUrl)} /> : fallback}
      </div>
    ) : (
      <div className={`w-full overflow-hidden rounded-xl border border-line bg-navy-50 ${previewClass}`}>
        {shown ? (
          <img src={shown} alt={alt} className={`h-full w-full ${imgClass} ${fit === 'contain' ? 'p-4' : ''}`} onError={() => setBrokenUrl(currentUrl)} />
        ) : (
          fallback
        )}
      </div>
    );

  const hasImage = Boolean(currentUrl) && !removed;

  return (
    <div>
      {label && (
        <label htmlFor={inputId} className="label">
          {label}
        </label>
      )}
      <div className={shape === 'circle' ? 'flex flex-col gap-4 sm:flex-row sm:items-center' : 'space-y-3'}>
        {preview}
        <div className="min-w-0 flex-1 space-y-2">
          <input
            id={inputId}
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            tabIndex={-1}
            onChange={onFile}
            disabled={disabled || busy}
          />
          <div className="flex flex-wrap gap-2">
            {pending && !deferred ? (
              <>
                <Button size="sm" icon={Upload} onClick={save} loading={busy}>
                  Save photo
                </Button>
                <Button size="sm" variant="secondary" icon={X} onClick={cancel} disabled={busy}>
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <Button size="sm" variant="secondary" icon={ImagePlus} onClick={choose} disabled={disabled || busy}>
                  {hasImage || pending ? 'Choose another' : 'Choose from device'}
                </Button>
                {pending && deferred && (
                  <Button size="sm" variant="ghost" icon={X} onClick={cancel}>
                    Cancel
                  </Button>
                )}
                {hasImage && !pending && (onRemove || deferred) && (
                  <Button size="sm" variant="ghost" icon={Trash2} onClick={() => setConfirmRemove(true)} disabled={busy} className="text-danger-600 hover:bg-danger-50 hover:text-danger-600">
                    {removeLabel}
                  </Button>
                )}
                {removed && deferred && (
                  <Button size="sm" variant="ghost" icon={RotateCcw} onClick={undoRemove}>
                    Undo remove
                  </Button>
                )}
              </>
            )}
          </div>

          {progress !== null && (
            <div className="space-y-1" role="status" aria-live="polite">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-navy-100">
                <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="text-xs text-muted">Uploading… {progress}%</p>
            </div>
          )}
          {pending && deferred && <p className="text-xs text-muted">The new photo is uploaded when you save the form.</p>}
          {removed && deferred && <p className="text-xs text-muted">The photo will be removed when you save the form.</p>}
          {error ? (
            <p className="text-xs font-medium text-danger-600" role="alert">
              {error}
            </p>
          ) : (
            <p className="text-xs text-muted">
              {hint || `PNG, JPG or WebP, up to ${maxMb} MB.`} Your browser opens its own file picker, and only the image you
              choose is shared.
            </p>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmRemove}
        onClose={() => setConfirmRemove(false)}
        onConfirm={remove}
        title={`${removeLabel}?`}
        message={removeConfirm}
        confirmLabel={removeLabel}
      />
    </div>
  );
}
