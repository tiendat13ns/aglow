# aglow

Trang chia sẻ ảnh cho nhóm bạn được mời. Làm bằng React, Django và PostgreSQL.

Hiện chạy được trên máy, đang chuẩn bị đưa lên AWS theo sơ đồ này:

![Kiến trúc aglow trên AWS](docs/kien-truc-v1.png)

## Chạy trên máy

Cần Python 3.12, Node 24 và PostgreSQL. Lệnh dùng PowerShell.

Lần đầu, chép `.env.example` thành `.env`, điền các dòng còn trống, rồi chạy từ thư mục gốc:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\python tao_db.py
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
