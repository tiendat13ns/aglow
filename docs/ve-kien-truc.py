# Vẽ sơ đồ kiến trúc AWS bản 1 -> kien-truc-v1.svg (chạy: python ve-kien-truc.py)
import base64, pathlib
ICONS = pathlib.Path(__file__).with_name("icons")
W, H = 2080, 1240
o = []
INK, SUB = "#1b2430", "#5b6675"
C = {1: "#2563eb", 2: "#7c3aed", 3: "#d9480f", 4: "#0f8a5f", 5: "#c2257a", 6: "#0e7490", "d": "#64748b"}

def text(x, y, s, size=17, w=400, fill=INK, a="middle"):
    o.append(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{a}">{s}</text>')
def icon(n, x, y, s=72):
    b = base64.b64encode((ICONS / f"{n}.svg").read_bytes()).decode()
    o.append(f'<image x="{x-s/2}" y="{y-s/2}" width="{s}" height="{s}" href="data:image/svg+xml;base64,{b}"/>')
def node(n, x, y, title, *subs, s=72):
    icon(n, x, y, s)
    text(x, y + s/2 + 23, title, 18, 600)
    for i, t in enumerate(subs): text(x, y + s/2 + 45 + i*20, t, 15, 400, SUB)
def box(x1, y1, x2, y2, label, color, ic=None, fill="none", dash=""):
    o.append(f'<rect x="{x1}" y="{y1}" width="{x2-x1}" height="{y2-y1}" fill="{fill}" stroke="{color}" stroke-width="2" {f"stroke-dasharray={chr(34)}{dash}{chr(34)}" if dash else ""}/>')
    tx = x1 + 14
    if ic: icon(ic, x1 + 16, y1 + 16, 32); tx = x1 + 42
    text(tx, y1 + 23, label, 16, 600, color, "start")
def line(pts, k, dash=False):
    d = "M" + " L".join(f"{x},{y}" for x, y in pts)
    o.append(f'<path d="{d}" fill="none" stroke="{C[k]}" stroke-width="3" stroke-linejoin="round" marker-end="url(#a{k})" {"stroke-dasharray=%s8 6%s" % (chr(34), chr(34)) if dash else ""}/>')
def badge(x, y, k, r=15):
    o.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{C[k]}" stroke="#fff" stroke-width="3"/>')
    text(x, y + 6, k, 16, 700, "#fff")
def tag(x, y, s, k):
    w = len(s) * 7.9 + 14
    o.append(f'<rect x="{x-w/2}" y="{y-15}" width="{w}" height="22" fill="#fff"/>')
    text(x, y + 1, s, 15, 600, C[k])

text(50, 48, "aglow trên AWS: kiến trúc bản 1", 30, 700, a="start")
text(50, 76, "Đăng nhập, đăng ảnh, xem feed, like. PostgreSQL giữ thông tin, S3 giữ file ảnh, backup 3 lớp.", 17, 400, SUB, "start")

box(270, 105, 1810, 1030, "AWS Cloud", "#232f3e", "grp-cloud")
box(510, 155, 1785, 1005, "Region Singapore (ap-southeast-1)", "#147eba", "grp-region", dash="7 5")
box(860, 200, 1760, 580, "VPC", "#8c4fff", "grp-vpc")
box(885, 245, 1335, 560, "Public subnet", "#5a8f1f", "grp-public", "#f4f9ec")
box(1385, 245, 1735, 560, "Private subnet (2 AZ)", "#147eba", "grp-private", "#eef7fc")

box(910, 285, 1312, 548, "EC2 t3.small (Docker)", "#d86613", "ec2", "#fffaf5")

# đường đi (vẽ trước, icon đè lên sau)
line([(152, 360), (342, 360)], 1)
line([(390, 318), (390, 255), (592, 255)], 1)
line([(434, 369), (1008, 369)], 2)
line([(1285, 369), (1512, 369)], 2)
line([(110, 460), (110, 790), (592, 790)], 3)
line([(686, 750), (1021, 750)], 4)
line([(1065, 706), (1065, 531)], 4)
line([(1013, 489), (640, 489), (640, 702)], 4)
line([(592, 720), (390, 720), (390, 458)], 5)
line([(158, 925), (1148, 925)], "d", True)
line([(1195, 880), (1195, 553)], "d", True)

line([(1280, 548), (1280, 672), (1402, 672)], 6)
line([(1498, 672), (1885, 672)], 6)
node("s3", 1450, 672, "S3: backup", "pg_dump mỗi đêm")
node("g-client", 1935, 672, "Laptop của bạn", "PostgreSQL, bản sao", "chỉ tải về khi bật máy")
node("g-users", 110, 360, "Người dùng", "trình duyệt")
node("cloudfront", 390, 360, "CloudFront", "CDN + HTTPS")
node("s3", 640, 255, "S3: web", "file React")
node("s3", 640, 750, "S3: ảnh", "originals/ ảnh gốc", "feed/ ảnh thu nhỏ", "bật versioning")
node("sqs", 1065, 750, "SQS", "hàng đợi ảnh chờ xử lý")
node("rds", 1560, 360, "RDS PostgreSQL", "users, posts, likes, events", "chỉ nhận cổng 5432 từ EC2")
icon("backup", 1440, 513, 48); badge(1466, 489, 6, 13)
text(1482, 510, "Backup tự động của RDS", 16, 600, a="start"); text(1482, 530, "quay lại thời điểm trước khi lỗi", 14, 400, SUB, "start")

# EC2
for y, t, s, k in ((332, "API: Nginx + FastAPI", "đăng nhập, feed, cấp quyền upload", 2), (452, "Worker", "thu nhỏ ảnh, xóa vị trí GPS", 4)):
    o.append(f'<rect x="1015" y="{y}" width="270" height="74" rx="4" fill="#fff" stroke="{C[k]}" stroke-width="2"/>')
    text(1150, y + 32, t, 17, 600); text(1150, y + 55, s, 14, 400, SUB)

# deploy
o.append('<rect x="62" y="888" width="96" height="74" rx="4" fill="#fff" stroke="#64748b" stroke-width="2"/>')
text(110, 920, "GitHub", 17, 600); text(110, 942, "Actions", 17, 600)
text(110, 985, "build web → S3: web", 14, 400, SUB); text(110, 1005, "build API → ECR", 14, 400, SUB)
node("ecr", 1195, 925, "", s=72)
text(1243, 920, "ECR", 18, 600, a="start"); text(1243, 942, "kho image", 15, 400, SUB, "start")

# vận hành
box(1355, 795, 1765, 985, "Vận hành", "#64748b", fill="#fafbfc")
for i, (n, t, s) in enumerate((("cloudwatch", "CloudWatch", "log và cảnh báo"), ("iam", "IAM role", "EC2 không giữ khóa"), ("systemsmanager", "Systems Manager", "vào máy, deploy"), ("budgets", "Budgets", "báo sắp quá tiền"))):
    x, y = 1395 + (i % 2) * 200, 860 + (i // 2) * 72
    icon(n, x, y, 44); text(x + 32, y - 3, t, 16, 600, a="start"); text(x + 32, y + 17, s, 14, 400, SUB, "start")

tag(760, 354, "/api/*", 2)
tag(395, 775, "gửi ảnh thẳng lên S3", 3)
tag(830, 735, "có ảnh mới", 4)
tag(750, 474, "lưu ảnh đã thu nhỏ", 4)
tag(1660, 657, "tải bản mới nhất", 6)
tag(700, 910, "đẩy image, rồi deploy", "d")
for x, y, k in ((245, 360, 1), (490, 255, 1), (560, 369, 2), (1348, 369, 2), (110, 620, 3), (735, 750, 4), (1065, 640, 4), (640, 600, 4), (470, 720, 5), (1280, 625, 6), (1850, 672, 6)): badge(x, y, k)

# chú giải
L = [(1, "Mở web", "CloudFront trả file React từ S3"), (2, "Gọi API", "API đọc và ghi PostgreSQL"), (3, "Đăng ảnh", "API cấp link tạm, trình duyệt gửi thẳng"), (4, "Xử lý ảnh", "S3 báo SQS, worker thu nhỏ, lưu lại"), (5, "Xem ảnh", "CloudFront lấy ảnh thu nhỏ từ S3"), (6, "Backup", "RDS tự lưu, S3 giữ dump, laptop tải về")]
o.append('<line x1="50" y1="1065" x2="2030" y2="1065" stroke="#d5dbe3" stroke-width="2"/>')
for i, (k, t, s) in enumerate(L):
    x = 66 + i * 332
    badge(x, 1110, k, 17); text(x + 28, 1116, t, 18, 600, a="start"); text(x - 16, 1150, s, 15, 400, SUB, "start")
o.append(f'<path d="M50,1195 L110,1195" stroke="{C["d"]}" stroke-width="3" stroke-dasharray="8 6"/>')
text(124, 1201, "Đường deploy tự động khi push code", 15, 400, SUB, "start")

mk = "".join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="{c}"/></marker>' for k, c in C.items())
svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Segoe UI, Arial, sans-serif"><defs>{mk}</defs><rect width="{W}" height="{H}" fill="#fff"/>{"".join(o)}</svg>'
pathlib.Path(__file__).with_name("kien-truc-v1.svg").write_text(svg, encoding="utf-8")
