import { useEffect, useRef } from "react";
import { Field, PasswordField, useForm } from "../components/form.jsx";
import { Logo } from "../components/ui.jsx";
import { api } from "../lib/api.js";
import { Link } from "../lib/router.jsx";
import { calm, Spring } from "../lib/spring.js";

function Door({ title, tiles, children }) {
  useEffect(() => {
    document.title = `${title} · aglow`;
  }, [title]);

  // Ảnh nghiêng nhẹ theo con trỏ, tấm gần dịch nhiều hơn tấm xa
  const stage = useRef(null);
  useEffect(() => {
    const element = stage.current;
    const x = new Spring(0, (v) => element.style.setProperty("--x", `${v}px`), 0.1);
    const y = new Spring(0, (v) => element.style.setProperty("--y", `${v}px`), 0.1);
    const follow = (e) => {
      if (e.pointerType !== "mouse" || calm()) return;
      x.to((0.5 - e.clientX / innerWidth) * 28, { response: 0.8 });
      y.to((0.5 - e.clientY / innerHeight) * 28, { response: 0.8 });
    };
    addEventListener("pointermove", follow);
    return () => {
      removeEventListener("pointermove", follow);
      x.stop();
      y.stop();
    };
  }, []);

  return (
    <div className="door">
      <div className="tiles" aria-hidden="true" ref={stage}>
        {tiles.map((name) => <img key={name} className={`tile ${name}`} src={`/mau/${name}.jpg`} alt="" />)}
      </div>
      <main className="door-card">
        <Logo size={30} />
        {children}
      </main>
    </div>
  );
}

export function Login({ onEnter, notice }) {
  const { form, busy, message, onSubmit } = useForm(async (values) => {
    onEnter((await api("auth/login", { method: "POST", json: values })).user);
  });
  const alert = message || notice;
  return (
    <Door title="Đăng nhập" tiles={["hoang-hon", "thuyen", "hoa"]}>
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
        <p>Có mã mời? <Link to="/dang-ky">Tạo tài khoản</Link></p>
        <p>Quên mật khẩu? Nhắn người mời bạn để được đặt lại.</p>
      </div>
    </Door>
  );
}

export function Register({ onEnter }) {
  const { form, busy, fields, message, onSubmit } = useForm(
    async ({ again, tracking_consent, ...values }) => {
      const json = { ...values, tracking_consent: tracking_consent === "on" };
      onEnter((await api("auth/register", { method: "POST", json })).user);
    },
    (values) => (values.password === values.again ? null : { again: "Hai mật khẩu chưa giống nhau." }),
  );
  return (
    <Door title="Tạo tài khoản" tiles={["den-long", "ruong", "hang-hoa"]}>
      <h1>Tạo tài khoản</h1>
      <form ref={form} onSubmit={onSubmit}>
        {message && <p role="alert" className="alert">{message}</p>}
        {/* Gửi bạn bè link /dang-ky?ma=XXXX thì ô này được điền sẵn */}
        <Field id="code" label="Mã mời" hint="Mỗi mã chỉ dùng được một lần." error={fields.code} defaultValue={new URLSearchParams(location.search).get("ma") ?? ""} autoComplete="off" autoCapitalize="characters" spellCheck="false" maxLength={30} required />
        <Field id="username" label="Tên đăng nhập" hint="Chữ thường không dấu, số và dấu chấm." error={fields.username} autoComplete="username" autoCapitalize="none" spellCheck="false" minLength={3} maxLength={30} required />
        <PasswordField hint="Ít nhất 10 ký tự." error={fields.password} autoComplete="new-password" minLength={10} />
        <PasswordField id="again" label="Nhập lại mật khẩu" error={fields.again} autoComplete="new-password" />
        <label className="consent">
          <input type="checkbox" name="tracking_consent" />
          <span>Cho phép aglow ghi lại ảnh tôi xem và thời gian xem để cải thiện trang. Không bắt buộc.</span>
        </label>
        <button className="cta press" disabled={busy}>{busy ? "Đang tạo…" : "Tạo tài khoản"}</button>
      </form>
      <div className="notes">
        <p>Đã có tài khoản? <Link to="/">Đăng nhập</Link></p>
      </div>
    </Door>
  );
}
