import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api.js";
import { leave, lockPage } from "../lib/dialog.js";

export default function ConfirmDelete({ post, onClose, onDone, onExpired }) {
  const dialog = useRef(null);
  const panel = useRef(null);
  const scrim = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal();
    return lockPage();
  }, []);

  const close = () => leave(panel.current, scrim.current).then(onClose);

  async function remove() {
    setBusy(true);
    setError("");
    try {
      await api(`posts/${post.id}`, { method: "DELETE" });
    } catch (e) {
      if (e.status === 401) return onExpired(e.message);
      if (e.status !== 404) {
        setError(e.message);
        return setBusy(false);
      }
    }
    await leave(panel.current, scrim.current);
    onDone();
    onClose();
  }

  return (
    <dialog ref={dialog} className="modal" aria-labelledby="confirm-title" onClose={onClose} onCancel={(e) => {
      e.preventDefault();
      close();
    }}>
      <div className="scrim" ref={scrim} onClick={close} />
      <div className="confirm" ref={panel}>
        <img src={post.image_url} alt="" />
        <h2 id="confirm-title">Xóa ảnh này?</h2>
        <p>Ảnh, lượt thích và bình luận sẽ mất hẳn, không lấy lại được.</p>
        {error && <p role="alert" className="alert">{error}</p>}
        <div className="confirm-buttons">
          <button type="button" className="soft press" autoFocus onClick={close}>Giữ lại</button>
          <button type="button" className="cta bad press" disabled={busy} onClick={remove}>{busy ? "Đang xóa…" : "Xóa ảnh"}</button>
        </div>
      </div>
    </dialog>
  );
}
