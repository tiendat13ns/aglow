# Vẽ sơ đồ những gì đang chạy thật -> kien-truc-v2.svg (chạy: python ve-kien-truc-v2.py)
from sodo import *
C.update({1: "#2563eb", 2: "#7c3aed", 3: "#d9480f", 4: "#c2257a", 5: "#0f766e", "d": "#64748b"})

def card(x1, y1, x2, y2, color, title, *subs, dx=0, dy=0):
    o.append(f'<rect x="{x1}" y="{y1}" width="{x2-x1}" height="{y2-y1}" rx="4" fill="#fff" stroke="{color}" stroke-width="2"/>')
    x, y = (x1 + x2) / 2 + dx, (y1 + y2) / 2 - 10 * len(subs) + 6 + dy
    text(x, y, title, 17, 600)
    for i, t in enumerate(subs): text(x, y + 22 + i * 20, t, 14, 400, SUB)
def side(n, x, y, title, sub, s=72):
    icon(n, x, y, s); d = s / 2 + 12
    text(x + d, y - 4, title, 17 if s > 50 else 16, 600, a="start"); text(x + d, y + 17, sub, 14, 400, SUB, "start")

text(50, 48, "aglow trên AWS: kiến trúc bản 2", 30, 700, a="start")
text(50, 76, "Những gì đang chạy thật ở aglow.introd.xyz. Nginx trên EC2 lo HTTPS, không dùng CloudFront.", 17, 400, SUB, "start")

box(270, 105, 1960, 1010, "AWS Cloud", "#232f3e", "grp-cloud")
box(300, 150, 1935, 985, "Region Singapore (ap-southeast-1)", "#147eba", "grp-region", dash="7 5")
box(450, 365, 1905, 740, "VPC aglow-vpc", "#8c4fff", "grp-vpc")
box(530, 410, 1410, 720, "Public subnet", "#5a8f1f", "grp-public", "#f4f9ec")
box(1500, 410, 1875, 720, "Private subnet", "#147eba", "grp-private", "#eef7fc")
box(555, 455, 1385, 700, "EC2 t3.small (Docker), chỉ mở cổng 80 và 443", "#d86613", "ec2", "#fffaf5")

# đường đi (vẽ trước, icon đè lên sau)
line([(110, 515), (110, 452)], "d")
line([(156, 580), (588, 580)], 1)
line([(800, 535), (878, 535)], 1)
line([(800, 630), (878, 630)], 2)
line([(1335, 630), (1636, 630)], 2)
line([(1090, 668), (1090, 804)], 3)
line([(1046, 850), (110, 850), (110, 668)], 4)
line([(178, 285), (956, 285)], 5)
line([(178, 210), (1255, 210), (1255, 241)], 5)
line([(1005, 325), (1005, 496)], 5, True)
line([(1255, 325), (1255, 588)], 5, True)

# bên ngoài AWS
card(42, 190, 178, 300, C[5], "GitHub Actions", "test, build", "đăng nhập OIDC")
card(42, 384, 178, 452, C["d"], "Cloudflare DNS", "tên miền → IP")
node("g-users", 110, 560, "Người dùng", "trình duyệt")

side("s3", 1005, 285, "S3: web", "file React")
side("ecr", 1255, 285, "ECR", "kho Docker image")
icon("igw", 450, 580, 44)
o.append('<rect x="391" y="609" width="118" height="20" fill="#fff"/>'); text(450, 624, "Internet Gateway", 14, 600)

card(592, 500, 800, 665, C[1], "Nginx", "HTTPS, cổng 443", "chứng chỉ Let's Encrypt", "cổng 80 chuyển sang 443", dy=25)
icon("nginx", 696, 531, 42)
card(882, 500, 1190, 565, C[1], "File giao diện", "/srv/aglow-web")
card(882, 592, 1335, 668, C[2], "API: Django + Gunicorn", "đăng nhập, feed, thu nhỏ ảnh, xóa vị trí GPS", dx=26)
icon("django", 922, 630, 44)
node("rds", 1688, 610, "RDS PostgreSQL", "chỉ nhận cổng 5432 từ EC2")
node("s3", 1090, 850, "S3: ảnh", "originals/ ảnh gốc, feed/ ảnh thu nhỏ", "không public, bật versioning")

box(1375, 770, 1905, 960, "Vận hành", "#64748b", fill="#fafbfc")
for i, (n, t, s) in enumerate((("iam", "IAM role", "EC2 không giữ khóa"), ("parameterstore", "Parameter Store", "giữ mật khẩu"), ("systemsmanager", "Session Manager", "vào máy, không cần SSH"), ("budgets", "Budgets", "báo sắp quá tiền"))):
    side(n, 1420 + (i % 2) * 265, 830 + (i // 2) * 75, t, s, 44)

tag(520 + 175, 270, "build xong là đẩy file lên", 5)
tag(520 + 175, 195, "test qua thì đẩy image lên", 5)
tag(570, 835, "ảnh tải thẳng từ S3 bằng link tạm 10 phút", 4)
text(122, 488, "hỏi IP", 14, 600, C["d"], "start")
for x, y, k in ((345, 580, 1), (839, 535, 1), (839, 630, 2), (1455, 630, 2), (1090, 756, 3), (850, 850, 4), (400, 210, 5), (400, 285, 5), (1005, 392, 5), (1255, 392, 5)): badge(x, y, k)

# chú giải
L = [(1, "Mở web", "Nginx trả file React"), (2, "Gọi API", "Nginx chuyển /api cho Django, đọc ghi RDS"), (3, "Đăng ảnh", "Django thu nhỏ ảnh rồi lưu lên S3"), (4, "Xem ảnh", "Django cấp link tạm, trình duyệt tải từ S3"), (5, "Đưa bản mới lên", "GitHub Actions build, EC2 lấy về chạy")]
o.append('<line x1="50" y1="1045" x2="2030" y2="1045" stroke="#d5dbe3" stroke-width="2"/>')
for i, (k, t, s) in enumerate(L):
    x = 66 + i * 398
    badge(x, 1090, k, 17); text(x + 28, 1096, t, 18, 600, a="start"); text(x - 16, 1130, s, 15, 400, SUB, "start")
o.append(f'<path d="M50,1175 L110,1175" stroke="{C[5]}" stroke-width="3" stroke-dasharray="8 6"/>')
text(124, 1181, "Đang gõ lệnh bằng tay, sắp cho chạy tự động", 15, 400, SUB, "start")
text(846, 1181, "Làm sau: backup hằng đêm, CloudWatch, Datadog, SQS + worker, CloudFront khi AWS duyệt tài khoản", 15, 400, SUB, "start")

save("kien-truc-v2.svg", 2080, 1215)
