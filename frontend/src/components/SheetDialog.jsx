import { useEffect, useId, useRef } from "react";
import { leave, lockPage } from "../lib/dialog.js";
import { Sheet } from "../lib/sheet.js";
import { Icon } from "./ui.jsx";

/** Hộp thoại chung: máy tính là hộp ở giữa, điện thoại là tấm trượt kéo xuống để đóng. */
export default function SheetDialog({ page, title, className = "", onClose, onLeaving, onSubmit, children }) {
  const dialog = useRef(null);
  const panel = useRef(null);
  const scrim = useRef(null);
  const sheet = useRef(null);
  const titleId = useId();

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

  async function close() {
    onLeaving?.();
    await (sheet.current ? sheet.current.close() : leave(panel.current, scrim.current));
    onClose();
  }

  const Panel = onSubmit ? "form" : "div";
  return (
    <dialog ref={dialog} className={`modal sheet ${className}`} aria-labelledby={titleId} onCancel={(e) => {
      if (e.target !== dialog.current) return; // hộp chọn file bị hủy cũng bắn ra sự kiện này
      e.preventDefault();
      close();
    }} onClose={onClose}>
      <div className="scrim" ref={scrim} onClick={close} />
      <Panel className="panel" ref={panel} onSubmit={onSubmit && ((e) => onSubmit(e, close))}>
        <div
          className="grip"
          onPointerDown={(e) => sheet.current?.grab(e)}
          onPointerMove={(e) => sheet.current?.drag(e)}
          onPointerUp={() => sheet.current?.drop(close)}
          onPointerCancel={() => sheet.current?.drop(close)}
        >
          <h1 id={titleId}>{title}</h1>
          <button type="button" className="shut-panel press" aria-label="Đóng" onClick={close}><Icon name="close" /></button>
        </div>
        {typeof children === "function" ? children(close) : children}
      </Panel>
    </dialog>
  );
}
