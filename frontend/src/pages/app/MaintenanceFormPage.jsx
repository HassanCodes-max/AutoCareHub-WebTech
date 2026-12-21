import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Car, Info, Save } from 'lucide-react';
import { toast } from 'react-toastify';
import PageHeader from '../../components/ui/PageHeader';
import Button from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormField';
import { EmptyState, ErrorState, PageLoader } from '../../components/ui/Feedback';
import useAsync from '../../hooks/useAsync';
import useVehicles from '../../hooks/useVehicles';
import useUnsavedChanges, { releaseUnsavedChanges } from '../../hooks/useUnsavedChanges';
import BackButton from '../../components/navigation/BackButton';
import { maintenanceApi, providerApi, getErrorMessage, getFieldErrors } from '../../services/api';
import { SERVICE_TYPES } from '../../utils/constants';
import { formatCurrency, formatKm, toInputDate, todayInput } from '../../utils/format';

const EMPTY = {
  vehicle: '',
  serviceType: 'Oil Change',
  description: '',
  serviceDate: '',
  mileageAtService: '',
  workshopName: '',
  provider: '',
  partsReplaced: '',
  laborCost: '',
  partsCost: '',
  nextServiceDate: '',
  nextServiceMileage: '',
  notes: '',
};

export default function MaintenanceFormPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const { vehicles, options: vehicleOptions, loading: vehiclesLoading } = useVehicles();
  const { data: providers } = useAsync(() => providerApi.list({ sort: 'name' }), []);
  const { data: record, loading, error, reload } = useAsync(
    () => (isEdit ? maintenanceApi.get(id) : Promise.resolve({ data: null })),
    [id]
  );

  const [form, setForm] = useState({ ...EMPTY, serviceDate: todayInput() });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  // Becomes true after the first user edit; used to warn before leaving with unsaved changes.
  const [touched, setTouched] = useState(false);
  useUnsavedChanges(touched);

  useEffect(() => {
    if (record) {
      setForm({
        ...EMPTY,
        ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, record[k] ?? ''])),
        vehicle: record.vehicle?._id || record.vehicle,
        provider: record.provider?._id || record.provider || '',
        serviceDate: toInputDate(record.serviceDate),
        nextServiceDate: toInputDate(record.nextServiceDate),
        partsReplaced: (record.partsReplaced || []).join(', '),
      });
    }
  }, [record]);

  useEffect(() => {
    if (isEdit || !vehicles.length) return;
    setForm((f) => {
      if (f.vehicle) return f;
      const preferred = vehicles.find((v) => v._id === params.get('vehicle')) || vehicles[0];
      return { ...f, vehicle: preferred._id, mileageAtService: preferred.currentMileage };
    });
  }, [vehicles, isEdit, params]);

  const selectedVehicle = vehicles.find((v) => v._id === form.vehicle);
  const total = (Number(form.laborCost) || 0) + (Number(form.partsCost) || 0);
  const providerOptions = useMemo(() => (providers || []).map((p) => ({ value: p._id, label: `${p.name} (${p.city})` })), [providers]);

  const update = (field) => (e) => {
    const { value } = e.target;
    setTouched(true);
    setForm((f) => ({ ...f, [field]: value }));
  };

  const onProviderChange = (e) => {
    const provider = (providers || []).find((p) => p._id === e.target.value);
    setTouched(true);
    setForm({ ...form, provider: e.target.value, workshopName: provider ? provider.name : form.workshopName });
  };

  const onVehicleChange = (e) => {
    const v = vehicles.find((x) => x._id === e.target.value);
    setTouched(true);
    setForm({ ...form, vehicle: e.target.value, mileageAtService: !isEdit && v ? v.currentMileage : form.mileageAtService });
  };

  const validate = () => {
    const e = {};
    if (!form.vehicle) e.vehicle = 'Select a vehicle.';
    if (!form.serviceDate) e.serviceDate = 'Service date is required.';
    if (form.mileageAtService !== '' && Number(form.mileageAtService) < 0) e.mileageAtService = 'Mileage cannot be negative.';
    if (Number(form.laborCost) < 0) e.laborCost = 'Cannot be negative.';
    if (Number(form.partsCost) < 0) e.partsCost = 'Cannot be negative.';
    if (form.nextServiceDate && form.serviceDate && form.nextServiceDate <= form.serviceDate) {
      e.nextServiceDate = 'Next service date must be after the service date.';
    }
    if (form.nextServiceMileage !== '' && form.mileageAtService !== '' && Number(form.nextServiceMileage) <= Number(form.mileageAtService)) {
      e.nextServiceMileage = 'Must be higher than the mileage at service.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    const num = (v) => (v === '' ? '' : Number(v));
    const payload = {
      ...form,
      mileageAtService: num(form.mileageAtService) || 0,
      laborCost: Number(form.laborCost) || 0,
      partsCost: Number(form.partsCost) || 0,
      nextServiceMileage: num(form.nextServiceMileage),
      partsReplaced: form.partsReplaced
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean),
    };
    try {
      if (isEdit) await maintenanceApi.update(id, payload);
      else await maintenanceApi.create(payload);
      toast.success(isEdit ? 'Maintenance record updated.' : 'Maintenance record added.');
      setTouched(false);
      releaseUnsavedChanges();
      navigate(`/maintenance?vehicle=${form.vehicle}`);
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading || vehiclesLoading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!vehicles.length) {
    return (
      <div className="card">
        <EmptyState
          icon={Car}
          title="Add a vehicle first"
          message="Maintenance records belong to a vehicle. Register one to continue."
          action={<Button to="/vehicles/new">Add vehicle</Button>}
        />
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={isEdit ? 'Edit maintenance record' : 'Add maintenance record'}
        description="Record a service, repair or inspection."
        backTo="/maintenance"
      />
      <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="card space-y-4 p-5 sm:p-6">
            <h2 className="text-base font-semibold">Service details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select label="Vehicle" required value={form.vehicle} onChange={onVehicleChange} options={vehicleOptions} error={errors.vehicle} className="sm:col-span-2" />
              <Select label="Service type" required value={form.serviceType} onChange={update('serviceType')} options={SERVICE_TYPES} error={errors.serviceType} />
              <Input label="Service date" required type="date" value={form.serviceDate} onChange={update('serviceDate')} error={errors.serviceDate} />
              <Input
                label="Mileage at service (km)"
                type="number"
                min="0"
                value={form.mileageAtService}
                onChange={update('mileageAtService')}
                error={errors.mileageAtService}
                hint={selectedVehicle ? `Current odometer: ${formatKm(selectedVehicle.currentMileage)}` : undefined}
              />
              <Select label="Service provider" value={form.provider} onChange={onProviderChange} options={providerOptions} placeholder="Not listed / other" />
              <Input label="Workshop / mechanic name" className="sm:col-span-2" value={form.workshopName} onChange={update('workshopName')} error={errors.workshopName} placeholder="e.g. City Auto Workshop" />
            </div>
            <Textarea label="Description" value={form.description} onChange={update('description')} error={errors.description} placeholder="What was done and why" />
            <Input
              label="Parts replaced"
              value={form.partsReplaced}
              onChange={update('partsReplaced')}
              hint="Separate parts with commas, e.g. Oil filter, Engine oil 4L"
            />
          </div>

          <div className="card space-y-4 p-5 sm:p-6">
            <div>
              <h2 className="text-base font-semibold">Next service</h2>
              <p className="mt-0.5 text-sm text-muted">Optional. A reminder is created automatically from these values.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Next service date" type="date" value={form.nextServiceDate} onChange={update('nextServiceDate')} error={errors.nextServiceDate} />
              <Input
                label="Next service mileage (km)"
                type="number"
                min="0"
                value={form.nextServiceMileage}
                onChange={update('nextServiceMileage')}
                error={errors.nextServiceMileage}
              />
            </div>
            <Textarea label="Additional notes" value={form.notes} onChange={update('notes')} rows={2} />
          </div>
        </div>

        <div className="space-y-6">
          <div className="card space-y-4 p-5 sm:p-6">
            <h2 className="text-base font-semibold">Cost</h2>
            <Input label="Labour cost (Rs)" type="number" min="0" step="any" value={form.laborCost} onChange={update('laborCost')} error={errors.laborCost} placeholder="0" />
            <Input label="Parts cost (Rs)" type="number" min="0" step="any" value={form.partsCost} onChange={update('partsCost')} error={errors.partsCost} placeholder="0" />
            <div className="flex items-center justify-between rounded-xl bg-navy-900 px-4 py-3 text-white">
              <span className="text-sm text-slate-300">Total cost</span>
              <span className="text-lg font-bold">{formatCurrency(total)}</span>
            </div>
            <p className="flex gap-2 text-xs text-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              The total is added to your expense reports as a single Maintenance or Repairs expense.
            </p>
          </div>
          <div className="card flex flex-col gap-2 p-5">
            <Button type="submit" loading={saving} icon={Save} className="w-full">
              {isEdit ? 'Save changes' : 'Save record'}
            </Button>
            <BackButton variant="button" label="Cancel" fallback="/maintenance" className="w-full" />
          </div>
        </div>
      </form>
    </>
  );
}
