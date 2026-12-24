import { PasswordField, useForm } from "../components/form.jsx";
import SheetDialog from "../components/SheetDialog.jsx";
import { api } from "../lib/api.js";

export default function ChangePassword({ page, onClose, onDone }) {
  const { form, busy, fields, message, onSubmit } = useForm(
    async ({ old, password }, close) => {
      try {
        await api("me/password", { method: "POST", json: { old, new: password } });
      } catch (e) {
        if (e.fields?.new) e.fields = { password: e.fields.new };
        throw e;
      }
      await close();
      onDone();
    },
    (values) => (values.password === values.again ? null : { again: "Hai mật khẩu chưa giống nhau." }),
  );
  return (
    <SheetDialog page={page} title="Đổi mật khẩu" onClose={onClose} onSubmit={onSubmit}>
      <div className="stack" ref={form}>
        {message && <p role="alert" className="alert">{message}</p>}
        <PasswordField id="old" label="Mật khẩu hiện tại" error={fields.old} autoComplete="current-password" />
        <PasswordField label="Mật khẩu mới" hint="Ít nhất 10 ký tự." error={fields.password} autoComplete="new-password" minLength={10} />
        <PasswordField id="again" label="Nhập lại mật khẩu mới" error={fields.again} autoComplete="new-password" />
        <p className="gps">Đổi xong, các máy khác đang đăng nhập tài khoản này sẽ bị đăng xuất.</p>
        <button className="cta press wide-button" disabled={busy}>{busy ? "Đang đổi…" : "Đổi mật khẩu"}</button>
      </div>
    </SheetDialog>
  );
}
