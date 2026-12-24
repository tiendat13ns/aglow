import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { lockPage } from "../lib/dialog.js";
import { project, Spring, Tracker } from "../lib/spring.js";
import { timeLabel } from "../lib/time.js";
import { CommentButton, ownerItems } from "./Post.jsx";
import { Avatar, Icon, LikeButton, Menu } from "./ui.jsx";

/** Khung ảnh lớn nhất vừa màn hình, chừa chỗ cho nút và chú thích. */
function fit(post) {
  const narrow = innerWidth <= 720;
  const [side, top, bottom] = narrow ? [12, 72, 150] : [96, 40, 130];
  const ratio = post.width / post.height;
  const room = innerHeight - top - bottom;
  const width = Math.min(innerWidth - side * 2, room * ratio);
  const height = width / ratio;
  return { width, height, left: (innerWidth - width) / 2, top: top + (room - height) / 2 };
}

/** Xem ảnh toàn màn hình. Ảnh bay lên từ chỗ của nó trên trang, kéo xuống thì bay về. */
export default function Viewer({ posts, id, thumbs, onMove, onClose, onLike, onAct }) {
  const index = posts.findIndex((post) => post.id === id);
  const post = posts[index];
  const dialog = useRef(null);
  const image = useRef(null);
  const veil = useRef(null);
  const chrome = useRef(null);
  const drag = useRef(null);
  const lastTap = useRef(0);
  const motion = useRef(null);
  const [frame, setFrame] = useState(() => fit(post));
  const [burst, setBurst] = useState(null);

  if (!motion.current) {
    const paint = () => {
      const { x, y, scale, open, crop, trim } = motion.current;
      if (!image.current) return;
      const shown = Math.max(0, Math.min(1, open.value));
      image.current.style.transform = `translate(${x.value}px, ${y.value}px) scale(${scale.value})`;
      // Lúc nằm trên trang ảnh có thể bị cắt bớt, mở ra thì hiện dần cho đủ
      image.current.style.clipPath = `inset(${crop.value * 100}% ${trim.value * 100}% round ${20 / scale.value}px)`;
      veil.current.style.opacity = shown;
      chrome.current.style.opacity = shown ** 3;
    };
    motion.current = {
      x: new Spring(0, paint),
      y: new Spring(0, paint),
      scale: new Spring(1, paint, 0.001),
      open: new Spring(0, paint, 0.004),
      crop: new Spring(0, paint, 0.001), // phần bị cắt ở trên và dưới
      trim: new Spring(0, paint, 0.001), // phần bị cắt ở hai bên
      paint,
    };
  }

  /** Vị trí của ảnh trên trang, tính so với khung lớn. */
  function fromThumb() {
    const box = thumbs.current.get(id)?.getBoundingClientRect();
    if (!box) return { x: 0, y: 40, scale: 0.9, crop: 0, trim: 0 };
    const small = Math.max(box.width / frame.width, box.height / frame.height);
    return {
      x: box.left + box.width / 2 - frame.left - frame.width / 2,
      y: box.top + box.height / 2 - frame.top - frame.height / 2,
      scale: small,
      crop: (1 - box.height / (frame.height * small)) / 2,
      trim: (1 - box.width / (frame.width * small)) / 2,
    };
  }

  function settle(options) {
    const { x, y, scale, open, crop, trim } = motion.current;
    crop.to(0);
    trim.to(0);
    x.to(0, options);
    y.to(0, options);
    scale.to(1, { response: 0.38 });
    open.to(1);
  }

  useLayoutEffect(() => {
    const { x, y, scale, open, crop, trim } = motion.current;
    const unlock = lockPage();
    if (!dialog.current.open) dialog.current.showModal();
    const start = fromThumb();
    x.set(start.x);
    y.set(start.y);
    scale.set(start.scale);
    crop.set(start.crop);
    trim.set(start.trim);
    open.set(0);
    settle({ response: 0.42 });
    return () => {
      for (const spring of [x, y, scale, open, crop, trim]) spring.stop();
      unlock();
    };
    // Chỉ chạy lúc mở
  }, []);

  // Ảnh trên trang tạm ẩn, vì nó đang ở đây
  useLayoutEffect(() => {
    const thumb = thumbs.current.get(id);
    thumb?.classList.add("away");
    motion.current.paint();
    return () => thumb?.classList.remove("away");
  }, [id, thumbs]);

  useEffect(() => {
    const onResize = () => setFrame(fit(post));
    addEventListener("resize", onResize);
    return () => removeEventListener("resize", onResize);
  }, [post]);

  async function close() {
    const { x, y, scale, open, crop, trim } = motion.current;
    const thumb = thumbs.current.get(id);
    if (thumb) {
      const box = thumb.getBoundingClientRect();
      if (box.bottom < 80 || box.top > innerHeight - 80) thumb.scrollIntoView({ block: "center", behavior: "instant" });
    }
    const end = fromThumb();
    const options = { response: 0.36 };
    // Bắt lại ảnh giữa chừng thì các lò xo bị dừng, đoạn dưới không chạy nữa
    await Promise.all([x.to(end.x, options), y.to(end.y, options), scale.to(end.scale, { ...options, velocity: 0 }), open.to(0, options), crop.to(end.crop, options), trim.to(end.trim, options)]);
    flushSync(onClose); // khung này phải đóng hẳn thì trang phía sau mới nhận được tiêu điểm
    thumb?.focus({ preventScroll: true });
  }

  const act = (kind) => close().then(() => onAct(kind, post));

  function move(step) {
    const next = posts[index + step];
    if (!next) return;
    const { x, y, scale } = motion.current;
    setFrame(fit(next));
    onMove(next.id);
    y.set(0);
    scale.set(1);
    x.set(step * 90);
    x.velocity = 0;
    x.to(0);
  }

  function press(e) {
    if (e.button || e.target.closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    for (const spring of Object.values(motion.current).filter((part) => part instanceof Spring)) spring.stop();
    drag.current = { x: e.clientX, y: e.clientY, moving: false, onImage: e.target === image.current, tracker: new Tracker() };
  }

  function pull(e) {
    const d = drag.current;
    if (!d) return;
    const { x, y, scale, open } = motion.current;
    const center = { x: frame.left + frame.width / 2, y: frame.top + frame.height / 2 };
    if (!d.moving) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
      d.moving = true;
      // Nhớ điểm đang nắm trên ảnh, để ảnh thu nhỏ quanh đúng ngón tay
      d.grip = { x: (e.clientX - center.x - x.value) / scale.value, y: (e.clientY - center.y - y.value) / scale.value };
      d.from = { y: e.clientY, scale: scale.value };
    }
    const down = Math.max(0, e.clientY - d.from.y) / innerHeight;
    scale.set(d.from.scale * (1 - 0.45 * Math.min(1, down)));
    x.set(e.clientX - center.x - scale.value * d.grip.x);
    y.set(e.clientY - center.y - scale.value * d.grip.y);
    open.set(1 - 0.8 * Math.min(1, down * 1.6));
    d.tracker.add(x.value, y.value);
  }

  function release(e) {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    if (!d.moving) return tap(e, d);
    const speed = d.tracker.velocity();
    motion.current.x.velocity = speed.x;
    motion.current.y.velocity = speed.y;
    if (e.type !== "pointercancel" && speed.y > -100 && motion.current.y.value + project(speed.y) > innerHeight * 0.3) close();
    else settle({ damping: 0.82, response: 0.34 });
  }

  function tap(e, d) {
    if (!d.onImage) return close();
    if (e.type === "pointercancel") return settle();
    settle();
    const now = performance.now();
    if (now - lastTap.current < 320) {
      lastTap.current = 0;
      setBurst({ key: now, left: e.clientX, top: e.clientY });
      if (!post.liked) onLike(post);
    } else lastTap.current = now;
  }

  return (
    <dialog
      ref={dialog}
      className="viewer"
      aria-label={`Ảnh của ${post.author}`}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClose={onClose}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") move(-1);
        if (e.key === "ArrowRight") move(1);
      }}
    >
      <div className="veil" ref={veil}><img src={post.image_url} alt="" /></div>
      <div className="stage" onPointerDown={press} onPointerMove={pull} onPointerUp={release} onPointerCancel={release}>
        <img key={post.id} ref={image} src={post.image_url} alt={post.caption || `Ảnh của ${post.author}`} draggable="false" style={frame} />
      </div>
      {burst && <span key={burst.key} className="burst" style={{ left: burst.left, top: burst.top }}><Icon name="heart" size={110} /></span>}
      <div className="chrome" ref={chrome}>
        <button type="button" className="round press shut" aria-label="Đóng" onClick={close}><Icon name="close" /></button>
        <button type="button" className="round press before" aria-label="Ảnh trước" disabled={index === 0} onClick={() => move(-1)}><Icon name="left" size={24} /></button>
        <button type="button" className="round press after" aria-label="Ảnh sau" disabled={index === posts.length - 1} onClick={() => move(1)}><Icon name="right" size={24} /></button>
        <div className="about">
          <Avatar name={post.author} src={post.author_avatar} />
          <div className="about-text"><strong>{post.author}</strong><time dateTime={post.created_at}>{timeLabel(post.created_at)}</time></div>
          <div className="about-actions">
            <LikeButton key={post.id} post={post} onToggle={onLike} />
            <CommentButton post={post} onAct={act} />
            {post.mine && <Menu label="Tùy chọn cho ảnh này" className="dots" trigger={<Icon name="more" size={22} />} items={ownerItems(post, act)} />}
          </div>
          <p className="about-caption">{post.location && <span><Icon name="pin" size={15} />{post.location}</span>}{post.caption}</p>
        </div>
      </div>
    </dialog>
  );
}
