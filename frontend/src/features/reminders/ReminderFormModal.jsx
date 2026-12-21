import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/FormField';
import { reminderApi, getErrorMessage, getFieldErrors } from '../../services/api';
import { SERVICE_TYPES } from '../../utils/constants';
import { toInputDate } from '../../utils/format';

const EMPTY = { vehicle: '', title: '', serviceType: '', description: '', dueDate: '', dueMileage: '', emailEnabled: true };

export default function ReminderFormModal({ open, onClose, onSaved, reminder, vehicleOptions, defaultVehicle = '' }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      reminder
        ? {
            vehicle: reminder.vehicle?._id || reminder.vehicle,
            title: reminder.title,
            serviceType: reminder.serviceType || '',
            description: reminder.description || '',
            dueDate: toInputDate(reminder.dueDate),
            dueMileage: reminder.dueMileage ?? '',
            emailEnabled: reminder.emailEnabled !== false,
          }
        : { ...EMPTY, vehicle: defaultVehicle || vehicleOptions[0]?.value || '' }
    );
  }, [open, reminder, defaultVehicle, vehicleOptions]);

  const update = (field) => (e) => {
    const { value } = e.target;
    setForm((f) => ({ ...f, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.vehicle) next.vehicle = 'Select a vehicle.';
    if (form.title.trim().length < 2) next.title = 'Enter a title.';
    if (!form.dueDate && form.dueMileage === '') next.dueDate = 'Set a due date, a due mileage, or both.';
    if (form.dueMileage !== '' && Number(form.dueMileage) < 0) next.dueMileage = 'Mileage cannot be negative.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    const payload = { ...form, title: form.title.trim(), dueMileage: form.dueMileage === '' ? '' : Number(form.dueMileage) };
    try {
      const res = reminder ? await reminderApi.update(reminder._id, payload) : await reminderApi.create(payload);
      toast.success(reminder ? 'Reminder updated.' : 'Reminder created.');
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
      title={reminder ? 'Edit reminder' : 'New reminder'}
      description="Reminders can be based on a date, a mileage, or both - whichever comes first."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="reminder-form" loading={saving}>
            {reminder ? 'Save changes' : 'Create reminder'}
          </Button>
        </>
      }
    >
      <form id="reminder-form" onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Select
          label="Vehicle"
          required
          className="sm:col-span-2"
          value={form.vehicle}
          onChange={update('vehicle')}
          options={vehicleOptions}
          placeholder="Select a vehicle"
          error={errors.vehicle}
        />
        <Input label="Title" required className="sm:col-span-2" value={form.title} onChange={update('title')} error={errors.title} placeholder="e.g. Oil change" />
        <Select label="Service type" value={form.serviceType} onChange={update('serviceType')} options={SERVICE_TYPES} placeholder="None" />
        <div className="hidden sm:block" />
        <Input label="Due date" type="date" value={form.dueDate} onChange={update('dueDate')} error={errors.dueDate} />
        <Input
          label="Due mileage (km)"
          type="number"
          min="0"
          value={form.dueMileage}
          onChange={update('dueMileage')}
          error={errors.dueMileage}
          placeholder="e.g. 60000"
        />
        <Textarea
          label="Notes"
          className="sm:col-span-2"
          value={form.description}
          onChange={update('description')}
          rows={2}
          placeholder="e.g. Use 5W-30 synthetic oil"
        />
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 sm:col-span-2">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 rounded border-line accent-brand-500"
            checked={form.emailEnabled}
            onChange={(e) => setForm((f) => ({ ...f, emailEnabled: e.target.checked }))}
          />
          <span>
            <span className="block text-sm font-medium text-heading">Email me about this reminder</span>
            <span className="block text-xs text-muted">
              Sent to your account email before and on the due date (timing is set in My Profile → Email reminders).
            </span>
          </span>
        </label>
      </form>
    </Modal>
  );
}
