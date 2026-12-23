# aglow

Trang chia sẻ ảnh cá nhân dành cho nhóm bạn được mời, chạy trên AWS.

**Trạng thái:** đang thiết kế, chưa có code.

## Kiến trúc bản 1

![Kiến trúc aglow trên AWS](docs/kien-truc-v1.png)

| Phần | Công nghệ |
|---|---|
| Frontend | React, đặt trên S3 + CloudFront |
| Backend | FastAPI + Nginx, chạy Docker trên EC2 |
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
- [ ] Bản web đầu tiên: đăng nhập, đăng ảnh, xem feed, like
- [ ] Đưa lên AWS
- [ ] CI/CD
- [ ] Backup và diễn tập khôi phục
- [ ] Ghi và phân tích hành vi người dùng
- [ ] Giám sát: Prometheus, Grafana, Loki, cảnh báo
- [ ] Terraform

## Vẽ lại sơ đồ

`python docs/ve-kien-truc.py` tạo ra `docs/kien-truc-v1.svg`. Bản PNG được chụp từ file SVG này.
