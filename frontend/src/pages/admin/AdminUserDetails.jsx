import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Bell, Car, Mail, MapPin, Phone, Receipt, ShieldCheck, UserCheck, UserX, Wrench } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import StatCard from '../../components/ui/StatCard';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { ErrorState, PageLoader } from '../../components/ui/Feedback';
import useAsync from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { adminApi, getErrorMessage } from '../../services/api';
import { formatCurrency, formatDate, formatDateTime, formatKm, vehicleName } from '../../utils/format';

export default function AdminUserDetails() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const { data, loading, error, reload } = useAsync(() => adminApi.user(id), [id]);
  const [action, setAction] = useState(null);
  const [saving, setSaving] = useState(false);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const { user: u, vehicles, stats, activity } = data;
  const isSelf = u._id === me._id;

  const runAction = async () => {
    setSaving(true);
    try {
      if (action === 'status') await adminApi.setUserStatus(u._id, !u.isActive);
      if (action === 'role') await adminApi.setUserRole(u._id, u.role === 'admin' ? 'owner' : 'admin');
      toast.success('User updated.');
      setAction(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const messages = {
    status: u.isActive
      ? `${u.name} will be signed out and blocked from logging in. Their data is kept.`
      : `${u.name} will be able to log in again.`,
    role:
      u.role === 'admin'
        ? `${u.name} will lose access to the admin panel.`
        : `${u.name} will get full administrator access, including managing users and providers.`,
  };

  return (
    <>
      <PageHeader
        title={u.name}
        description={u.email}
        backTo="/admin/users"
        backLabel="All users"
        actions={
          !isSelf && (
            <>
              <Button variant="secondary" icon={ShieldCheck} onClick={() => setAction('role')}>
                {u.role === 'admin' ? 'Remove admin role' : 'Make administrator'}
              </Button>
              <Button variant={u.isActive ? 'danger' : 'primary'} icon={u.isActive ? UserX : UserCheck} onClick={() => setAction('status')}>
                {u.isActive ? 'Deactivate' : 'Activate'}
              </Button>
            </>
          )
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card p-5 sm:p-6">
          <div className="flex flex-wrap gap-2">
            {u.role === 'admin' ? <Badge tone="navy">Administrator</Badge> : <Badge>Vehicle owner</Badge>}
            {u.isActive ? <Badge tone="success">Active</Badge> : <Badge tone="danger">Deactivated</Badge>}
          </div>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-slate-400" /> {u.email}
            </div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-slate-400" /> {u.phone || '—'}
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-slate-400" /> {u.city || '—'}
            </div>
          </dl>
          <div className="mt-4 space-y-1 border-t border-line pt-4 text-xs text-muted">
            <p>Joined {formatDate(u.createdAt)}</p>
            <p>Last login {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'never'}</p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          <StatCard label="Vehicles" value={stats.vehicles} icon={Car} accent="navy" />
          <StatCard label="Maintenance records" value={stats.records} icon={Wrench} accent="green" />
          <StatCard label="Total expenses" value={formatCurrency(stats.totalExpenses)} icon={Receipt} accent="blue" />
          <StatCard label="Pending reminders" value={stats.pendingReminders} icon={Bell} accent="amber" />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card overflow-hidden">
          <h2 className="border-b border-line px-5 py-4 text-base font-semibold">Vehicles</h2>
          {vehicles.length ? (
            <ul className="divide-y divide-line">
              {vehicles.map((v) => (
                <li key={v._id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div>
                    <p className="font-medium text-navy-900">{vehicleName(v)}</p>
                    <p className="text-xs text-muted">
                      {v.registrationNumber} · {v.vehicleType} · {v.fuelType}
                    </p>
                  </div>
                  <span className="tabular-nums text-muted">{formatKm(v.currentMileage)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-4 text-sm text-muted">This user has no vehicles.</p>
          )}
        </div>

        <div className="card overflow-hidden">
          <h2 className="border-b border-line px-5 py-4 text-base font-semibold">Recent activity</h2>
          {activity.length ? (
            <ul className="divide-y divide-line">
              {activity.map((a) => (
                <li key={a._id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-navy-800">{a.action}</p>
                    {a.details && <p className="truncate text-xs text-muted">{a.details}</p>}
                  </div>
                  <span className="shrink-0 text-xs text-muted">{formatDateTime(a.createdAt)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-4 text-sm text-muted">No recorded activity.</p>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(action)}
        onClose={() => setAction(null)}
        onConfirm={runAction}
        loading={saving}
        tone={action === 'status' && u.isActive ? 'danger' : 'warning'}
        title="Confirm change"
        confirmLabel="Confirm"
        message={action && messages[action]}
      />
    </>
  );
}
