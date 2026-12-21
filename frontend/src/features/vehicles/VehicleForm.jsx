import { useMemo, useRef, useState } from 'react';
import { Save } from 'lucide-react';
import Button from '../../components/ui/Button';
import ImagePicker from '../../components/ui/ImagePicker';
import BackButton from '../../components/navigation/BackButton';
import { Input, Select, Textarea, focusFirstError } from '../../components/ui/FormField';
import useUnsavedChanges from '../../hooks/useUnsavedChanges';
import { mediaUrl } from '../../services/api';
import { FUEL_TYPES, TRANSMISSIONS, VEHICLE_TYPES } from '../../utils/constants';
import { toInputDate } from '../../utils/format';
import { VehicleFallback } from './VehicleImage';

const currentYear = new Date().getFullYear();

const EMPTY = {
  make: '',
  model: '',
  year: '',
  registrationNumber: '',
  vehicleType: 'Car',
  fuelType: 'Petrol',
  transmission: 'Manual',
  currentMileage: '',
  color: '',
  purchaseDate: '',
  imageUrl: '',
  notes: '',
};

function fromVehicle(v) {
  if (!v) return EMPTY;
  return {
    ...EMPTY,
    ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, v[k] ?? ''])),
    purchaseDate: toInputDate(v.purchaseDate),
  };
}

export function validateVehicle(form) {
  const e = {};
  if (!form.make.trim()) e.make = 'Make is required.';
  if (!form.model.trim()) e.model = 'Model is required.';
  const year = Number(form.year);
  if (!Number.isInteger(year) || year < 1950 || year > currentYear + 1) e.year = `Enter a year between 1950 and ${currentYear + 1}.`;
  if (form.registrationNumber.trim().length < 2) e.registrationNumber = 'Registration number is required.';
  if (form.currentMileage === '' || Number(form.currentMileage) < 0 || !Number.isInteger(Number(form.currentMileage))) {
    e.currentMileage = 'Enter the current odometer reading in km.';
  }
  if (form.purchaseDate && Number(form.purchaseDate.slice(0, 4)) < year) e.purchaseDate = 'Purchase date cannot be before the manufacturing year.';
  return e;
}

/**
 * `onSubmit(data, photo)` receives the vehicle fields and the photo change:
 * photo = { file: File|null, remove: boolean } (the page uploads it after saving the vehicle).
 */
export default function VehicleForm({ vehicle, onSubmit, submitting, serverErrors = {}, cancelTo = '/vehicles' }) {
  const formRef = useRef(null);
  const initial = useMemo(() => fromVehicle(vehicle), [vehicle]);
  const [form, setForm] = useState(initial);
  const [photo, setPhoto] = useState({ file: null, remove: false });
  const [errors, setErrors] = useState({});
  const allErrors = { ...serverErrors, ...errors };

  const dirty = JSON.stringify(form) !== JSON.stringify(initial) || Boolean(photo.file) || photo.remove;
  useUnsavedChanges(dirty && !submitting);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = validateVehicle(form);
    setErrors(next);
    if (Object.keys(next).length) {
      focusFirstError(formRef.current);
      return;
    }
    const { imageUrl, ...fields } = form;
    onSubmit({
      ...fields,
      make: form.make.trim(),
      model: form.model.trim(),
      registrationNumber: form.registrationNumber.trim().toUpperCase(),
      year: Number(form.year),
      currentMileage: Number(form.currentMileage),
      purchaseDate: form.purchaseDate || null,
    }, photo);
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-3">
      <div className="card space-y-5 p-5 sm:p-6 lg:col-span-2">
        <h2 className="text-base font-semibold">Vehicle information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Make" required value={form.make} onChange={update('make')} error={allErrors.make} placeholder="e.g. Toyota" />
          <Input label="Model" required value={form.model} onChange={update('model')} error={allErrors.model} placeholder="e.g. Corolla Altis" />
          <Input
            label="Manufacturing year"
            required
            type="number"
            min="1950"
            max={currentYear + 1}
            value={form.year}
            onChange={update('year')}
            error={allErrors.year}
            placeholder={String(currentYear)}
          />
          <Input
            label="Registration number"
            required
            value={form.registrationNumber}
            onChange={update('registrationNumber')}
            error={allErrors.registrationNumber}
            placeholder="e.g. ICT-AB-1234"
            className="[&_input]:uppercase"
          />
          <Select label="Vehicle type" required value={form.vehicleType} onChange={update('vehicleType')} options={VEHICLE_TYPES} error={allErrors.vehicleType} />
          <Select label="Fuel type" required value={form.fuelType} onChange={update('fuelType')} options={FUEL_TYPES} error={allErrors.fuelType} />
          <Select label="Transmission" required value={form.transmission} onChange={update('transmission')} options={TRANSMISSIONS} error={allErrors.transmission} />
          <Input
            label="Current mileage (km)"
            required
            type="number"
            min="0"
            value={form.currentMileage}
            onChange={update('currentMileage')}
            error={allErrors.currentMileage}
            placeholder="e.g. 45000"
          />
          <Input label="Colour" value={form.color} onChange={update('color')} error={allErrors.color} placeholder="e.g. White" />
          <Input label="Purchase date" type="date" value={form.purchaseDate} onChange={update('purchaseDate')} error={allErrors.purchaseDate} />
        </div>
        <Textarea label="Notes" value={form.notes} onChange={update('notes')} error={allErrors.notes} placeholder="Anything worth remembering about this vehicle" />
      </div>

      <div className="space-y-6">
        <div className="card p-5">
          <ImagePicker
            label="Vehicle photo (optional)"
            deferred
            currentUrl={mediaUrl(vehicle?.imageUrl)}
            fallback={<VehicleFallback vehicleType={form.vehicleType} className="h-full" />}
            alt={`${form.make} ${form.model}`.trim() || 'Vehicle photo'}
            maxMb={5}
            maxDimension={1600}
            onChange={setPhoto}
            removeConfirm="The default illustration will be shown instead."
          />
        </div>
        <div className="card flex flex-col gap-2 p-5">
          <Button type="submit" loading={submitting} icon={Save} className="w-full">
            {vehicle ? 'Save changes' : 'Add vehicle'}
          </Button>
          <BackButton variant="button" label="Cancel" fallback={cancelTo} className="w-full" />
        </div>
      </div>
    </form>
  );
}
