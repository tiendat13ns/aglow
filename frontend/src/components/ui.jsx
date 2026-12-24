import { useEffect, useRef, useState } from "react";
import { Link, profilePath } from "../lib/router.jsx";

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
  people: "M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 19.5c.4-3.3 3.1-5 6.5-5s6.1 1.7 6.5 5M16 4.8a3.5 3.5 0 0 1 0 6.4M18.2 14.9c1.9.7 3.1 2.3 3.3 4.6",
  comment: "M12 20a8 8 0 1 0-7.1-4.3L4 20l4.3-.9A8 8 0 0 0 12 20Z",
  pin: "M12 21c4.5-4.3 6.8-7.7 6.8-10.7A6.8 6.8 0 0 0 5.2 10.3C5.2 13.3 7.5 16.7 12 21ZM12 12.6a2.4 2.4 0 1 0 0-4.8 2.4 2.4 0 0 0 0 4.8Z",
  camera: "M4 8.5A2 2 0 0 1 6 6.5h1.8l1.3-2h5.8l1.3 2H18a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM12 15.8a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6Z",
  settings: "M4 7.5h9M18.5 7.5H20M4 16.5h1.5M11 16.5h9M15.7 9.8a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6ZM8.3 18.8a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6Z",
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

export function Avatar({ name, src, size = 42 }) {
  if (src) return <img className="avatar" src={src} alt="" style={{ width: size, height: size }} />;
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

export function FollowButton({ person, onFollow, className = "" }) {
  const label = person.followed ? "Đang theo dõi" : person.follows_me ? "Theo dõi lại" : "Theo dõi";
  return (
    <button type="button" className={`press ${person.followed ? "soft" : "cta"} small ${className}`} aria-pressed={person.followed} aria-label={`${label} ${person.username}`} onClick={() => onFollow(person)}>
      {label}
    </button>
  );
}

export function Person({ person, me, onFollow, onVisit, note }) {
  const to = profilePath(person.username);
  const visit = onVisit && (() => onVisit(to));
  return (
    <li className="person">
      <Link to={to} onClick={visit} tabIndex={-1} aria-hidden="true"><Avatar name={person.username} src={person.avatar} size={46} /></Link>
      <Link to={to} onClick={visit} className="person-name">
        <strong>{person.username}</strong>
        <span>{note ?? (person.username === me ? "Bạn" : person.follows_me ? "Theo dõi bạn" : `${person.post_count} ảnh`)}</span>
      </Link>
      {person.username !== me && <FollowButton person={person} onFollow={onFollow} />}
    </li>
  );
}
