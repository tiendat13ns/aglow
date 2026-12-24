import { useEffect, useRef, useState } from "react";

export function Logo({ size = 27 }) {
  return (
    <span className="logo" style={{ fontSize: size }}>
      <img src="/logo-nho-192.png" alt="" />
      <span>aglow</span>
    </span>
  );
}

const PATHS = {
  home: "M4 10.6 12 4l8 6.6V18a2 2 0 0 1-2 2h-3.5v-5.5h-5V20H6a2 2 0 0 1-2-2z",
  check: "m7 12.5 3.4 3.4L17 8.8",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6 6 18",
  left: "m14.5 5-7 7 7 7",
  right: "m9.5 5 7 7-7 7",
  more: "M5.5 12h.01M12 12h.01M18.5 12h.01",
  photo: "M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5zM4.5 17l4.7-4.3 3.3 3 3.4-3.9 4 4.5M9 9.5h.01",
  heart: "M12 20.5 4.2 12.8a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1Z",
};

export const Icon = ({ name, size = 20, className }) => (
  <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === "more" ? 3.2 : 2.2} strokeLinecap="round" strokeLinejoin="round">
    <path d={PATHS[name]} />
  </svg>
);

const COLORS = [["#ffb36b", "#ff7a8a"], ["#5fd6c0", "#3f9df0"], ["#b98aff", "#7a3cf0"], ["#ff9ac4", "#d64bd8"], ["#8fb4ff", "#6a5cf0"], ["#ffcf5c", "#ff8a4c"]];

export function Avatar({ name, size = 42 }) {
  const sum = [...name].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  const [from, to] = COLORS[sum % COLORS.length];
  return (
    <span aria-hidden="true" className="avatar" style={{ width: size, height: size, fontSize: size * 0.44, background: `linear-gradient(160deg, ${from}, ${to})` }}>
      {name[0].toUpperCase()}
    </span>
  );
}

export function LikeButton({ post, onToggle }) {
  const [touched, setTouched] = useState(false);
  return (
    <button
      type="button"
      className={`like press${post.liked ? " on" : ""}${touched ? " touched" : ""}`}
      aria-pressed={post.liked}
      aria-label={`Thích, ${post.like_count} lượt`}
      onClick={() => {
        setTouched(true);
        onToggle(post);
      }}
    >
      <Icon name="heart" size={26} />
      <span>{post.like_count}</span>
    </button>
  );
}

/** Nút mở ra một danh sách nhỏ, bung ra từ chính nút đó. */
export function Menu({ label, className = "", trigger, items }) {
  const root = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const outside = (e) => !root.current.contains(e.target) && setOpen(false);
    const escape = (e) => e.key === "Escape" && setOpen(false);
    addEventListener("pointerdown", outside);
    addEventListener("keydown", escape);
    return () => {
      removeEventListener("pointerdown", outside);
      removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div className="menu" ref={root} onBlur={(e) => e.relatedTarget && !root.current.contains(e.relatedTarget) && setOpen(false)}>
      <button type="button" className={`press ${className}`} aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>{trigger}</button>
      <div className={`menu-list${open ? " open" : ""}`} inert={!open}>
        {items.map((item) => (
          <button key={item.label} type="button" className={item.danger ? "bad" : ""} onClick={() => {
            setOpen(false);
            item.onSelect();
          }}>{item.label}</button>
        ))}
      </div>
    </div>
  );
}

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
