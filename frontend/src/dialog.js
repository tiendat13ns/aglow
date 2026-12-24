import { calm } from "./spring.js";

/** Khóa cuộn trang phía sau. Bù bề rộng thanh cuộn vừa mất để trang không nhảy ngang. */
export function lockPage(...classes) {
  const root = document.documentElement;
  root.style.setProperty("--scrollbar", `${innerWidth - root.clientWidth}px`);
  root.classList.add("locked", ...classes);
  return () => {
    root.classList.remove("locked", ...classes);
    root.style.removeProperty("--scrollbar");
  };
}

/** Đi ra đúng đường đã đi vào: thu nhỏ và mờ dần. */
export function leave(panel, scrim) {
  const options = { duration: 180, easing: "cubic-bezier(.4, 0, 1, 1)", fill: "forwards" };
  scrim?.animate({ opacity: 0 }, options);
  return panel.animate(calm() ? { opacity: 0 } : { opacity: 0, transform: "scale(.94)" }, options).finished;
}
