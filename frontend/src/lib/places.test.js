import assert from "node:assert/strict";
import { test } from "node:test";
import { suggest } from "./places.js";

test("gợi ý địa điểm", () => {
  assert.equal(suggest("hoi an", [])[0], "Hội An, Đà Nẵng");
  assert.equal(suggest("đà lạt", [])[0], "Đà Lạt, Lâm Đồng");
  assert.equal(suggest("da n", [])[0], "Đà Nẵng");
  assert.equal(suggest("", ["Nhà Linh"])[0], "Nhà Linh"); // nơi nhóm đã dùng đứng trước
  assert.equal(suggest("ha noi", ["Hà Nội"]).filter((p) => p === "Hà Nội").length, 1);
  assert.deepEqual(suggest("khong co noi nay", []), []);
});
