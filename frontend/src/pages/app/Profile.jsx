import { useState } from 'react';
import { Car, KeyRound, Receipt, Save, ShieldCheck, Wrench } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import StatCard from '../../components/ui/StatCard';
import { Input } from '../../components/ui/FormField';
import { Avatar } from '../../layouts/Topbar';
import useAsync from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { profileApi, getErrorMessage, getFieldErrors } from '../../services/api';
import { formatCurrency, formatDate } from '../../utils/format';
import { validatePassword } from '../public/Register';

export default function Profile() {
  const { user, setUser, replaceToken } = useAuth();
  const { data, loading } = useAsync(() => profileApi.get(), []);
  const [form, setForm] = useState({ name: user.name, email: user.email, phone: user.phone || '', city: user.city || '', avatarUrl: user.avatarUrl || '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [pwSaving, setPwSaving] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const updatePw = (field) => (e) => setPw({ ...pw, [field]: e.target.value });

  const saveProfile = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (form.avatarUrl && !/^https?:\/\/\S+$/i.test(form.avatarUrl)) next.avatarUrl = 'Must be an http(s) link to an image.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      const res = await profileApi.update({ ...form, name: form.name.trim(), email: form.email.trim() });
      setUser(res.data.user);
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
    if (Object.keys(next).length) return;
    setPwSaving(true);
    try {
      const res = await profileApi.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      replaceToken(res.data.token);
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed. Other sessions have been signed out.');
    } catch (err) {
      setPwErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="My Profile" description="Manage your personal details and account security." />

      <div className="card mb-6 flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <Avatar user={user} size="h-16 w-16 text-lg" />
        <div className="min-w-0 flex-1">
          <p className="text-xl font-bold text-navy-900">{user.name}</p>
          <p className="text-sm text-muted">{user.email}</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> {user.role === 'admin' ? 'Administrator' : 'Vehicle owner'}
            </span>
            <span>Member since {formatDate(user.createdAt)}</span>
          </div>
        </div>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Vehicles" value={data?.stats.vehicles} icon={Car} accent="navy" loading={loading} />
        <StatCard label="Service records" value={data?.stats.records} icon={Wrench} accent="green" loading={loading} />
        <StatCard label="Total expenses" value={formatCurrency(data?.stats.totalExpenses)} icon={Receipt} accent="blue" loading={loading} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={saveProfile} noValidate className="card space-y-4 p-5 sm:p-6">
          <h2 className="text-base font-semibold">Personal information</h2>
          <Input label="Full name" required value={form.name} onChange={update('name')} error={errors.name} />
          <Input label="Email address" required type="email" value={form.email} onChange={update('email')} error={errors.email} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Phone" value={form.phone} onChange={update('phone')} error={errors.phone} />
            <Input label="City" value={form.city} onChange={update('city')} error={errors.city} />
          </div>
          <Input
            label="Profile picture URL"
            value={form.avatarUrl}
            onChange={update('avatarUrl')}
            error={errors.avatarUrl}
            placeholder="https://..."
            hint="Optional link to an image. Leave empty to show your initials."
          />
          <div className="flex justify-end">
            <Button type="submit" loading={saving} icon={Save}>
              Save changes
            </Button>
          </div>
        </form>

        <form onSubmit={changePassword} noValidate className="card space-y-4 p-5 sm:p-6">
          <h2 className="text-base font-semibold">Change password</h2>
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            value={pw.currentPassword}
            onChange={updatePw('currentPassword')}
            error={pwErrors.currentPassword}
          />
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            value={pw.newPassword}
            onChange={updatePw('newPassword')}
            error={pwErrors.newPassword}
            hint="At least 8 characters with a letter and a number."
          />
          <Input label="Confirm new password" type="password" autoComplete="new-password" value={pw.confirm} onChange={updatePw('confirm')} error={pwErrors.confirm} />
          <div className="flex justify-end">
            <Button type="submit" variant="navy" loading={pwSaving} icon={KeyRound}>
              Update password
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
