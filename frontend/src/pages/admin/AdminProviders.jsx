import { useState } from 'react';
import { BadgeCheck, Eye, EyeOff, Pencil, Plus, Star, Store, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { EmptyState, ErrorState, TableSkeleton } from '../../components/ui/Feedback';
import { FilterSelect, Pagination, SearchInput } from '../../components/ui/Controls';
import ProviderFormModal from '../../features/providers/ProviderFormModal';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import { adminApi, getErrorMessage } from '../../services/api';
import { PROVIDER_CATEGORIES } from '../../utils/constants';

export default function AdminProviders() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState({ open: false, provider: null });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const q = useDebounce(query);

  const { data, meta, loading, error, reload } = useAsync(
    () => adminApi.providers({ q, category, status, page }),
    [q, category, status, page]
  );
  const providers = data || [];

  const filter = (setter) => (v) => {
    setter(v);
    setPage(1);
  };

  const openEdit = async (p) => {
    try {
      const res = await adminApi.provider(p._id);
      setModal({ open: true, provider: res.data });
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggleActive = async (p) => {
    try {
      await adminApi.updateProvider(p._id, { isActive: !p.isActive });
      toast.success(p.isActive ? 'Listing hidden from the directory.' : 'Listing published in the directory.');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await adminApi.deleteProvider(toDelete._id);
      toast.success('Provider removed.');
      setToDelete(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Service Provider Management"
        description="Add, edit, publish or remove listings in the public directory."
        actions={
          <Button icon={Plus} onClick={() => setModal({ open: true, provider: null })}>
            Add provider
          </Button>
        }
      />

      <div className="card mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-[1.5fr_1fr_1fr]">
          <SearchInput value={query} onChange={filter(setQuery)} placeholder="Search providers" />
          <FilterSelect value={category} onChange={filter(setCategory)} options={PROVIDER_CATEGORIES} placeholder="All categories" className="sm:w-full" />
          <FilterSelect value={status} onChange={filter(setStatus)} options={[{ value: 'active', label: 'Listed' }, { value: 'inactive', label: 'Hidden' }]} placeholder="All listings" className="sm:w-full" />
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading && !data ? (
          <TableSkeleton />
        ) : error ? (
          <div className="p-5">
            <ErrorState message={error} onRetry={reload} />
          </div>
        ) : providers.length === 0 ? (
          <EmptyState
            icon={Store}
            title="No providers found"
            action={
              <Button icon={Plus} onClick={() => setModal({ open: true, provider: null })}>
                Add provider
              </Button>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Provider</th>
                    <th>Categories</th>
                    <th>City</th>
                    <th>Rating</th>
                    <th>Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {providers.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <p className="flex items-center gap-1.5 font-medium text-heading">
                          {p.name}
                          {p.isVerified && <BadgeCheck className="h-4 w-4 text-info-500" aria-label="Verified" />}
                        </p>
                        <p className="text-xs text-muted">{p.phone || p.email || '—'}</p>
                      </td>
                      <td className="max-w-[240px]">
                        <p className="truncate text-sm">{p.categories.join(', ')}</p>
                      </td>
                      <td>{p.city}</td>
                      <td className="whitespace-nowrap">
                        {p.reviewCount ? (
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-4 w-4 fill-warning-500 text-warning-500" /> {p.averageRating.toFixed(1)}
                            <span className="text-xs text-muted">({p.reviewCount})</span>
                          </span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>{p.isActive ? <Badge tone="success">Listed</Badge> : <Badge>Hidden</Badge>}</td>
                      <td>
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleActive(p)}
                            className="btn btn-secondary btn-sm btn-icon"
                            aria-label={p.isActive ? 'Hide listing' : 'Publish listing'}
                            title={p.isActive ? 'Hide listing' : 'Publish listing'}
                          >
                            {p.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </button>
                          <button type="button" onClick={() => openEdit(p)} className="btn btn-secondary btn-sm btn-icon" aria-label="Edit provider">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setToDelete(p)}
                            className="btn btn-sm btn-icon border border-line bg-surface text-danger-600 hover:bg-danger-50"
                            aria-label="Delete provider"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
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

      <ProviderFormModal open={modal.open} provider={modal.provider} onClose={() => setModal({ open: false, provider: null })} onSaved={reload} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove provider?"
        confirmLabel="Remove"
        message={toDelete && `${toDelete.name} and its reviews will be permanently removed from the directory. To hide it temporarily, use the hide button instead.`}
      />
    </>
  );
}
