# Vẽ sơ đồ ngăn chặn, giám sát, cảnh báo -> giam-sat-v1.svg (chạy: python ve-giam-sat.py)
from sodo import *
C.update({"r": "#c92a2a", "b": "#2563eb", "g": "#0f8a5f", "o": "#c2570c"})

def card(x, y, w, h, title, *subs, k="b", ic=None):
    o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="4" fill="#fff" stroke="{C[k]}" stroke-width="2"/>')
    tx = x + 16
    if ic: icon(ic, x + 40, y + h/2, 48); tx = x + 78
    top = y + h/2 - len(subs) * 10 + 5
    text(tx, top, title, 17, 600, a="start")
    for i, t in enumerate(subs): text(tx, top + 22 + i*20, t, 14.5, 400, SUB, "start")

text(50, 48, "aglow: ngăn chặn, giám sát, cảnh báo", 30, 700, a="start")
text(50, 76, "Chặn được thì chặn trước. Không chặn được thì phải thấy ngay. Thấy rồi thì phải báo tới đúng người.", 17, 400, SUB, "start")

# 1. Ngăn chặn
box(50, 105, 2030, 475, "1. NGĂN CHẶN: các lớp cửa phải đi qua", C["r"], fill="#fff8f8")
rows = [
 (150, "g-users", "Truy cập web", [
  ("CloudFront + Shield", ("che máy chủ, đỡ DDoS", "WAF: bật thêm sau"), "shield"),
  ("Security Group", ("chỉ nhận từ CloudFront", "không mở cổng SSH"), "vpc"),
  ("Nginx", ("giới hạn số lần gọi", "chặn dò mật khẩu"), None),
  ("API", ("chỉ người được mời", "kiểm tra quyền từng ảnh"), None),
  ("RDS và S3", ("không mở ra internet", "mã hóa khi lưu"), "rds")]),
 (315, "g-user", "Bạn push code", [
  ("GitHub", ("chặn commit chứa khóa", "test đạt mới được gộp"), None),
  ("Trivy", ("quét lỗ hổng trong", "Docker image"), None),
  ("IAM role + OIDC", ("dùng khóa tạm thời", "không lưu AWS key"), "iam"),
  ("Deploy", ("bản mới bị lỗi thì", "tự quay về bản cũ"), "systemsmanager"),
  ("CloudTrail", ("ghi lại ai đã làm gì", "trên tài khoản AWS"), "cloudtrail")])]
for y, ic, label, cards in rows:
    icon(ic, 125, y + 50, 60); text(125, y + 105, label, 16, 600)
    line([(170, y + 60), (211, y + 60)], "r")
    for i, (t, subs, cic) in enumerate(cards):
        x = 215 + i * 364
        card(x, y + 5, 320, 110, t, *subs, k="r", ic=cic)
        if i < 4 and not (t == "Deploy"): line([(x + 320, y + 60), (x + 360, y + 60)], "r")

# 2. Giám sát
box(50, 505, 1570, 1130, "2. GIÁM SÁT: hệ thống đang khỏe hay yếu", C["b"], fill="#f7faff")
box(90, 560, 480, 850, "EC2 số 1: ứng dụng", "#d86613", "ec2", "#fff")
card(110, 603, 350, 72, "API và worker", "số lượt gọi, độ trễ, tỉ lệ lỗi", k="b")
card(110, 685, 350, 72, "node_exporter", "CPU, RAM, ổ đĩa của máy", k="b")
card(110, 767, 350, 72, "Grafana Alloy", "đọc log rồi gửi đi", k="g")
box(730, 560, 1530, 850, "EC2 số 2: giám sát (tách riêng để máy 1 hỏng vẫn báo được)", "#d86613", "ec2", "#fff")
card(760, 612, 250, 90, "Prometheus", "lưu số liệu", "so với ngưỡng", k="b")
card(760, 740, 250, 90, "Loki", "lưu log", "để tìm nguyên nhân", k="g")
card(1250, 612, 250, 90, "Alertmanager", "gom cảnh báo trùng", "rồi gửi đi", k="o")
card(1250, 740, 250, 90, "Grafana", "biểu đồ và tra log", "chỉ mở qua đường hầm", k="b")
line([(480, 657), (756, 657)], "b"); tag(610, 642, "số liệu, mỗi 15 giây", "b")
line([(480, 803), (756, 803)], "g"); tag(610, 788, "log", "g")
line([(1010, 640), (1246, 640)], "o"); tag(1130, 625, "vượt ngưỡng", "o")
line([(1010, 680), (1130, 680), (1130, 768), (1246, 768)], "b")
line([(1010, 803), (1246, 803)], "g")

box(90, 895, 480, 1105, "Dịch vụ AWS", "#64748b", fill="#fff")
for i, (n, t) in enumerate((("ec2", "EC2 (cả hai)"), ("rds", "RDS"), ("sqs", "SQS"), ("cloudfront", "CloudFront"))):
    x, y = 135 + (i % 2) * 190, 965 + (i // 2) * 78
    icon(n, x, y, 48); text(x + 34, y + 6, t, 16, 600, a="start")
line([(480, 995), (831, 995)], "b"); tag(655, 980, "số liệu AWS tự có", "b")
line([(885, 948), (885, 856)], "o")
text(902, 895, "Canh chính máy giám sát:", 15, 600, C["o"], "start"); text(902, 915, "nó chết thì CloudWatch vẫn báo", 15, 400, C["o"], "start")
line([(931, 995), (1321, 995)], "o"); tag(1130, 980, "vượt ngưỡng", "o")
node("cloudwatch", 885, 995, "CloudWatch", "EC2 treo thì tự khởi động lại")
node("sns", 1375, 995, "SNS", "chuyển cảnh báo")

# 3. Cảnh báo
box(1610, 505, 2030, 1130, "3. CẢNH BÁO: báo tới bạn", C["o"], fill="#fffaf5")
card(1680, 612, 290, 90, "Telegram", "lỗi của app và máy chủ", k="o")
card(1680, 950, 290, 90, "Email", "lỗi của AWS, máy giám sát", "và báo sắp quá tiền", k="o")
line([(1500, 657), (1676, 657)], "o"); line([(1429, 995), (1676, 995)], "o")
line([(1825, 702), (1825, 762)], "o"); line([(1825, 950), (1825, 902)], "o")
icon("g-user", 1825, 802, 68); text(1825, 862, "Bạn trực hệ thống", 18, 600); text(1825, 884, "xem Grafana, tìm nguyên nhân, sửa", 14.5, 400, SUB)

# Ngưỡng cảnh báo
for y, k, head, items in ((1180, "r", "Khẩn, xử lý ngay", "Web không vào được   •   Hơn 5% lượt gọi API bị lỗi   •   Ổ đĩa RDS còn dưới 15%   •   Máy giám sát chết"),
                          (1225, "o", "Xem trong ngày", "API chậm hơn 1 giây   •   Hơn 50 ảnh chờ xử lý   •   Có ảnh xử lý hỏng nhiều lần   •   Backup đêm qua thất bại   •   Đã tiêu 80% ngân sách")):
    o.append(f'<rect x="50" y="{y-19}" width="190" height="30" rx="4" fill="{C[k]}"/>')
    text(145, y + 2, head, 16, 600, "#fff"); text(262, y + 2, items, 17, 400, INK, "start")
save("giam-sat-v1.svg", 2080, 1265)
