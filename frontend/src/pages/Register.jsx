import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Field from '../components/Field.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const validate = () => {
    const errors = {};
    if (form.name.trim().length < 2) errors.name = 'Name must be at least 2 characters';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.email = 'Enter a valid email address';
    if (form.password.length < 8) errors.password = 'Password must be at least 8 characters';
    else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      errors.password = 'Password must contain a letter and a number';
    }
    if (form.confirm !== form.password) errors.confirm = 'Passwords do not match';
    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate('/');
    } catch (err) {
      setFormError(err.message);
      if (err.details) setFieldErrors(err.details);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-card">
      <h1>Create your account</h1>
      <p className="muted">Start tracking expenses in under a minute.</p>
      {formError ? <p className="banner banner-error">{formError}</p> : null}
      <form onSubmit={handleSubmit} noValidate>
        <Field label="Name" name="name" value={form.name} onChange={handleChange} error={fieldErrors.name} autoComplete="name" />
        <Field label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={fieldErrors.email} autoComplete="email" />
        <Field label="Password" name="password" type="password" value={form.password} onChange={handleChange} error={fieldErrors.password} autoComplete="new-password" />
        <Field label="Confirm password" name="confirm" type="password" value={form.confirm} onChange={handleChange} error={fieldErrors.confirm} autoComplete="new-password" />
        <button className="btn btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="muted">
        Already registered? <Link to="/login">Sign in</Link>
      </p>
    </section>
  );
}
