# aglow

Trang chia sẻ ảnh cá nhân dành cho nhóm bạn được mời, chạy trên AWS.

**Trạng thái:** bản web đầu tiên chạy được trên máy, chưa đưa lên AWS.

## Kiến trúc bản 1

![Kiến trúc aglow trên AWS](docs/kien-truc-v1.png)

| Phần | Công nghệ |
|---|---|
| Frontend | React, đặt trên S3 + CloudFront |
| Backend | Python: Django + Django REST Framework, sau Nginx, chạy Docker trên EC2 |
| Database | RDS PostgreSQL trong private subnet |
| Ảnh | S3, trình duyệt upload thẳng bằng link tạm |
| Xử lý ảnh | SQS + worker: thu nhỏ ảnh, xóa vị trí GPS |
| CI/CD | GitHub Actions → ECR → EC2 |

## Backup

1. Backup tự động của RDS, khôi phục về một thời điểm trước đó.
2. `pg_dump` mỗi đêm lên một S3 bucket riêng.
3. Bản sao PostgreSQL trên máy cá nhân, tải từ S3 về.

Ảnh trong S3 được bảo vệ bằng versioning.

## Lộ trình

- [x] Thiết kế kiến trúc
- [x] Bản web đầu tiên: đăng nhập, đăng ảnh, xem feed, like
- [ ] Đưa lên AWS
- [ ] CI/CD
- [ ] Backup và diễn tập khôi phục
- [ ] Ghi và phân tích hành vi người dùng
- [ ] Giám sát: Prometheus, Grafana, Loki, cảnh báo
- [ ] Terraform

## Vẽ lại sơ đồ

`python docs/ve-kien-truc.py` tạo ra `docs/kien-truc-v1.svg`. Bản PNG được chụp từ file SVG này.

## Chạy trên máy

Cần Python 3.12, Node 24 và PostgreSQL đang chạy. Các lệnh dưới dùng PowerShell, đứng ở thư mục gốc của repo.

Lần đầu:

1. Chép `.env.example` thành `.env` rồi điền.
2. Cài backend, tạo database và tài khoản quản trị:

   ```powershell
   cd backend
   python -m venv .venv
   .venv\Scripts\pip install -r requirements.txt
   .venv\Scripts\python tao_db.py
   .venv\Scripts\python manage.py migrate
   .venv\Scripts\python manage.py createsuperuser
   ```

3. Cài giao diện: `cd frontend`, rồi `npm install`.

Mỗi lần chạy, mở hai cửa sổ lệnh:

| Cửa sổ | Lệnh |
|---|---|
| Backend | `cd backend; .venv\Scripts\python manage.py runserver` |
| Giao diện | `cd frontend; npm run dev` |

- Web: http://localhost:5173
- Trang quản trị, nơi tạo mã mời và đặt lại mật khẩu: http://localhost:5173/admin/
- Kiểm tra sống/chết cho hệ thống giám sát: `/api/health`

Chạy test: `.venv\Scripts\python manage.py test` trong `backend`, `npm test` trong `frontend`.
