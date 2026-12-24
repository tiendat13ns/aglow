/**
 * Lò xo cho một con số. Luôn chạy tiếp từ vị trí và tốc độ hiện tại,
 * nên người dùng chen ngang hay đổi hướng lúc nào cũng không bị giật.
 */
export class Spring {
  constructor(value, onChange, precision = 0.4) {
    Object.assign(this, { value, onChange, precision, velocity: 0, frame: 0 });
  }

  stop() {
    cancelAnimationFrame(this.frame);
  }

  set(value) {
    this.stop();
    this.value = value;
    this.onChange(value);
  }

  /** damping 1: dừng êm. damping 0.8: nảy nhẹ, chỉ dùng sau cú vuốt. response: thời gian tới đích, giây. */
  to(target, { velocity = this.velocity, damping = 1, response = 0.38 } = {}) {
    this.stop();
    return new Promise((resolve) => {
      const finish = () => {
        this.velocity = 0;
        this.set(target);
        resolve();
      };
      if (calm()) return finish();
      const w = (2 * Math.PI) / response;
      let last = performance.now();
      this.velocity = velocity;
      const step = (now) => {
        let value = this.value;
        for (let left = Math.min(0.05, Math.max(0, now - last) / 1000); left > 0; left -= 0.004) {
          const h = Math.min(left, 0.004);
          this.velocity += (-w * w * (value - target) - 2 * damping * w * this.velocity) * h;
          value += this.velocity * h;
        }
        last = now;
        if (Math.abs(value - target) < this.precision && Math.abs(this.velocity) < this.precision * 20) return finish();
        this.value = value;
        this.onChange(value);
        this.frame = requestAnimationFrame(step);
      };
      this.frame = requestAnimationFrame(step);
    });
  }
}

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Quãng đường còn trôi tiếp nếu buông tay ở tốc độ này (px/giây). */
export const project = (velocity) => ((velocity / 1000) * 0.998) / 0.002;

/** Tốc độ lúc buông tay, tính từ vài điểm chạm cuối. */
export class Tracker {
  points = [];
  add(x, y) {
    this.points = [...this.points.slice(-5), { x, y, t: performance.now() }];
  }
  velocity() {
    const first = this.points[0];
    const last = this.points.at(-1);
    const time = last.t - first.t;
    if (time <= 0 || performance.now() - last.t > 80) return { x: 0, y: 0 };
    return { x: ((last.x - first.x) / time) * 1000, y: ((last.y - first.y) / time) * 1000 };
  }
}
