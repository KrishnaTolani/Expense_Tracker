/** Labeled input with optional per-field error text from the API details map. */
export default function Field({ label, name, type = 'text', value, onChange, error, ...rest }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        value={value}
        onChange={onChange}
        className={error ? 'invalid' : undefined}
        {...rest}
      />
      {error ? <span className="field-error">{error}</span> : null}
    </label>
  );
}
