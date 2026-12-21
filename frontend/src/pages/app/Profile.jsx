import { useMemo, useRef, useState } from 'react';
import { BellRing, Car, KeyRound, Mail, Receipt, Save, ShieldCheck, Wrench } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatCard from '../../components/ui/StatCard';
import ImagePicker from '../../components/ui/ImagePicker';
import PhoneInput, { toE164, validatePhone } from '../../components/ui/PhoneInput';
import { Input, PasswordInput, Select, focusFirstError } from '../../components/ui/FormField';
import { Avatar } from '../../layouts/Topbar';
import useAsync from '../../hooks/useAsync';
import useUnsavedChanges from '../../hooks/useUnsavedChanges';
import { useAuth } from '../../context/AuthContext';
import { profileApi, getErrorMessage, getFieldErrors, mediaUrl } from '../../services/api';
import { formatCurrency, formatDate } from '../../utils/format';
import { EMAIL_PATTERN } from '../public/Login';
import { PASSWORD_HINT, validatePassword } from '../public/Register';

const DAYS_BEFORE = [
  { value: '0', label: 'On the due date only' },
  { value: '1', label: '1 day before + on the due date' },
  { value: '3', label: '3 days before + on the due date' },
  { value: '7', label: '1 week before + on the due date' },
  { value: '14', label: '2 weeks before + on the due date' },
];

