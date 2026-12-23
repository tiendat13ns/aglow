const DAYS = ["Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy"];
const two = (n) => String(n).padStart(2, "0");
const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export function timeLabel(iso, now = new Date()) {
  const at = new Date(iso);
  const minutes = Math.floor((now - at) / 60000);
  const days = Math.round((midnight(now) - midnight(at)) / 86400000);
  const clock = `${two(at.getHours())}:${two(at.getMinutes())}`;
  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  if (days === 0) return `${Math.floor(minutes / 60)} giờ trước`;
  if (days === 1) return `Hôm qua, ${clock}`;
  if (days < 7) return `${DAYS[at.getDay()]}, ${clock}`;
  return `${two(at.getDate())}/${two(at.getMonth() + 1)}/${at.getFullYear()}`;
}
