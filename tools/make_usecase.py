"""Draws the UML use case diagram for AOL CET IKEA.
Writes docs/uml/usecase.svg (rendered to PNG for the report) and
docs/uml/usecase.drawio (same layout, editable in draw.io / diagrams.net)."""
import html, math, pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / "docs" / "uml"
W, H = 1500, 1180
BLUE, ORANGE, GREEN, WHITE = "#D6EAF8", "#FDEBD0", "#D5F5E3", "#FFFFFF"
AX, BX, EW, EH = 540, 975, 250, 54           # column centres, ellipse size
UC = {  # id: (label, x, y, colour)
 "browse": ("Browse Products", AX, 110, WHITE),
 "ar": ("View Product in 3D and AR", AX, 200, BLUE),
 "ask": ("Ask Home Assistant", AX, 290, ORANGE),
 "match": ("Get Room Match Set", AX, 380, ORANGE),
 "login": ("Register / Log In", AX, 470, WHITE),
 "cart": ("Manage Cart", AX, 560, WHITE),
 "checkout": ("Checkout Order", AX, 650, WHITE),
 "redeem": ("Redeem Voucher", AX, 770, GREEN),
 "track": ("Track Order", AX, 870, WHITE),
 "review": ("Write Review", AX, 970, GREEN),
 "fit": ("Check Wall Fit", BX, 140, BLUE),
 "human": ("Request Human Agent", BX, 240, WHITE),
 "cost": ("Estimate Delivery Cost", BX, 600, WHITE),
 "pay": ("Make Payment", BX, 700, WHITE),
 "earn": ("Earn Points and Badges", BX, 970, GREEN),
 "admin": ("Manage Products and 3D Models", BX, 1080, WHITE),
}
ACT = {  # id: (label, x, y)  (y = head centre)
 "guest": ("Guest Visitor", 90, 330), "member": ("Registered Member", 90, 820),
 "cs": ("Customer Service Staff", 1390, 215), "ai": ("AI Engine (in-browser)", 1390, 420),
 "pg": ("Payment Gateway", 1390, 675), "dp": ("Delivery Partner", 1390, 845), "adm": ("Admin", 1390, 1055),
}
ASSOC = [("guest", u) for u in ["browse", "ar", "ask", "match", "login", "cart", "checkout"]] + \
        [("member", u) for u in ["redeem", "track", "review"]] + \
        [("cs", "human"), ("ai", "ask"), ("ai", "match"), ("pg", "pay"), ("dp", "track"), ("adm", "admin")]
DEP = [("fit", "ar", "extend"), ("human", "ask", "extend"), ("checkout", "cost", "include"),
       ("checkout", "pay", "include"), ("review", "earn", "include"), ("redeem", "checkout", "extend")]
BOX = (300, 40, 1180, 1130)

def edge_pt(cx, cy, tx, ty):  # point on ellipse border toward (tx,ty)
    a, b = EW / 2, EH / 2; dx, dy = tx - cx, ty - cy
    t = 1 / math.sqrt((dx / a) ** 2 + (dy / b) ** 2); return cx + dx * t, cy + dy * t
def actor_pt(aid, tx, ty):
    _, x, y = ACT[aid]; return (x + 28 if tx > x else x - 28), y + 30

s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" font-family="Arial, Helvetica, sans-serif">',
     '<defs><marker id="open" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="9" markerHeight="9" orient="auto"><path d="M0,0 L10,5 L0,10" fill="none" stroke="#333" stroke-width="1.5"/></marker>'
     '<marker id="tri" viewBox="0 0 12 12" refX="12" refY="6" markerWidth="14" markerHeight="14" orient="auto"><path d="M0,0 L12,6 L0,12 Z" fill="#fff" stroke="#333" stroke-width="1.3"/></marker></defs>',
     f'<rect width="{W}" height="{H}" fill="#fff"/>',
     f'<rect x="{BOX[0]}" y="{BOX[1]}" width="{BOX[2]-BOX[0]}" height="{BOX[3]-BOX[1]}" fill="none" stroke="#333" stroke-width="1.6" rx="4"/>',
     f'<text x="{(BOX[0]+BOX[2])/2}" y="{BOX[1]+26}" text-anchor="middle" font-size="18" font-weight="bold">AOL CET IKEA (website)</text>']
for a, u in ASSOC:
    _, ux, uy, _ = UC[u]; ax, ay = actor_pt(a, ux, uy); ex, ey = edge_pt(ux, uy, ax, ay)
    s.append(f'<line x1="{ax:.1f}" y1="{ay:.1f}" x2="{ex:.1f}" y2="{ey:.1f}" stroke="#333" stroke-width="1.3"/>')
