import { useState } from "react";
import CaptionField from "../components/CaptionField.jsx";
import PlaceField from "../components/PlaceField.jsx";
import SheetDialog from "../components/SheetDialog.jsx";
import { api } from "../lib/api.js";

export default function EditPost({ page, post, onClose, onDone, onExpired }) {
  const [caption, setCaption] = useState(post.caption);
  const [place, setPlace] = useState(post.location);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function save(event, close) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      onDone(await api(`posts/${post.id}`, { method: "PATCH", json: { caption, location: place } }));
    } catch (e) {
      if (e.status === 401) return onExpired(e.message);
      setError(e.message);
      return setBusy(false);
    }
    close();
  }

  return (
    <SheetDialog page={page} title="Sửa bài đăng" className="with-photo" onClose={onClose} onSubmit={save}>
      <div className="picker wide-only">
        <img className="backdrop" src={post.image_url} alt="" />
        <img className="preview" src={post.image_url} alt="" />
      </div>
      <div className="panel-side">
        <CaptionField value={caption} onChange={setCaption} />
        <PlaceField value={place} onChange={setPlace} />
        {error && <p role="alert" className="alert">{error}</p>}
        <button className="cta press wide-button" disabled={busy}>{busy ? "Đang lưu…" : "Lưu"}</button>
      </div>
    </SheetDialog>
  );
}
