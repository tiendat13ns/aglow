/** Tấm trượt từ dưới lên trên điện thoại: kéo theo ngón tay, vuốt nhanh để đóng, bắt lại được khi đang chạy. */
export class Sheet {
  constructor({ panel, scrim, page }) {
    Object.assign(this, { panel, scrim, page, velocity: 0, frame: 0, history: null });
    this.scrollY = scrollY;
    this.place(this.height);
  }

  get height() {
    return this.panel.offsetHeight + 24;
  }

  place(y) {
    this.y = y;
    const open = Math.max(0, Math.min(1, 1 - y / this.height));
    this.panel.style.transform = `translateY(${y}px)`;
    this.scrim.style.opacity = open;
    // Trang phía sau lùi lại một chút, chỉ phần đang nhìn thấy được bo góc
    const bottom = Math.max(0, this.page.offsetHeight - this.scrollY - innerHeight);
    this.page.style.transformOrigin = `50% ${this.scrollY + innerHeight / 2}px`;
    this.page.style.transform = `scale(${1 - 0.07 * open})`;
    this.page.style.clipPath = `inset(${this.scrollY}px 0 ${bottom}px round ${34 * open}px)`;
  }

  /** Lò xo: bắt đầu từ vị trí và tốc độ hiện tại nên đổi hướng giữa chừng không bị giật. */
  spring(target, { velocity = this.velocity, damping = 1, response = 0.38, done } = {}) {
    cancelAnimationFrame(this.frame);
    const finish = () => {
      this.velocity = 0;
      this.place(target);
      done?.();
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
    const w = (2 * Math.PI) / response;
    let last = performance.now();
    this.velocity = velocity;
    const step = (now) => {
      let y = this.y;
      for (let left = Math.min(0.05, Math.max(0, now - last) / 1000); left > 0; left -= 0.004) {
        const h = Math.min(left, 0.004);
        this.velocity += (-w * w * (y - target) - 2 * damping * w * this.velocity) * h;
        y += this.velocity * h;
      }
      last = now;
      if (Math.abs(y - target) < 0.4 && Math.abs(this.velocity) < 8) return finish();
      this.place(y);
      this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  grab(event) {
    if (event.target.closest("button")) return;
    cancelAnimationFrame(this.frame);
    event.currentTarget.setPointerCapture(event.pointerId);
    this.offset = event.clientY - this.y;
    this.history = [{ t: performance.now(), y: this.y }];
  }

  drag(event) {
    if (!this.history) return;
    let y = event.clientY - this.offset;
    if (y < 0) y = (y * this.height * 0.55) / (this.height - 0.55 * y); // kéo quá đỉnh thì nặng dần
    this.place(y);
    this.history = [...this.history.slice(-5), { t: performance.now(), y }];
  }

  drop(close) {
    if (!this.history) return;
    const first = this.history[0];
    const end = this.history.at(-1);
    this.history = null;
    const moving = end.t > first.t && performance.now() - end.t < 80;
    this.velocity = moving ? ((end.y - first.y) / (end.t - first.t)) * 1000 : 0;
    const landing = this.y + ((this.velocity / 1000) * 0.998) / 0.002; // chỗ sẽ dừng nếu để trôi tiếp
    if (landing > this.height / 2) close();
    else this.spring(0, { damping: 0.8, response: 0.3 });
  }

  destroy() {
    cancelAnimationFrame(this.frame);
    for (const name of ["transform", "transformOrigin", "clipPath"]) this.page.style[name] = "";
  }
}
