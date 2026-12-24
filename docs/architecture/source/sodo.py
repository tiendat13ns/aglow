# Hàm vẽ dùng chung cho các sơ đồ trong thư mục này
import base64, pathlib
HERE = pathlib.Path(__file__).parent
ICONS = HERE / "icons"
INK, SUB = "#1b2430", "#5b6675"
o = []   # các phần tử SVG, vẽ theo thứ tự
C = {}   # màu của từng loại đường, mỗi sơ đồ tự điền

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

def save(name, W, H):
    mk = "".join(f'<marker id="a{k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="{c}"/></marker>' for k, c in C.items())
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Segoe UI, Arial, sans-serif"><defs>{mk}</defs><rect width="{W}" height="{H}" fill="#fff"/>{"".join(o)}</svg>'
    (HERE.parent / name).write_text(svg, encoding="utf-8")
