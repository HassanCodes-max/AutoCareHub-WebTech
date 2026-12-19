import { useState } from 'react';
import { Save } from 'lucide-react';
import Button from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormField';
import { FUEL_TYPES, TRANSMISSIONS, VEHICLE_TYPES } from '../../utils/constants';
import { toInputDate } from '../../utils/format';
import VehicleImage from './VehicleImage';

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
  if (form.imageUrl && !/^https?:\/\/\S+$/i.test(form.imageUrl)) e.imageUrl = 'Image URL must start with http:// or https://';
  if (form.purchaseDate && Number(form.purchaseDate.slice(0, 4)) < year) e.purchaseDate = 'Purchase date cannot be before the manufacturing year.';
  return e;
}

export default function VehicleForm({ vehicle, onSubmit, submitting, serverErrors = {}, onCancel }) {
  const [form, setForm] = useState(() => fromVehicle(vehicle));
  const [errors, setErrors] = useState({});
  const allErrors = { ...serverErrors, ...errors };

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = validateVehicle(form);
    setErrors(next);
    if (Object.keys(next).length) return;
    onSubmit({
      ...form,
      make: form.make.trim(),
      model: form.model.trim(),
      registrationNumber: form.registrationNumber.trim().toUpperCase(),
      year: Number(form.year),
      currentMileage: Number(form.currentMileage),
      purchaseDate: form.purchaseDate || null,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-3">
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
          <Input label="Colour" value={form.color} onChange={update('color')} error={allErrors.color} placeholder="Optional" />
          <Input label="Purchase date" type="date" value={form.purchaseDate} onChange={update('purchaseDate')} error={allErrors.purchaseDate} />
        </div>
        <Textarea label="Notes" value={form.notes} onChange={update('notes')} error={allErrors.notes} placeholder="Anything worth remembering about this vehicle" />
      </div>

      <div className="space-y-6">
        <div className="card overflow-hidden">
          <VehicleImage key={form.imageUrl} vehicle={{ ...form, imageUrl: allErrors.imageUrl ? '' : form.imageUrl }} className="h-44" />
          <div className="p-5">
            <Input
              label="Image URL"
              value={form.imageUrl}
              onChange={update('imageUrl')}
              error={allErrors.imageUrl}
              placeholder="https://..."
              hint="Optional link to a photo of the vehicle."
            />
          </div>
        </div>
        <div className="card flex flex-col gap-2 p-5">
          <Button type="submit" loading={submitting} icon={Save} className="w-full">
            {vehicle ? 'Save changes' : 'Add vehicle'}
          </Button>
          <Button variant="secondary" onClick={onCancel} className="w-full">
            Cancel
          </Button>
        </div>
      </div>
    </form>
  );
}
