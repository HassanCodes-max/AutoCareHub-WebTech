import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, UserCheck, UserX, Users } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import Badge from '../../components/ui/Badge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import { FilterSelect, Pagination, SearchInput } from '../../components/ui/Controls';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import { useAuth } from '../../context/AuthContext';
import { adminApi, getErrorMessage } from '../../services/api';
import { formatDate, formatDateTime } from '../../utils/format';

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const q = useDebounce(query);

  const { data, meta, loading, error, reload } = useAsync(() => adminApi.users({ q, role, status, page }), [q, role, status, page]);
  const users = data || [];

  const filter = (setter) => (v) => {
    setter(v);
    setPage(1);
  };

  const confirmStatus = async () => {
    setSaving(true);
    try {
      await adminApi.setUserStatus(target._id, !target.isActive);
      toast.success(target.isActive ? `${target.name} has been deactivated.` : `${target.name} has been reactivated.`);
      setTarget(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PageHeader title="User Management" description="Search, review and manage user accounts." />

      <div className="card mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr]">
          <SearchInput value={query} onChange={filter(setQuery)} placeholder="Search name, email or city" />
          <FilterSelect value={role} onChange={filter(setRole)} options={[{ value: 'owner', label: 'Vehicle owners' }, { value: 'admin', label: 'Administrators' }]} placeholder="All roles" className="sm:w-full" />
          <FilterSelect value={status} onChange={filter(setStatus)} options={[{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Deactivated' }]} placeholder="All statuses" className="sm:w-full" />
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading && !data ? (
          <TableSkeleton />
        ) : error ? (
          <div className="p-5">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : users.length === 0 ? (
          <EmptyState icon={Users} title="No users found" message="Try a different search or filter." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Vehicles</th>
                    <th>Joined</th>
                    <th>Last login</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td>
                        <Link to={`/admin/users/${u._id}`} className="font-medium text-heading hover:text-brand-700">
                          {u.name}
                        </Link>
                        <p className="text-xs text-muted">{u.email}</p>
                      </td>
                      <td>{u.role === 'admin' ? <Badge tone="navy">Admin</Badge> : <Badge>Owner</Badge>}</td>
                      <td className="tabular-nums">{u.vehicleCount}</td>
                      <td className="whitespace-nowrap">{formatDate(u.createdAt)}</td>
                      <td className="whitespace-nowrap text-muted">{u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never'}</td>
                      <td>{u.isActive ? <Badge tone="success">Active</Badge> : <Badge tone="danger">Deactivated</Badge>}</td>
                      <td>
                        <div className="flex justify-end gap-1.5">
                          <Link to={`/admin/users/${u._id}`} className="btn btn-secondary btn-sm btn-icon" aria-label="View user">
                            <Eye className="h-4 w-4" />
                          </Link>
                          {u._id !== me._id && (
                            <button
                              type="button"
                              onClick={() => setTarget(u)}
                              className={`btn btn-sm ${u.isActive ? 'border border-line bg-surface text-danger-600 hover:bg-danger-50' : 'btn-primary'}`}
                            >
                              {u.isActive ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                              {u.isActive ? 'Deactivate' : 'Activate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={meta?.page} pages={meta?.pages} onChange={setPage} />
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(target)}
        onClose={() => setTarget(null)}
        onConfirm={confirmStatus}
        loading={saving}
        tone={target?.isActive ? 'danger' : 'warning'}
        title={target?.isActive ? 'Deactivate account?' : 'Reactivate account?'}
        confirmLabel={target?.isActive ? 'Deactivate' : 'Reactivate'}
        message={
          target &&
          (target.isActive
            ? `${target.name} will be signed out immediately and will not be able to log in until reactivated. Their data is kept.`
            : `${target.name} will be able to log in again.`)
        }
      />
    </>
  );
}
