import { useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { Field, Logo } from "./ui.jsx";

function Door({ title, tiles, children }) {
  useEffect(() => {
    document.title = `${title} · aglow`;
  }, [title]);
  return (
    <div className="door">
      <div className="tiles" aria-hidden="true">
        {tiles.map((name) => <img key={name} className={`tile ${name}`} src={`/mau/${name}.svg`} alt="" />)}
      </div>
      <main className="door-card">
        <Logo size={34} />
        {children}
      </main>
    </div>
  );
}

function PasswordField({ id = "password", label = "Mật khẩu", ...rest }) {
  const [shown, setShown] = useState(false);
  return (
    <Field id={id} label={label} type={shown ? "text" : "password"} required {...rest}>
      <button type="button" className="show" aria-label={shown ? "Ẩn mật khẩu" : "Hiện mật khẩu"} onClick={() => setShown(!shown)}>
        {shown ? "Ẩn" : "Hiện"}
      </button>
    </Field>
  );
}

/** Gửi form, giữ lỗi của từng ô và đưa con trỏ tới ô sai đầu tiên. */
function useForm(send, check) {
  const form = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (error) form.current?.querySelector('[aria-invalid="true"]')?.focus();
  }, [error]);

  async function onSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const wrong = check?.(values);
    if (wrong) return setError({ message: "", fields: wrong });
    setBusy(true);
    setError(null);
    try {
      await send(values);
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

function Link({ to, go, children }) {
  return (
    <a href={to} onClick={(e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      go(to);
    }}>{children}</a>
  );
}

export function Login({ onEnter, go, notice }) {
  const { form, busy, message, onSubmit } = useForm(async (values) => {
    onEnter((await api("auth/login", { method: "POST", json: values })).user);
  });
  const alert = message || notice;
  return (
    <Door title="Đăng nhập" tiles={["den-long", "bien-sang", "ca-phe"]}>
      <div className="intro">
        <h1>Đăng nhập</h1>
        <p>Ảnh ở đây chỉ nhóm mình xem được.</p>
      </div>
      <form ref={form} onSubmit={onSubmit}>
        {alert && <p role="alert" className="alert">{alert}</p>}
        <Field id="username" label="Tên đăng nhập" autoComplete="username" autoCapitalize="none" spellCheck="false" required />
        <PasswordField autoComplete="current-password" />
        <button className="cta press" disabled={busy}>{busy ? "Đang vào…" : "Đăng nhập"}</button>
      </form>
      <div className="notes">
        <p>Có mã mời? <Link to="/dang-ky" go={go}>Tạo tài khoản</Link></p>
        <p>Quên mật khẩu? Nhắn người mời bạn để được đặt lại.</p>
      </div>
    </Door>
  );
}

export function Register({ onEnter, go }) {
  const { form, busy, fields, message, onSubmit } = useForm(
    async ({ again, tracking_consent, ...values }) => {
      const json = { ...values, tracking_consent: tracking_consent === "on" };
      onEnter((await api("auth/register", { method: "POST", json })).user);
    },
    (values) => (values.password === values.again ? null : { again: "Hai mật khẩu chưa giống nhau." }),
  );
  return (
    <Door title="Tạo tài khoản" tiles={["khu-tap-the", "ruong-lua"]}>
      <h1>Tạo tài khoản</h1>
      <form ref={form} onSubmit={onSubmit}>
        {message && <p role="alert" className="alert">{message}</p>}
        {/* Gửi bạn bè link /dang-ky?ma=XXXX thì ô này được điền sẵn */}
        <Field id="code" label="Mã mời" hint="Mỗi mã chỉ dùng được một lần." error={fields.code} defaultValue={new URLSearchParams(location.search).get("ma") ?? ""} autoComplete="off" autoCapitalize="characters" spellCheck="false" maxLength={30} required />
        <Field id="username" label="Tên đăng nhập" hint="Chữ thường không dấu, số và dấu chấm." error={fields.username} autoComplete="username" autoCapitalize="none" spellCheck="false" minLength={3} maxLength={30} required />
        <PasswordField hint="Ít nhất 10 ký tự." error={fields.password} autoComplete="new-password" minLength={10} maxLength={128} />
        <PasswordField id="again" label="Nhập lại mật khẩu" error={fields.again} autoComplete="new-password" maxLength={128} />
        <label className="consent">
          <input type="checkbox" name="tracking_consent" />
          <span>Cho phép aglow ghi lại ảnh tôi xem và thời gian xem để cải thiện trang. Không bắt buộc.</span>
        </label>
        <button className="cta press" disabled={busy}>{busy ? "Đang tạo…" : "Tạo tài khoản"}</button>
      </form>
      <div className="notes">
        <p>Đã có tài khoản? <Link to="/" go={go}>Đăng nhập</Link></p>
      </div>
    </Door>
  );
}
