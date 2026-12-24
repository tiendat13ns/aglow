import { useEffect, useRef, useState } from "react";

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

export function PasswordField({ id = "password", label = "Mật khẩu", ...rest }) {
  const [shown, setShown] = useState(false);
  return (
    <Field id={id} label={label} type={shown ? "text" : "password"} required maxLength={128} {...rest}>
      <button type="button" className="show" aria-label={shown ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setShown(!shown)}>
        {shown ? "Ẩn" : "Hiện"}
      </button>
    </Field>
  );
}

/** Gửi form, giữ lỗi của từng ô và đưa con trỏ tới ô sai đầu tiên. */
export function useForm(send, check) {
  const form = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (error) form.current?.querySelector('[aria-invalid="true"]')?.focus();
  }, [error]);

  async function onSubmit(event, close) {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const wrong = check?.(values);
    if (wrong) return setError({ message: "", fields: wrong });
    setBusy(true);
    setError(null);
    try {
      await send(values, close);
    } catch (e) {
      setError({ message: e.message, fields: e.fields ?? {} });
      setBusy(false);
    }
  }
  const fields = error?.fields ?? {};
  // Lỗi đã hiện ngay dưới ô nhập thì không lặp lại ở trên
  const message = Object.keys(fields).length ? "" : error?.message;
  return { form, busy, fields, message, onSubmit };
}
