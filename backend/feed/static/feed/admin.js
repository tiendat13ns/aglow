// Nút "Chép link mời": ghép đường dẫn với tên miền đang mở rồi chép.
document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-copy]");
  if (!button) return;
  const link = location.origin + button.dataset.copy;
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    return prompt("Chép link này:", link); // trình duyệt không cho chép tự động
  }
  button.textContent = "Đã chép";
  button.classList.add("done");
  clearTimeout(button.timer);
  button.timer = setTimeout(() => {
    button.textContent = "Chép link mời";
    button.classList.remove("done");
  }, 2000);
});

// Điện thoại: menu cuộn ngang, đưa mục đang mở vào giữa
const menu = document.querySelector(".ag-side nav");
const here = menu?.querySelector("[aria-current]");
if (here) menu.scrollLeft = here.offsetLeft - (menu.clientWidth - here.offsetWidth) / 2;
