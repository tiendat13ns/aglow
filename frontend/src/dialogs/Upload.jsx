import { useEffect, useRef, useState } from "react";
import CaptionField from "../components/CaptionField.jsx";
import PlaceField from "../components/PlaceField.jsx";
import SheetDialog from "../components/SheetDialog.jsx";
import { Icon } from "../components/ui.jsx";
import { api } from "../lib/api.js";
import { checkPhoto } from "../lib/photo.js";

export default function Upload({ page, onClose, onDone, onExpired }) {
  const input = useRef(null);
  const request = useRef(null);
  const [photo, setPhoto] = useState(null); // { file, url }
  const [caption, setCaption] = useState("");
  const [place, setPlace] = useState("");
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.url);
  }, [photo]);

  function choose(file) {
    if (!file) return;
    const wrong = checkPhoto(file);
    setError(wrong);
    if (!wrong) setPhoto({ file, url: URL.createObjectURL(file) });
  }

  async function submit(event, close) {
    event.preventDefault();
    if (busy) return;
    if (!photo) return setError("Bạn chưa chọn ảnh.");
    const form = new FormData();
    form.append("image", photo.file);
    form.append("caption", caption);
    form.append("location", place);
    request.current = new AbortController();
    setBusy(true);
    setError("");
    try {
      onDone(await api("posts", { method: "POST", form, signal: request.current.signal }));
    } catch (e) {
      if (e.name === "AbortError") return;
      if (e.status === 401) return onExpired(e.message);
      setError(e.message);
      return setBusy(false);
    }
    request.current = null;
    close();
  }

  return (
    <SheetDialog page={page} title="Đăng ảnh" className="with-photo" onClose={onClose} onLeaving={() => request.current?.abort()} onSubmit={submit}>
      <div
        className="picker"
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (!busy) choose(e.dataTransfer.files[0]);
        }}
      >
        {photo ? (
          <>
            <img className="backdrop" src={photo.url} alt="" />
            <img className="preview" src={photo.url} alt="Ảnh sắp đăng" onError={() => {
              setPhoto(null);
              setError("Không đọc được ảnh này. Bạn chọn ảnh khác nhé.");
            }} />
            {!busy && <button type="button" className="remove press" onClick={() => setPhoto(null)}>Bỏ ảnh này</button>}
          </>
        ) : (
          <div className={`pick${over ? " over" : ""}`}>
            <Icon name="photo" size={56} />
            <button type="button" className="cta press" onClick={() => input.current.click()}>Chọn ảnh từ máy</button>
            <p><span className="wide-only">Hoặc kéo ảnh thả vào đây. </span>JPG hoặc PNG, tối đa 15 MB.</p>
          </div>
        )}
        <input ref={input} type="file" accept="image/jpeg,image/png" hidden onChange={(e) => {
          choose(e.target.files[0]);
          e.target.value = ""; // để chọn lại đúng ảnh vừa bỏ
        }} />
      </div>
      <div className="panel-side">
        <CaptionField value={caption} onChange={setCaption} />
        <PlaceField value={place} onChange={setPlace} />
        <p className="gps">Vị trí GPS lưu trong ảnh luôn được xóa. Mọi người chỉ thấy địa điểm bạn chọn ở trên.</p>
        {error && <p role="alert" className="alert">{error}</p>}
        <button className="cta press wide-button" disabled={busy}>{busy ? "Đang đăng…" : "Đăng ảnh"}</button>
      </div>
    </SheetDialog>
  );
}
