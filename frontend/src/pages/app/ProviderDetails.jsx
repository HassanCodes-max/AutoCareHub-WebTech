import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { BadgeCheck, CheckCircle2, Clock, ExternalLink, Globe, Mail, MapPin, MessageSquare, Phone, Store } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import { Textarea } from '../../components/ui/FormField';
import { ErrorState, PageLoader } from '../../components/ui/Feedback';
import { Stars, StarInput } from '../../features/providers/Stars';
import { osmEmbed, osmLink } from '../../features/providers/mapLinks';
import useAsync from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { providerApi, getErrorMessage } from '../../services/api';
import { formatDate } from '../../utils/format';

export default function ProviderDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data: p, loading, error, reload, setData } = useAsync(() => providerApi.get(id), [id]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const myReview = p.reviews.find((r) => r.user === user?._id);
  const embed = osmEmbed(p);

  const submitReview = async (e) => {
    e.preventDefault();
    if (!rating) {
      toast.error('Please choose a rating.');
      return;
    }
    setSaving(true);
    try {
      const res = await providerApi.review(p._id, { rating, comment: comment.trim() });
      setData({ ...p, ...res.data, reviews: [...res.data.reviews].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)) });
      toast.success(myReview ? 'Your review was updated.' : 'Thanks for your review!');
      setRating(0);
      setComment('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const contact = [
    p.phone && { icon: Phone, label: p.phone, href: `tel:${p.phone.replace(/\s/g, '')}` },
    p.email && { icon: Mail, label: p.email, href: `mailto:${p.email}` },
    p.website && { icon: Globe, label: p.website.replace(/^https?:\/\//, ''), href: p.website, external: true },
  ].filter(Boolean);

  return (
    <>
      <PageHeader title={p.name} backTo="/providers" backLabel="All providers" />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-brand-500">
                <Store className="h-7 w-7" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold">{p.name}</h2>
                  {p.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-info-50 px-2 py-0.5 text-xs font-semibold text-info-700">
                      <BadgeCheck className="h-3.5 w-3.5" /> Verified
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-2 text-sm text-muted">
                  <Stars value={p.averageRating} />
                  {p.reviewCount ? `${p.averageRating.toFixed(1)} from ${p.reviewCount} review${p.reviewCount > 1 ? 's' : ''}` : 'No reviews yet'}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.categories.map((c) => (
                    <span key={c} className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            {p.description && <p className="mt-5 text-sm leading-relaxed text-ink/80">{p.description}</p>}

            {p.services?.length > 0 && (
              <>
                <h3 className="mt-6 text-sm font-semibold">Services offered</h3>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {p.services.map((s) => (
                    <li key={s} className="flex items-center gap-2 text-sm text-ink">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-500" /> {s}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <div className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <MessageSquare className="h-5 w-5 text-brand-600" /> Reviews
            </h2>

            <form onSubmit={submitReview} className="mt-4 rounded-xl border border-line bg-navy-50/50 p-4">
              <p className="text-sm font-medium text-navy-900">{myReview ? 'Update your review' : 'Rate this provider'}</p>
              <div className="mt-2">
                <StarInput value={rating} onChange={setRating} />
              </div>
              <Textarea className="mt-3" value={comment} onChange={(e) => setComment(e.target.value)} rows={2} placeholder="Share your experience (optional)" maxLength={500} />
              <div className="mt-3 flex justify-end">
                <Button type="submit" size="sm" loading={saving}>
                  {myReview ? 'Update review' : 'Submit review'}
                </Button>
              </div>
            </form>

            {p.reviews.length ? (
              <ul className="mt-5 divide-y divide-line">
                {p.reviews.map((r) => (
                  <li key={r._id} className="py-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold text-navy-900">
                        {r.userName}
                        {r.user === user?._id && <span className="ml-2 text-xs font-normal text-muted">(you)</span>}
                      </p>
                      <span className="text-xs text-muted">{formatDate(r.updatedAt || r.createdAt)}</span>
                    </div>
                    <Stars value={r.rating} size="h-3.5 w-3.5" />
                    {r.comment && <p className="mt-1.5 text-sm text-ink/80">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-muted">Be the first to review this provider.</p>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="text-base font-semibold">Contact</h2>
            <ul className="mt-3 space-y-3 text-sm">
              {contact.map(({ icon: Icon, label, href, external }) => (
                <li key={href}>
                  <a
                    href={href}
                    target={external ? '_blank' : undefined}
                    rel={external ? 'noopener noreferrer' : undefined}
                    className="flex items-center gap-3 text-ink hover:text-brand-700"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-slate-400" /> <span className="truncate">{label}</span>
                  </a>
                </li>
              ))}
              {!contact.length && <li className="text-muted">No contact details listed.</li>}
            </ul>
          </div>

          <div className="card overflow-hidden">
            {embed && <iframe title={`Map of ${p.name}`} src={embed} className="h-48 w-full border-0" loading="lazy" />}
            <div className="p-5">
              <h2 className="text-base font-semibold">Location</h2>
              <p className="mt-2 flex items-start gap-2 text-sm text-ink">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                {p.address}
                {p.area && `, ${p.area}`}, {p.city}
              </p>
              <a href={osmLink(p)} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm mt-4 w-full">
                <ExternalLink className="h-4 w-4" /> Open in OpenStreetMap
              </a>
            </div>
          </div>

          {p.operatingHours?.length > 0 && (
            <div className="card p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Clock className="h-4 w-4 text-brand-600" /> Operating hours
              </h2>
              <dl className="mt-3 divide-y divide-line text-sm">
                {p.operatingHours.map((h) => (
                  <div key={h.days} className="flex justify-between gap-3 py-2">
                    <dt className="text-muted">{h.days}</dt>
                    <dd className={`font-medium ${h.hours === 'Closed' ? 'text-danger-600' : 'text-navy-900'}`}>{h.hours}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
