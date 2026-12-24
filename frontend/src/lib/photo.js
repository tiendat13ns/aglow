const MAX_BYTES = 15 * 1024 * 1024;

/** Trả về câu báo lỗi, hoặc chuỗi rỗng nếu file dùng được. */
export function checkPhoto(file) {
  if (!["image/jpeg", "image/png"].includes(file.type)) return "Chỉ đăng được ảnh JPG hoặc PNG.";
  if (file.size > MAX_BYTES) return "Ảnh nặng quá 15 MB. Bạn chọn ảnh nhẹ hơn nhé.";
  return "";
}
