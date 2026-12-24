import { project, Spring, Tracker } from "./spring.js";

/** Tấm trượt từ dưới lên trên điện thoại: kéo theo ngón tay, vuốt nhanh để đóng, bắt lại được khi đang chạy. */
export class Sheet {
  constructor({ panel, scrim, page }) {
    Object.assign(this, { panel, scrim, page, scrollY, tracker: null });
    this.y = new Spring(0, (y) => this.paint(y));
    this.y.set(this.height);
  }

  get height() {
    return this.panel.offsetHeight + 24;
  }

  paint(y) {
    const open = Math.max(0, Math.min(1, 1 - y / this.height));
    this.panel.style.transform = `translateY(${y}px)`;
    this.scrim.style.opacity = open;
    // Trang phía sau lùi lại một chút, chỉ phần đang nhìn thấy được bo góc
    const bottom = Math.max(0, this.page.offsetHeight - this.scrollY - innerHeight);
    this.page.style.transformOrigin = `50% ${this.scrollY + innerHeight / 2}px`;
    this.page.style.transform = `scale(${1 - 0.07 * open})`;
    this.page.style.clipPath = `inset(${this.scrollY}px 0 ${bottom}px round ${34 * open}px)`;
  }

  open() {
    return this.y.to(0);
  }

  close() {
    return this.y.to(this.height);
  }

  grab(event) {
    if (event.target.closest("button")) return;
    this.y.stop();
    event.currentTarget.setPointerCapture(event.pointerId);
    this.offset = event.clientY - this.y.value;
    this.tracker = new Tracker();
    this.tracker.add(0, this.y.value);
  }

  drag(event) {
    if (!this.tracker) return;
    let y = event.clientY - this.offset;
    if (y < 0) y = (y * this.height * 0.55) / (this.height - 0.55 * y); // kéo quá đỉnh thì nặng dần
    this.y.set(y);
    this.tracker.add(0, y);
  }

  drop(close) {
    if (!this.tracker) return;
    this.y.velocity = this.tracker.velocity().y;
    this.tracker = null;
    if (this.y.value + project(this.y.velocity) > this.height / 2) close();
    else this.y.to(0, { damping: 0.8, response: 0.3 });
  }

  destroy() {
    this.y.stop();
    for (const name of ["transform", "transformOrigin", "clipPath"]) this.page.style[name] = "";
  }
}
