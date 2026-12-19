import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'react-toastify';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { Input, Textarea } from '../../components/ui/FormField';
import { adminApi, getErrorMessage, getFieldErrors } from '../../services/api';
import { PROVIDER_CATEGORIES } from '../../utils/constants';

const EMPTY = {
  name: '',
  description: '',
  categories: [],
  services: '',
  phone: '',
  email: '',
  website: '',
  address: '',
  area: '',
  city: '',
  lat: '',
  lng: '',
  operatingHours: [{ days: 'Mon - Sat', hours: '9:00 AM - 7:00 PM' }],
  isActive: true,
  isVerified: false,
};

export default function ProviderFormModal({ open, onClose, onSaved, provider }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      provider
        ? {
            ...EMPTY,
            ...provider,
            services: (provider.services || []).join(', '),
            lat: provider.location?.lat ?? '',
            lng: provider.location?.lng ?? '',
            operatingHours: provider.operatingHours?.length ? provider.operatingHours : EMPTY.operatingHours,
          }
        : EMPTY
    );
  }, [open, provider]);

  const update = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [field]: value }));
  };
  const toggleCategory = (c) =>
    setForm((f) => ({ ...f, categories: f.categories.includes(c) ? f.categories.filter((x) => x !== c) : [...f.categories, c] }));
  const updateHours = (i, field, value) =>
    setForm((f) => ({ ...f, operatingHours: f.operatingHours.map((h, j) => (j === i ? { ...h, [field]: value } : h)) }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter the provider name.';
    if (!form.categories.length) next.categories = 'Select at least one category.';
    if (form.address.trim().length < 3) next.address = 'Address is required.';
    if (form.city.trim().length < 2) next.city = 'City is required.';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Invalid email.';
    if (form.website && !/^https?:\/\/\S+$/i.test(form.website)) next.website = 'Must start with http:// or https://';
    if ((form.lat === '') !== (form.lng === '')) next.lat = 'Enter both latitude and longitude, or neither.';
    setErrors(next);
    if (Object.keys(next).length) return;

    const payload = {
      name: form.name.trim(),
      description: form.description,
      categories: form.categories,
      services: form.services.split(',').map((s) => s.trim()).filter(Boolean),
      phone: form.phone,
      email: form.email,
      website: form.website,
      address: form.address.trim(),
      area: form.area,
      city: form.city.trim(),
      operatingHours: form.operatingHours.filter((h) => h.days || h.hours),
      isActive: form.isActive,
      isVerified: form.isVerified,
      location: form.lat !== '' ? { lat: Number(form.lat), lng: Number(form.lng) } : undefined,
    };

    setSaving(true);
    try {
      const res = provider ? await adminApi.updateProvider(provider._id, payload) : await adminApi.createProvider(payload);
      toast.success(provider ? 'Provider updated.' : 'Provider added to the directory.');
      onSaved(res.data);
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={provider ? 'Edit service provider' : 'Add service provider'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="provider-form" loading={saving}>
            {provider ? 'Save changes' : 'Add provider'}
          </Button>
        </>
      }
    >
      <form id="provider-form" onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Name" required className="sm:col-span-2" value={form.name} onChange={update('name')} error={errors.name} />
          <Textarea label="Description" className="sm:col-span-2" value={form.description} onChange={update('description')} rows={2} />
        </div>

        <div>
          <p className="label">
            Categories <span className="text-danger-500">*</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {PROVIDER_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => toggleCategory(c)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  form.categories.includes(c) ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line text-muted hover:border-slate-300'
                }`}
                aria-pressed={form.categories.includes(c)}
              >
                {c}
              </button>
            ))}
          </div>
          {errors.categories && <p className="mt-1 text-xs font-medium text-danger-600">{errors.categories}</p>}
        </div>

        <Input label="Services offered" value={form.services} onChange={update('services')} hint="Comma separated, e.g. Oil change, Wheel alignment" />

        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Phone" value={form.phone} onChange={update('phone')} />
          <Input label="Email" type="email" value={form.email} onChange={update('email')} error={errors.email} />
          <Input label="Website" value={form.website} onChange={update('website')} error={errors.website} placeholder="https://" />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Input label="Address" required className="sm:col-span-3" value={form.address} onChange={update('address')} error={errors.address} />
          <Input label="Area" value={form.area} onChange={update('area')} />
          <Input label="City" required value={form.city} onChange={update('city')} error={errors.city} />
          <div className="grid grid-cols-2 gap-2">
            <Input label="Latitude" type="number" step="any" value={form.lat} onChange={update('lat')} error={errors.lat} />
            <Input label="Longitude" type="number" step="any" value={form.lng} onChange={update('lng')} />
          </div>
        </div>

        <div>
          <p className="label">Operating hours</p>
          <div className="space-y-2">
            {form.operatingHours.map((h, i) => (
              <div key={i} className="flex gap-2">
                <input className="input" value={h.days} onChange={(e) => updateHours(i, 'days', e.target.value)} placeholder="Days, e.g. Mon - Sat" aria-label="Days" />
                <input className="input" value={h.hours} onChange={(e) => updateHours(i, 'hours', e.target.value)} placeholder="Hours or Closed" aria-label="Hours" />
                <button
                  type="button"
                  className="btn btn-ghost btn-icon shrink-0"
                  onClick={() => setForm({ ...form, operatingHours: form.operatingHours.filter((_, j) => j !== i) })}
                  aria-label="Remove row"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {form.operatingHours.length < 7 && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setForm({ ...form, operatingHours: [...form.operatingHours, { days: '', hours: '' }] })}
              >
                <Plus className="h-4 w-4" /> Add row
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 rounded accent-brand-500" checked={form.isActive} onChange={update('isActive')} />
            Listed in public directory
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 rounded accent-brand-500" checked={form.isVerified} onChange={update('isVerified')} />
            Verified provider
          </label>
        </div>
      </form>
    </Modal>
  );
}
