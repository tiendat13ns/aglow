import { useSyncExternalStore } from "react";

const listeners = new Set();
addEventListener("popstate", () => listeners.forEach((run) => run()));

/** Đổi trang mà không tải lại web. */
export function go(to) {
  if (to !== location.pathname) history.pushState(null, "", to);
  listeners.forEach((run) => run());
  scrollTo(0, 0);
}

const subscribe = (run) => {
  listeners.add(run);
  return () => listeners.delete(run);
};
export const usePath = () => useSyncExternalStore(subscribe, () => location.pathname);

export function Link({ to, onClick, ...rest }) {
  return (
    <a
      href={to}
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return; // để trình duyệt mở tab mới
        e.preventDefault();
        if (onClick) onClick(e);
        else go(to);
      }}
      {...rest}
    />
  );
}

export const profilePath = (username) => `/u/${username}`;
export const placePath = (place) => `/dia-diem/${encodeURIComponent(place)}`;
