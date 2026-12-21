import { useState } from 'react';
import { CheckCircle2, Clock, Image as ImageIcon, Mail, Palette, PlayCircle, Send, XCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import ImagePicker from '../../components/ui/ImagePicker';
import { ErrorState, Skeleton } from '../../components/ui/Feedback';
import { LogoMark } from '../../components/brand/Logo';
import { useBranding } from '../../context/BrandingContext';
import useAsync from '../../hooks/useAsync';
import { adminApi, getErrorMessage } from '../../services/api';
import { formatDateTime } from '../../utils/format';

function Section({ icon: Icon, title, description, children }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy-900 text-brand-500 dark:bg-navy-100">
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-base font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function StatusRow({ ok, label, children }) {
  const Icon = ok ? CheckCircle2 : XCircle;
  return (
    <div className="flex items-start gap-3 py-2.5">
      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${ok ? 'text-brand-600' : 'text-danger-600'}`} aria-hidden="true" />
      <div className="min-w-0 text-sm">
        <p className="font-medium text-heading">
          {label} <span className="sr-only">{ok ? '(ok)' : '(needs attention)'}</span>
        </p>
        {children && <div className="mt-0.5 text-muted">{children}</div>}
      </div>
    </div>
  );
}

function BrandingSettings() {
  const { logoUrl, heroImageUrl, apply } = useBranding();

  const uploader = (asset, label) => async (file, onProgress) => {
    const res = await adminApi.uploadBranding(asset, file, onProgress);
    apply(res.data);
    toast.success(`${label} updated across the website.`);
  };
  const resetter = (asset, label) => async () => {
    const res = await adminApi.resetBranding(asset);
    apply(res.data);
    toast.success(`${label} restored to the default.`);
  };

  return (
    <Section
      icon={Palette}
      title="Branding & appearance"
      description="Changes apply immediately to every visitor: header, sidebar, login pages, footer and the browser tab icon."
    >
      <div className="grid gap-8 lg:grid-cols-2">
        <ImagePicker
          key={logoUrl || 'default-logo'}
          label="Website logo"
          currentUrl={logoUrl}
          fit="contain"
          previewClass="h-36"
          fallback={
            <div className="flex h-full items-center justify-center gap-3">
              <LogoMark className="h-14 w-14" />
              <span className="text-xs text-muted">Default logo</span>
            </div>
          }
          alt="Current website logo"
          maxMb={5}
          maxDimension={512}
          hint="Square PNG with a transparent background works best (shown at about 36×36 px). PNG, JPG or WebP, up to 5 MB."
          onUpload={uploader('logo', 'Logo')}
          onRemove={resetter('logo', 'Logo')}
          removeLabel="Reset to default logo"
          removeConfirm="The uploaded logo will be deleted and the built-in AutoCare Hub logo will be shown again."
        />
        <ImagePicker
          key={heroImageUrl || 'default-hero'}
          label="Home page vehicle image"
          currentUrl={heroImageUrl}
          previewClass="h-36"
          fallback={
            <div className="flex h-full flex-col items-center justify-center gap-1 text-muted">
              <ImageIcon className="h-8 w-8" />
              <span className="text-xs">Default: example dashboard illustration</span>
            </div>
          }
          alt="Current home page image"
          maxMb={5}
          maxDimension={1920}
          hint="Shown in the home page hero and on the login and registration pages. A landscape photo (about 16:10) works best."
          onUpload={uploader('hero', 'Home page image')}
          onRemove={resetter('hero', 'Home page image')}
          removeLabel="Reset to default image"
          removeConfirm="The uploaded image will be deleted and the default illustration will be shown again."
        />
      </div>
    </Section>
  );
}

function EmailSettings() {
  const { data, loading, error, reload } = useAsync(() => adminApi.emailStatus(), []);
  const [testing, setTesting] = useState(false);
  const [running, setRunning] = useState(false);
  const [lastResult, setLastResult] = useState(null);

  const sendTest = async () => {
    setTesting(true);
    try {
      const res = await adminApi.sendTestEmail();
      toast.success(res.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setTesting(false);
    }
  };

  const runNow = async () => {
    setRunning(true);
    try {
      const res = await adminApi.runReminderEmails();
      setLastResult(res.data);
      if (res.data.configured === false) toast.warning(res.data.message);
      else toast.success(`Reminder check finished: ${res.data.sent} sent, ${res.data.failed} failed.`);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={reload} />;

  const email = data?.email;
  const scheduler = data?.scheduler;
  const run = lastResult || scheduler?.lastRun;

  return (
    <Section
      icon={Mail}
      title="Email reminders"
      description="Reminder emails are sent by the server on a schedule, so users receive them even when the website is closed."
    >
      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : (
        <>
          <div className="divide-y divide-line">
            <StatusRow ok={email.configured} label={email.configured ? `Email provider: ${email.provider}` : 'Email is not configured'}>
              {email.configured ? (
                <>
                  Sender: {email.fromName} &lt;{email.from}&gt;
                  {!email.deliversRealEmail && <> · The “log” provider only prints emails in the server console (development).</>}
                </>
              ) : (
                <>
                  Missing settings: <span className="font-mono text-xs">{email.missing.join(', ')}</span>. Add them to the server environment
                  variables and restart. See EMAIL_REMINDER_SETUP_GUIDE.md.
                </>
              )}
            </StatusRow>
            <StatusRow ok={scheduler.inProcessEnabled} label={scheduler.inProcessEnabled ? `Server scheduler: every ${scheduler.intervalMinutes} minutes` : 'Server scheduler is off'}>
              Emails are sent from {String(scheduler.sendHour).padStart(2, '0')}:00 in each user&apos;s timezone (default {scheduler.defaultTimezone}).
            </StatusRow>
            <StatusRow ok={scheduler.externalTriggerEnabled} label={scheduler.externalTriggerEnabled ? 'External cron trigger enabled' : 'External cron trigger not set up'}>
              {scheduler.externalTriggerEnabled
                ? 'POST /api/scheduler/reminders with the X-Scheduler-Secret header.'
                : 'Recommended on hosts that sleep when idle (e.g. Render free): set SCHEDULER_SECRET and add a cron job.'}
            </StatusRow>
            <div className="flex items-start gap-3 py-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-medium text-heading">Last reminder check</p>
                <p className="mt-0.5 text-muted">
                  {run
                    ? run.configured === false
                      ? 'Skipped: email is not configured.'
                      : run.error
                        ? `Failed: ${run.error}`
                        : `${formatDateTime(run.startedAt)} (${run.trigger || 'admin'}) · checked ${run.checked}, due ${run.due}, sent ${run.sent}, failed ${run.failed}, skipped ${run.skipped}, waiting for send hour ${run.waiting}`
                    : 'No check has run since the server started.'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-5">
            <Button icon={Send} onClick={sendTest} loading={testing} disabled={!email.configured}>
              Send test email to me
            </Button>
            <Button icon={PlayCircle} variant="secondary" onClick={runNow} loading={running} disabled={!email.configured}>
              Check due reminders now
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted">
            The test email goes only to your own admin address. “Check due reminders now” runs the same job as the scheduler; each reminder
            is emailed at most once per due date.
          </p>
        </>
      )}
    </Section>
  );
}

export default function AdminSettings() {
  return (
    <>
      <PageHeader title="Settings" description="Website branding and email reminder delivery." />
      <div className="space-y-6">
        <BrandingSettings />
        <EmailSettings />
      </div>
    </>
  );
}
