import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormField';
import { expenseApi, getErrorMessage, getFieldErrors } from '../../services/api';
import { EXPENSE_CATEGORIES } from '../../utils/constants';
import { toInputDate, todayInput } from '../../utils/format';

const EMPTY = { vehicle: '', category: 'Fuel', amount: '', date: '', description: '' };

export default function ExpenseFormModal({ open, onClose, onSaved, expense, vehicleOptions, defaultVehicle = '' }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      expense
        ? {
            vehicle: expense.vehicle?._id || expense.vehicle,
            category: expense.category,
            amount: expense.amount,
            date: toInputDate(expense.date),
            description: expense.description || '',
          }
        : { ...EMPTY, date: todayInput(), vehicle: defaultVehicle || vehicleOptions[0]?.value || '' }
    );
  }, [open, expense, defaultVehicle, vehicleOptions]);

  const update = (field) => (e) => {
    const { value } = e.target;
    setForm((f) => ({ ...f, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.vehicle) next.vehicle = 'Select a vehicle.';
    if (!(Number(form.amount) > 0)) next.amount = 'Enter an amount greater than 0.';
    if (!form.date) next.date = 'Select a date.';
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    const payload = { ...form, amount: Number(form.amount), description: form.description.trim() };
    try {
      const res = expense ? await expenseApi.update(expense._id, payload) : await expenseApi.create(payload);
      toast.success(expense ? 'Expense updated.' : 'Expense added.');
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
      title={expense ? 'Edit expense' : 'Add expense'}
      description="Maintenance costs are added automatically from service records."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="expense-form" loading={saving}>
            {expense ? 'Save changes' : 'Add expense'}
          </Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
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
        <Select label="Category" required value={form.category} onChange={update('category')} options={EXPENSE_CATEGORIES} error={errors.category} />
        <Input label="Amount (Rs)" required type="number" min="1" step="any" value={form.amount} onChange={update('amount')} error={errors.amount} placeholder="e.g. 5000" />
        <Input label="Date" required type="date" value={form.date} onChange={update('date')} error={errors.date} />
        <Input label="Description" value={form.description} onChange={update('description')} error={errors.description} placeholder="Optional" />
      </form>
    </Modal>
  );
}
