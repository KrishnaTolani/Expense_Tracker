import { useEffect, useState } from 'react';
import Field from './Field.jsx';

const emptyForm = { amount: '', category: '', date: '', note: '' };

/**
 * Modal form for creating or editing an expense. `expense` null => create.
 * Validation mirrors the backend rules so mistakes are caught client-side too.
 */
export default function ExpenseForm({ expense, categories, onClose, onSubmit }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (expense) {
      setForm({
        amount: String(expense.amount),
        category: expense.category,
        date: new Date(expense.date).toISOString().slice(0, 10),
        note: expense.note || ''
      });
    } else {
      setForm({ ...emptyForm, date: new Date().toISOString().slice(0, 10) });
    }
  }, [expense]);

  const handleChange = (event) => {
    setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));
  };

  const validate = () => {
    const next = {};
    const amount = Number(form.amount);
    if (!form.amount || Number.isNaN(amount) || amount < 0.01 || amount > 1_000_000) {
      next.amount = 'Amount must be between 0.01 and 1000000';
    }
    if (!categories.includes(form.category)) next.category = 'Pick a category';
    if (!form.date) next.date = 'Date is required';
    if (form.note.length > 200) next.note = 'Note must be at most 200 characters';
    return next;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await onSubmit({
        amount: Number(form.amount),
        category: form.category,
        date: new Date(`${form.date}T12:00:00`).toISOString(),
        note: form.note.trim()
      });
      onClose();
    } catch (err) {
      setFormError(err.message);
      if (err.details) setErrors(err.details);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <section className="modal">
        <header className="modal-head">
          <h2>{expense ? 'Edit expense' : 'Add expense'}</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        {formError ? <p className="banner banner-error">{formError}</p> : null}
        <form onSubmit={handleSubmit} noValidate>
          <Field label="Amount" name="amount" type="number" step="0.01" min="0.01" value={form.amount} onChange={handleChange} error={errors.amount} />
          <label className="field">
            <span>Category</span>
            <select name="category" value={form.category} onChange={handleChange} className={errors.category ? 'invalid' : undefined}>
              <option value="">Select…</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {errors.category ? <span className="field-error">{errors.category}</span> : null}
          </label>
          <Field label="Date" name="date" type="date" value={form.date} onChange={handleChange} error={errors.date} />
          <Field label="Note (optional)" name="note" value={form.note} onChange={handleChange} error={errors.note} maxLength={200} />
          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving…' : 'Save expense'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