const COMMON_TIMEZONES = ['Asia/Karachi', 'Asia/Dubai', 'Asia/Riyadh', 'Asia/Qatar', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Toronto', 'Australia/Sydney', 'UTC'];

function NotificationSettings({ user, onSaved }) {
  const prefs = user.notifications || {};
  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const [form, setForm] = useState({
    emailReminders: prefs.emailReminders !== false,
    daysBefore: String(prefs.daysBefore ?? 3),
    timezone: prefs.timezone || 'Asia/Karachi',
  });
  const [saving, setSaving] = useState(false);
  const zones = useMemo(() => [...new Set([form.timezone, browserTz, ...COMMON_TIMEZONES].filter(Boolean))], [form.timezone, browserTz]);
  const dirty =
    form.emailReminders !== (prefs.emailReminders !== false) ||
    form.daysBefore !== String(prefs.daysBefore ?? 3) ||
    form.timezone !== (prefs.timezone || 'Asia/Karachi');

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await profileApi.updateNotifications({ ...form, daysBefore: Number(form.daysBefore) });
      onSaved(res.data.user);
      toast.success('Notification preferences saved.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="card space-y-4 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <BellRing className="h-4 w-4" />
        </span>
        <div>
          <h2 className="text-base font-semibold">Email reminders</h2>
          <p className="mt-0.5 text-sm text-muted">
            Get an email at <strong className="font-medium text-ink">{user.email}</strong> when maintenance is coming up, even when you are not using
            the website.
          </p>
        </div>
      </div>

      <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line p-4">
        <span>
          <span className="block text-sm font-medium text-heading">Send me reminder emails</span>
          <span className="block text-xs text-muted">You can also switch emails off for a single reminder.</span>
        </span>
        <input
          type="checkbox"
          className="peer sr-only"
          checked={form.emailReminders}
          onChange={(e) => setForm({ ...form, emailReminders: e.target.checked })}
        />
        <span
          aria-hidden="true"
          className="relative h-6 w-11 shrink-0 rounded-full bg-navy-100 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:bg-brand-500 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-surface"
        />
      </label>

      <div className="grid gap-4">
        <Select
          label="When to email"
          value={form.daysBefore}
          onChange={(e) => setForm({ ...form, daysBefore: e.target.value })}
          options={DAYS_BEFORE}
          disabled={!form.emailReminders}
          hint="Mileage-based reminders are emailed when you are within 500 km."
        />
        <Select
          label="Your timezone"
          value={form.timezone}
          onChange={(e) => setForm({ ...form, timezone: e.target.value })}
          options={zones.map((z) => ({ value: z, label: z === browserTz ? `${z} (this device)` : z }))}
          disabled={!form.emailReminders}
          hint="Used to decide when a date is “today”. Emails are sent from 8 a.m."
        />
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={saving} disabled={!dirty} icon={Save}>
          Save preferences
        </Button>
      </div>
    </form>
  );
}

export default function Profile() {
  const { user, setUser, replaceToken } = useAuth();
  const { data, loading } = useAsync(() => profileApi.get(), []);
  const profileRef = useRef(null);
  const passwordRef = useRef(null);
  const initial = useMemo(() => ({ name: user.name, email: user.email, phone: user.phone || '', city: user.city || '' }), [user]);
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwSaving, setPwSaving] = useState(false);

  const profileDirty = JSON.stringify(form) !== JSON.stringify(initial);
  useUnsavedChanges(profileDirty || Boolean(pw.currentPassword || pw.newPassword));

  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }));
  const update = (field) => (e) => set(field, e.target.value);
  const updatePw = (field) => (e) => setPw({ ...pw, [field]: e.target.value });

  const saveProfile = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name (at least 2 characters).';
    if (!EMAIL_PATTERN.test(form.email.trim())) next.email = 'Please enter a valid email address, e.g. name@example.com.';
    const phone = validatePhone(form.phone);
    if (phone) next.phone = phone;
    setErrors(next);
    if (Object.keys(next).length) {
      focusFirstError(profileRef.current);
      return;
    }
    setSaving(true);
    try {
      const res = await profileApi.update({ ...form, name: form.name.trim(), email: form.email.trim(), city: form.city.trim(), phone: toE164(form.phone) });
      setUser(res.data.user);
      setForm({ name: res.data.user.name, email: res.data.user.email, phone: res.data.user.phone || '', city: res.data.user.city || '' });
      toast.success('Profile updated.');
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    const next = {};
    if (!pw.currentPassword) next.currentPassword = 'Enter your current password.';
    const msg = validatePassword(pw.newPassword);
    if (msg) next.newPassword = msg;
    if (pw.confirm !== pw.newPassword) next.confirm = 'Passwords do not match.';
    setPwErrors(next);
    if (Object.keys(next).length) {
      focusFirstError(passwordRef.current);
      return;
    }
    setPwSaving(true);
    try {
      const res = await profileApi.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      replaceToken(res.data.token);
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed. Other sessions have been signed out.');
    } catch (err) {
      setPwErrors(getFieldErrors(err));
      setPw((p) => ({ ...p, currentPassword: '' }));
      toast.error(getErrorMessage(err));
    } finally {
      setPwSaving(false);
    }
  };

  const uploadPhoto = async (file, onProgress) => {
    const res = await profileApi.uploadAvatar(file, onProgress);
    setUser(res.data.user);
    toast.success('Profile photo updated.');
  };

  const removePhoto = async () => {
    const res = await profileApi.removeAvatar();
    setUser(res.data.user);
    toast.success('Profile photo removed.');
  };

  return (
    <>
      <PageHeader title="My Profile" description="Manage your photo, personal details, reminder emails and account security." />

      <div className="card mb-6 p-5 sm:p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <p className="text-xl font-bold text-heading">{user.name}</p>
            <p className="flex items-center gap-1.5 text-sm text-muted">
              <Mail className="h-3.5 w-3.5" /> {user.email}
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> {user.role === 'admin' ? 'Administrator' : 'Vehicle owner'}
              </span>
              <span>Member since {formatDate(user.createdAt)}</span>
            </div>
          </div>
          <div className="lg:max-w-md">
            <ImagePicker
              key={user.avatarUrl || 'none'}
              shape="circle"
              currentUrl={mediaUrl(user.avatarUrl)}
              fallback={<Avatar user={{ name: user.name }} size="h-full w-full text-2xl" />}
              alt="Your profile photo"
              maxMb={5}
              maxDimension={800}
              onUpload={uploadPhoto}
              onRemove={removePhoto}
              removeConfirm="Your initials will be shown instead of a photo."
            />
          </div>
        </div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Vehicles" value={data?.stats.vehicles} icon={Car} accent="navy" loading={loading} />
        <StatCard label="Service records" value={data?.stats.records} icon={Wrench} accent="green" loading={loading} />
        <StatCard label="Total expenses" value={formatCurrency(data?.stats.totalExpenses)} icon={Receipt} accent="blue" loading={loading} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form ref={profileRef} onSubmit={saveProfile} noValidate className="card space-y-4 p-5 sm:p-6">
          <h2 className="text-base font-semibold">Personal information</h2>
          <Input label="Full name" required value={form.name} onChange={update('name')} error={errors.name} autoComplete="name" placeholder="Enter your full name" />
          <Input
            label="Email address"
            required
            type="email"
            value={form.email}
            onChange={update('email')}
            error={errors.email}
            autoComplete="email"
            placeholder="name@example.com"
          />
          <PhoneInput key={user.phone || 'no-phone'} label="Mobile number" value={form.phone} onChange={(v) => set('phone', v)} error={errors.phone} />
          <Input label="City" value={form.city} onChange={update('city')} error={errors.city} autoComplete="address-level2" placeholder="e.g. Islamabad" />
          <div className="flex justify-end">
            <Button type="submit" loading={saving} disabled={!profileDirty} icon={Save}>
              Save changes
            </Button>
          </div>
        </form>

        <div className="space-y-6">
          <NotificationSettings key={JSON.stringify(user.notifications || {})} user={user} onSaved={setUser} />

          <form ref={passwordRef} onSubmit={changePassword} noValidate className="card space-y-4 p-5 sm:p-6">
            <h2 className="text-base font-semibold">Change password</h2>
            <PasswordInput
              label="Current password"
              autoComplete="current-password"
              value={pw.currentPassword}
              onChange={updatePw('currentPassword')}
              error={pwErrors.currentPassword}
              placeholder="Enter your current password"
            />
            <PasswordInput
              label="New password"
              autoComplete="new-password"
              value={pw.newPassword}
              onChange={updatePw('newPassword')}
              error={pwErrors.newPassword}
              placeholder="Create a new password"
              hint={PASSWORD_HINT}
            />
            <PasswordInput
              label="Confirm new password"
              autoComplete="new-password"
              value={pw.confirm}
              onChange={updatePw('confirm')}
              error={pwErrors.confirm}
              placeholder="Re-enter the new password"
            />
            <div className="flex justify-end">
              <Button type="submit" variant="navy" loading={pwSaving} icon={KeyRound}>
                Update password
              </Button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
