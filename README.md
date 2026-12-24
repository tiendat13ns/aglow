# aglow

Trang chia sẻ ảnh cho nhóm bạn được mời. Làm bằng React, Django và PostgreSQL.

Hiện chạy được trên máy, đang chuẩn bị đưa lên AWS theo sơ đồ này:

![Kiến trúc aglow trên AWS](docs/architecture/kien-truc-v1.png)

## Chạy trên máy

Cần Python 3.12, Node 24 và PostgreSQL. Lệnh dùng PowerShell.

Lần đầu, chép `.env.example` thành `.env`, điền các dòng còn trống, rồi chạy từ thư mục gốc:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\python scripts\tao_db.py
.venv\Scripts\python manage.py migrate
.venv\Scripts\python manage.py createsuperuser
cd ..\frontend
npm install
```

Mỗi lần chạy, mở hai cửa sổ lệnh ở thư mục gốc:

```powershell
cd backend; .venv\Scripts\python manage.py runserver
```

```powershell
cd frontend; npm run dev
```

Web ở http://localhost:5173, tạo mã mời ở http://localhost:5173/admin/.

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
