# aglow

Trang chia sẻ ảnh cho nhóm bạn được mời. Làm bằng React, Django và PostgreSQL.

Đang chạy trên AWS tại https://aglow.introd.xyz (cần mã mời để đăng ký):

![Kiến trúc aglow trên AWS](docs/architecture/kien-truc-v2.png)

## Thư mục

```
backend/
  config/          cài đặt Django, đường dẫn gốc
  feed/            ứng dụng: bảng dữ liệu, trang quản trị
    api/           API cho web, mỗi file một chủ đề
    tests/         test, chia theo chủ đề giống api/
  scripts/         việc chạy một lần, như tạo database
frontend/src/
  pages/           các trang
  dialogs/         các hộp thoại mở trên trang
  components/      phần giao diện dùng lại nhiều nơi
  hooks/           tải và giữ dữ liệu
  lib/             gọi API, chuyển trang, chuyển động
  styles/          CSS
docs/              sơ đồ kiến trúc, logo
```
