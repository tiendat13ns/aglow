// Gợi ý ban đầu, theo tên tỉnh thành từ tháng 7/2025. Nơi nhóm đã dùng luôn đứng trước danh sách này.
const FAMOUS = [
  "Hà Nội", "Hồ Gươm, Hà Nội", "Hồ Tây, Hà Nội", "Phố cổ, Hà Nội", "Cầu Long Biên, Hà Nội", "Ba Vì, Hà Nội",
  "TP. Hồ Chí Minh", "Phố đi bộ Nguyễn Huệ, TP. Hồ Chí Minh", "Vũng Tàu, TP. Hồ Chí Minh", "Côn Đảo, TP. Hồ Chí Minh",
  "Đà Nẵng", "Bãi biển Mỹ Khê, Đà Nẵng", "Bà Nà, Đà Nẵng", "Hội An, Đà Nẵng", "Huế", "Lăng Cô, Huế",
  "Hải Phòng", "Cát Bà, Hải Phòng", "Hạ Long, Quảng Ninh", "Cô Tô, Quảng Ninh", "Sa Pa, Lào Cai", "Mù Cang Chải, Lào Cai",
  "Hà Giang, Tuyên Quang", "Đồng Văn, Tuyên Quang", "Thác Bản Giốc, Cao Bằng", "Mẫu Sơn, Lạng Sơn", "Hồ Ba Bể, Thái Nguyên",
  "Mộc Châu, Sơn La", "Tà Xùa, Sơn La", "Điện Biên Phủ, Điện Biên", "Tam Đảo, Phú Thọ", "Mai Châu, Phú Thọ",
  "Tràng An, Ninh Bình", "Tam Cốc, Ninh Bình", "Sầm Sơn, Thanh Hóa", "Pù Luông, Thanh Hóa", "Cửa Lò, Nghệ An", "Thiên Cầm, Hà Tĩnh",
  "Phong Nha, Quảng Trị", "Lý Sơn, Quảng Ngãi", "Măng Đen, Quảng Ngãi", "Quy Nhơn, Gia Lai", "Pleiku, Gia Lai",
  "Tuy Hòa, Đắk Lắk", "Buôn Ma Thuột, Đắk Lắk", "Nha Trang, Khánh Hòa", "Vĩnh Hy, Khánh Hòa", "Đà Lạt, Lâm Đồng", "Mũi Né, Lâm Đồng",
  "Núi Bà Đen, Tây Ninh", "Cần Thơ", "Chợ nổi Cái Răng, Cần Thơ", "Bến Tre, Vĩnh Long", "Sa Đéc, Đồng Tháp",
  "Phú Quốc, An Giang", "Châu Đốc, An Giang", "Đất Mũi, Cà Mau",
];

/** Bỏ dấu để gõ "hoi an" vẫn ra "Hội An". */
export const plain = (text) => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replaceAll("đ", "d").trim();

export function suggest(text, used, limit = 6) {
  const all = [...new Set([...used, ...FAMOUS])];
  const query = plain(text);
  if (!query) return all.slice(0, limit);
  const starts = [];
  const contains = [];
  for (const place of all) {
    const at = plain(place).indexOf(query);
    if (at === 0) starts.push(place);
    else if (at > 0) contains.push(place);
  }
  return [...starts, ...contains].slice(0, limit);
}
