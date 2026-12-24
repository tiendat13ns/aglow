FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app

# Chép riêng file này trước: sửa mã mà không đổi thư viện thì Docker dùng lại lớp đã cài
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .
# Gom CSS của trang quản trị. Lệnh này không nối database, các giá trị chỉ để settings đọc được.
RUN DJANGO_SECRET_KEY=build DB_HOST=x DB_NAME=x DB_USER=x DB_PASSWORD=x python manage.py collectstatic --noinput

# Không chạy bằng root
RUN useradd --no-create-home app
USER app

EXPOSE 8000
# /dev/shm: gunicorn ghi nhịp sống của worker vào RAM, tránh bị treo khi ổ đĩa chậm
CMD ["gunicorn", "config.wsgi", "--bind", "0.0.0.0:8000", "--workers", "2", "--threads", "4", "--timeout", "60", "--worker-tmp-dir", "/dev/shm", "--access-logfile", "-"]
