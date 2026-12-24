import { useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import { leave, lockPage } from "./dialog.js";
import { Sheet } from "./sheet.js";
import { Icon } from "./ui.jsx";

const MAX_BYTES = 15 * 1024 * 1024;
const MAX_CAPTION = 200;

export default function Upload({ page, onClose, onDone, onExpired }) {
  const dialog = useRef(null);
  const panel = useRef(null);
  const scrim = useRef(null);
  const input = useRef(null);
  const sheet = useRef(null);
  const request = useRef(null);
  const [photo, setPhoto] = useState(null); // { file, url }
  const [caption, setCaption] = useState("");
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const narrow = matchMedia("(max-width: 720px)").matches;
    const unlock = narrow ? lockPage("sheet-open") : lockPage();
    if (!dialog.current.open) dialog.current.showModal();
    if (narrow) {
      sheet.current = new Sheet({ panel: panel.current, scrim: scrim.current, page: page.current });
      sheet.current.open();
    }
    return () => {
      sheet.current?.destroy();
      sheet.current = null;
      unlock();
    };
  }, [page]);

  useEffect(() => () => {
    if (photo) URL.revokeObjectURL(photo.url);
  }, [photo]);

  async function close() {
    request.current?.abort();
    await (sheet.current ? sheet.current.close() : leave(panel.current, scrim.current));
    onClose();
  }

  function choose(file) {
    if (!file) return;
    setError("");
    if (!["image/jpeg", "image/png"].includes(file.type)) return setError("Chỉ đăng được ảnh JPG hoặc PNG.");
    if (file.size > MAX_BYTES) return setError("Ảnh nặng quá 15 MB. Bạn chọn ảnh nhẹ hơn nhé.");
    setPhoto({ file, url: URL.createObjectURL(file) });
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!photo) return setError("Bạn chưa chọn ảnh.");
    const form = new FormData();
    form.append("image", photo.file);
    form.append("caption", caption);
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
    <dialog ref={dialog} className="modal upload" aria-labelledby="upload-title" onCancel={(e) => {
      if (e.target !== dialog.current) return; // hộp chọn file bị hủy cũng bắn ra sự kiện này
      e.preventDefault();
      close();
    }} onClose={onClose}>
      <div className="scrim" ref={scrim} onClick={close} />
      <form className="upload-panel" ref={panel} onSubmit={submit}>
        <div
          className="grip"
          onPointerDown={(e) => sheet.current?.grab(e)}
          onPointerMove={(e) => sheet.current?.drag(e)}
          onPointerUp={() => sheet.current?.drop(close)}
          onPointerCancel={() => sheet.current?.drop(close)}
        >
          <h1 id="upload-title">Đăng ảnh</h1>
          <button type="button" className="soft press narrow-only" onClick={close}>Hủy</button>
        </div>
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
        <div className="upload-side">
          <div className="field">
            <label htmlFor="caption">Chú thích</label>
            <textarea id="caption" rows="4" maxLength={MAX_CAPTION} value={caption} onChange={(e) => setCaption(e.target.value)} />
            <p className="hint">{caption.length}/{MAX_CAPTION} ký tự</p>
          </div>
          <p className="gps">Vị trí chụp (GPS) trong ảnh sẽ được xóa trước khi mọi người nhìn thấy.</p>
          {error && <p role="alert" className="alert">{error}</p>}
          <div className="upload-buttons">
            <button className="cta press" disabled={busy}>{busy ? "Đang đăng…" : "Đăng ảnh"}</button>
            <button type="button" className="soft press wide-only" onClick={close}>Hủy</button>
          </div>
        </div>
      </form>
    </dialog>
  );
}
