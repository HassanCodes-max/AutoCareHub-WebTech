import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { toast } from 'react-toastify';
import AuthShell from './AuthShell';
import Button from '../../components/ui/Button';
import { Input, PasswordInput, focusFirstError } from '../../components/ui/FormField';
import PhoneInput, { toE164, validatePhone } from '../../components/ui/PhoneInput';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../../services/api';
import { EMAIL_PATTERN } from './Login';

export const PASSWORD_HINT = 'At least 8 characters, including a letter and a number.';

// Same rules as the server (backend/routes/validators.js).
export function validatePassword(password) {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (password.length > 128) return 'Password cannot be longer than 128 characters.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Use at least one letter and one number.';
  return '';
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const formRef = useRef(null);
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: '' }));
  };
  const update = (field) => (e) => set(field, e.target.value);

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter your full name (at least 2 characters).';
    if (!form.email.trim()) next.email = 'Email address is required.';
    else if (!EMAIL_PATTERN.test(form.email.trim())) next.email = 'Please enter a valid email address, e.g. name@example.com.';
    const phone = validatePhone(form.phone);
    if (phone) next.phone = phone;
    const pw = validatePassword(form.password);
    if (pw) next.password = pw;
    if (!form.confirm) next.confirm = 'Please re-enter your password.';
    else if (form.confirm !== form.password) next.confirm = 'Passwords do not match.';
    setErrors(next);
    if (Object.keys(next).length) focusFirstError(formRef.current);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || !validate()) return;
    setSubmitting(true);
    try {
      const { confirm, ...payload } = form;
      await register({
        ...payload,
        name: payload.name.trim(),
        email: payload.email.trim(),
        city: payload.city.trim(),
        phone: toE164(payload.phone),
      });
      toast.success('Account created. Add your first vehicle to get started!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Start tracking your vehicles in under a minute.">
      <form ref={formRef} onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Full name"
          required
          name="name"
          value={form.name}
          onChange={update('name')}
          error={errors.name}
          autoComplete="name"
          placeholder="Enter your full name"
        />
        <Input
          label="Email address"
          required
          type="email"
          name="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          value={form.email}
          onChange={update('email')}
          error={errors.email}
          autoComplete="email"
          placeholder="name@example.com"
          hint="Maintenance reminder emails are sent to this address."
        />
        <PhoneInput label="Mobile number (optional)" value={form.phone} onChange={(v) => set('phone', v)} error={errors.phone} />
        <Input label="City (optional)" name="city" value={form.city} onChange={update('city')} error={errors.city} autoComplete="address-level2" placeholder="e.g. Islamabad" />
        <PasswordInput
          label="Password"
          required
          name="new-password"
          value={form.password}
          onChange={update('password')}
          error={errors.password}
          autoComplete="new-password"
          placeholder="Create a password"
          hint={PASSWORD_HINT}
        />
        <PasswordInput
          label="Confirm password"
          required
          name="confirm-password"
          value={form.confirm}
          onChange={update('confirm')}
          error={errors.confirm}
          autoComplete="new-password"
          placeholder="Re-enter your password"
        />
        <Button type="submit" className="w-full" loading={submitting} icon={UserPlus}>
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
        <p className="text-center text-xs text-muted">
          Fields marked <span className="text-danger-500">*</span> are required.
        </p>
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
