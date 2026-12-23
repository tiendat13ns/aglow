export function Logo({ size = 29 }) {
  return (
    <span className="logo" style={{ fontSize: size }}>
      <img src="/logo-nho-192.png" alt="" />
      <span>aglow</span>
    </span>
  );
}

export const Plus = () => (
  <svg aria-hidden="true" width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
    <path d="M9 2v14M2 9h14" />
  </svg>
);

const COLORS = ["#ffd9a6", "#bfe8dc", "#e6cfff", "#ffd0dc", "#cfe0ff", "#e3ecb5"];

export function Avatar({ name, size = 44 }) {
  const sum = [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return (
    <span aria-hidden="true" className="avatar" style={{ width: size, height: size, fontSize: size * 0.42, background: COLORS[sum % COLORS.length] }}>
      {name[0].toUpperCase()}
    </span>
  );
}

export function Field({ id, label, hint, error, children, ...input }) {
  const note = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field-box">
        <input id={id} name={id} aria-invalid={error ? true : undefined} aria-describedby={note} {...input} />
        {children}
      </div>
      {hint && !error && <p id={`${id}-hint`} className="hint">{hint}</p>}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}
