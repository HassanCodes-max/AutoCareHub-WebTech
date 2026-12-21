import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Clock, MapPin, Phone, Store, X } from 'lucide-react';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import { CardGridSkeleton, EmptyState, ErrorState } from '../../components/ui/Feedback';
import { FilterSelect, SearchInput } from '../../components/ui/Controls';
import { Stars } from '../../features/providers/Stars';
import useAsync from '../../hooks/useAsync';
import useDebounce from '../../hooks/useDebounce';
import { providerApi } from '../../services/api';
import { PROVIDER_CATEGORIES } from '../../utils/constants';

export default function Providers() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('rating');
  const q = useDebounce(query);
  const { data, meta, loading, error, reload } = useAsync(() => providerApi.list({ q, category, city, sort }), [q, category, city, sort]);
  const providers = data || [];
  const hasFilters = q || category || city;

  return (
    <>
      <PageHeader title="Service Provider Directory" description="Mechanics, workshops and automotive specialists near you." />

      <div className="card mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name, service or area" />
          <FilterSelect value={category} onChange={setCategory} options={PROVIDER_CATEGORIES} placeholder="All categories" className="sm:w-full" />
          <FilterSelect value={city} onChange={setCity} options={meta?.cities || []} placeholder="All cities" className="sm:w-full" />
          <FilterSelect
            value={sort}
            onChange={(v) => setSort(v || 'rating')}
            options={[
              { value: 'rating', label: 'Sort: Top rated' },
              { value: 'name', label: 'Sort: Name (A-Z)' },
            ]}
            placeholder="Sort"
            className="sm:w-full"
          />
          {hasFilters && (
            <Button
              variant="ghost"
              icon={X}
              onClick={() => {
                setQuery('');
                setCategory('');
                setCity('');
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      {loading && !data ? (
        <CardGridSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : providers.length === 0 ? (
        <div className="card">
          <EmptyState icon={Store} title="No providers found" message={hasFilters ? 'Try another search or category.' : 'No service providers have been listed yet.'} />
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">
            {providers.length} provider{providers.length !== 1 && 's'} found
          </p>
          <div className={`grid gap-5 sm:grid-cols-2 xl:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>
            {providers.map((p) => (
              <Link key={p._id} to={`/providers/${p._id}`} className="card group flex flex-col p-5 transition-shadow hover:shadow-card-hover">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-brand-500 dark:bg-navy-100">
                    <Store className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-1.5 font-semibold text-heading group-hover:text-brand-700">
                      <span className="truncate">{p.name}</span>
                      {p.isVerified && <BadgeCheck className="h-4 w-4 shrink-0 text-info-500" aria-label="Verified" />}
                    </h3>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                      <Stars value={p.averageRating} size="h-3.5 w-3.5" />
                      {p.reviewCount ? `${p.averageRating.toFixed(1)} (${p.reviewCount})` : 'No reviews yet'}
                    </div>
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-muted">{p.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.categories.slice(0, 3).map((c) => (
                    <span key={c} className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                      {c}
                    </span>
                  ))}
                </div>
                <div className="mt-auto space-y-1.5 pt-4 text-xs text-muted">
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {[p.area, p.city].filter(Boolean).join(', ')}
                  </p>
                  {p.operatingHours?.[0] && (
                    <p className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0" /> {p.operatingHours[0].days}: {p.operatingHours[0].hours}
                    </p>
                  )}
                  {p.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 shrink-0" /> {p.phone}
                    </p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );
}
