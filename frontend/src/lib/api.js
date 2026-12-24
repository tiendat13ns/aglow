export class ApiError extends Error {
  constructor(message, status, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

const csrfToken = () => document.cookie.match(/(?:^|; )csrftoken=([^;]+)/)?.[1] ?? "";

function messageFor(status) {
  if (status === 401) return "Bạn đã bị đăng xuất. Đăng nhập lại nhé.";
  if (status === 404) return "Nội dung này không còn nữa.";
  if (status === 413) return "Ảnh nặng quá. Bạn chọn ảnh nhẹ hơn nhé.";
  if (status === 429) return "Bạn thử hơi nhiều lần. Đợi một lúc rồi thử lại nhé.";
  return "Máy chủ đang gặp lỗi. Bạn thử lại sau ít phút nhé.";
}

export async function api(path, { method = "GET", json, form, signal } = {}) {
  const headers = { Accept: "application/json" };
  if (method !== "GET") headers["X-CSRFToken"] = csrfToken();
  if (json) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`/api/${path}`, { method, headers, signal, body: json ? JSON.stringify(json) : form });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Không kết nối được. Bạn kiểm tra mạng rồi thử lại nhé.", 0);
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (response.ok && data) return data;

  // Django trả lỗi dạng { detail: "..." } hoặc { tên_ô: ["..."] }
  const fields = {};
  if (response.status === 400 && data) {
    for (const [name, text] of Object.entries(data)) fields[name] = [text].flat().join(" ");
  }
  const { detail, ...rest } = fields;
  const denied = response.status === 403 ? data?.detail : null;
  throw new ApiError(detail ?? denied ?? messageFor(response.status), response.status, rest);
}