for f, t, kind in DEP:
    _, fx, fy, _ = UC[f]; _, tx, ty, _ = UC[t]
    x1, y1 = edge_pt(fx, fy, tx, ty); x2, y2 = edge_pt(tx, ty, fx, fy)
    s.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="#333" stroke-width="1.3" stroke-dasharray="7,5" marker-end="url(#open)"/>')
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    s.append(f'<text x="{mx + (8 if abs(x2-x1)<5 else 0):.1f}" y="{my - 6:.1f}" text-anchor="{"start" if abs(x2-x1)<5 else "middle"}" font-size="14" fill="#333">«{kind}»</text>')
_, gx, gy = ACT["guest"]; _, mx_, my_ = ACT["member"]
s.append(f'<line x1="{mx_}" y1="{my_-20}" x2="{gx}" y2="{gy+95}" stroke="#333" stroke-width="1.3" marker-end="url(#tri)"/>')
for u, (lab, x, y, col) in UC.items():
    s.append(f'<ellipse cx="{x}" cy="{y}" rx="{EW/2}" ry="{EH/2}" fill="{col}" stroke="#333" stroke-width="1.3"/>')
    s.append(f'<text x="{x}" y="{y+5}" text-anchor="middle" font-size="15">{html.escape(lab)}</text>')
for aid, (lab, x, y) in ACT.items():
    s.append(f'<g stroke="#333" stroke-width="2" fill="none"><circle cx="{x}" cy="{y-20}" r="14" fill="#fff"/><line x1="{x}" y1="{y-6}" x2="{x}" y2="{y+40}"/>'
             f'<line x1="{x-24}" y1="{y+10}" x2="{x+24}" y2="{y+10}"/><line x1="{x}" y1="{y+40}" x2="{x-20}" y2="{y+72}"/><line x1="{x}" y1="{y+40}" x2="{x+20}" y2="{y+72}"/></g>')
    s.append(f'<text x="{x}" y="{y+94}" text-anchor="middle" font-size="15" font-weight="bold">{html.escape(lab)}</text>')
lx, ly = 20, 960
s.append(f'<rect x="{lx}" y="{ly}" width="262" height="160" fill="#fafafa" stroke="#999"/><text x="{lx+10}" y="{ly+24}" font-size="15" font-weight="bold">Legend</text>')
for i, (col, t) in enumerate([(BLUE, "3D and WebAR"), (ORANGE, "AI (chatbot, recommender)"), (GREEN, "Gamification"), (WHITE, "Core function")]):
    yy = ly + 40 + i * 28
    s.append(f'<ellipse cx="{lx+30}" cy="{yy+8}" rx="18" ry="10" fill="{col}" stroke="#333"/><text x="{lx+58}" y="{yy+13}" font-size="14">{t}</text>')
s.append('</svg>')
OUT.mkdir(parents=True, exist_ok=True); (OUT / "usecase.svg").write_text("\n".join(s), encoding="utf-8")

# draw.io version, same coordinates
cells, n = [], [2]
def nid(): n[0] += 1; return f"c{n[0]}"
ids = {}
cells.append(f'<mxCell id="box" value="AOL CET IKEA (website)" style="rounded=0;whiteSpace=wrap;html=1;verticalAlign=top;fontStyle=1;fontSize=16;fillColor=none;" vertex="1" parent="1"><mxGeometry x="{BOX[0]}" y="{BOX[1]}" width="{BOX[2]-BOX[0]}" height="{BOX[3]-BOX[1]}" as="geometry"/></mxCell>')
for u, (lab, x, y, col) in UC.items():
    ids[u] = nid(); cells.append(f'<mxCell id="{ids[u]}" value="{html.escape(lab)}" style="ellipse;whiteSpace=wrap;html=1;fillColor={col};fontSize=14;" vertex="1" parent="1"><mxGeometry x="{x-EW/2}" y="{y-EH/2}" width="{EW}" height="{EH}" as="geometry"/></mxCell>')
for a, (lab, x, y) in ACT.items():
    ids[a] = nid(); cells.append(f'<mxCell id="{ids[a]}" value="{html.escape(lab)}" style="shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;fontStyle=1;fontSize=14;" vertex="1" parent="1"><mxGeometry x="{x-24}" y="{y-34}" width="48" height="106" as="geometry"/></mxCell>')
for a, u in ASSOC:
    cells.append(f'<mxCell id="{nid()}" style="endArrow=none;html=1;" edge="1" parent="1" source="{ids[a]}" target="{ids[u]}"><mxGeometry relative="1" as="geometry"/></mxCell>')
for f, t, k in DEP:
    cells.append(f'<mxCell id="{nid()}" value="«{k}»" style="endArrow=open;dashed=1;html=1;endSize=10;" edge="1" parent="1" source="{ids[f]}" target="{ids[t]}"><mxGeometry relative="1" as="geometry"/></mxCell>')
cells.append(f'<mxCell id="{nid()}" style="endArrow=block;endFill=0;html=1;endSize=14;" edge="1" parent="1" source="{ids["member"]}" target="{ids["guest"]}"><mxGeometry relative="1" as="geometry"/></mxCell>')
xml = ('<mxfile host="app.diagrams.net"><diagram name="Use Case" id="uc"><mxGraphModel dx="1500" dy="1180" grid="1" gridSize="10" page="1" pageWidth="1500" pageHeight="1180"><root><mxCell id="0"/><mxCell id="1" parent="0"/>'
       + "".join(cells) + '</root></mxGraphModel></diagram></mxfile>')
(OUT / "usecase.drawio").write_text(xml, encoding="utf-8")
print("ok")
