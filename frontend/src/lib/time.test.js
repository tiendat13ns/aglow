import assert from "node:assert/strict";
import { test } from "node:test";
import { timeLabel } from "./time.js";

test("nhãn thời gian", () => {
  const now = new Date(2026, 11, 24, 10, 0); // thứ năm
  const label = (...at) => timeLabel(new Date(...at).toISOString(), now);
  assert.equal(label(2026, 11, 24, 10, 0, 30), "Vừa xong"); // đồng hồ máy chủ chạy nhanh hơn một chút
  assert.equal(label(2026, 11, 24, 9, 45), "15 phút trước");
  assert.equal(label(2026, 11, 24, 7, 59), "2 giờ trước");
  assert.equal(label(2026, 11, 23, 20, 14), "Hôm qua, 20:14");
  assert.equal(label(2026, 11, 21, 9, 30), "Thứ hai, 09:30");
  assert.equal(label(2026, 11, 17, 9, 30), "17/12/2026");
});
