import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { toast } from 'react-toastify';
import AuthShell from './AuthShell';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/FormField';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../../services/api';

export function validatePassword(password) {
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Use at least one letter and one number.';
  return '';
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.';
    const pw = validatePassword(form.password);
    if (pw) next.password = pw;
    if (form.confirm !== form.password) next.confirm = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const { confirm, ...payload } = form;
      await register({ ...payload, name: payload.name.trim(), email: payload.email.trim() });
      toast.success('Account created. Add your first vehicle to get started!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Start tracking your vehicles in under a minute.">
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input label="Full name" required value={form.name} onChange={update('name')} error={errors.name} autoComplete="name" placeholder="e.g. Ayesha Khan" />
        <Input label="Email address" required type="email" value={form.email} onChange={update('email')} error={errors.email} autoComplete="email" placeholder="you@example.com" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Phone" value={form.phone} onChange={update('phone')} error={errors.phone} autoComplete="tel" placeholder="Optional" />
          <Input label="City" value={form.city} onChange={update('city')} error={errors.city} placeholder="Optional" />
        </div>
        <Input
          label="Password"
          required
          type="password"
          value={form.password}
          onChange={update('password')}
          error={errors.password}
          autoComplete="new-password"
          hint="At least 8 characters with a letter and a number."
        />
        <Input label="Confirm password" required type="password" value={form.confirm} onChange={update('confirm')} error={errors.confirm} autoComplete="new-password" />
        <Button type="submit" className="w-full" loading={submitting} icon={UserPlus}>
          Create account
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
