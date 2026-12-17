"""Draws the site map (pages and the features placed on each) -> docs/uml/sitemap.svg"""
import html, pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / "docs" / "uml"
W, H = 1500, 760
C = {"F1": "#D6EAF8", "F2": "#FDEBD0", "F3": "#FDEBD0", "F4": "#EAEAEA", "F5": "#D5F5E3"}
FN = {"F1": "F1 Try it in your room (3D + AR)", "F2": "F2 Home Assistant chat (AI)", "F3": "F3 Room Match (AI recommender)",
      "F4": "F4 Know your total now", "F5": "F5 Reviews, points and badges"}
pages = [  # (name, file, x, y, features)
 ("Shop", "shop.html", 140, 300, []),
 ("Product", "product.html", 140, 470, [("F1", "3D model, AR, wall-fit check"), ("F4", "Delivery, assembly, total"), ("F5", "Write review (+50 pts)"), ("F3", "Goes well with")]),
 ("Room Match", "room-match.html", 420, 300, [("F3", "Room size + style + budget sets")]),
 ("Cart", "cart.html", 700, 300, [("F4", "Estimated total from postal code")]),
 ("Checkout", "checkout.html", 700, 470, [("F4", "Final cost and delivery date"), ("F5", "Use voucher, earn points")]),
 ("Track Order", "track.html", 980, 300, [("F5", "Delivered: review link")]),
 ("Rewards", "rewards.html", 1260, 300, [("F5", "Points, level, badges, voucher")]),
 ("About", "about.html", 1260, 470, []),
]
s = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" font-family="Arial, Helvetica, sans-serif"><rect width="{W}" height="{H}" fill="#fff"/>',
     '<defs><marker id="a" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10 Z" fill="#555"/></marker></defs>']
hx, hy = 700, 110
def box(x, y, name, f, w=230):
    s.append(f'<rect x="{x-w/2}" y="{y-34}" width="{w}" height="68" rx="8" fill="#23493e"/><text x="{x}" y="{y-4}" text-anchor="middle" font-size="19" font-weight="bold" fill="#fff">{name}</text><text x="{x}" y="{y+20}" text-anchor="middle" font-size="13" fill="#cfe">{f}</text>')
# links from Home
for name, f, x, y, _ in pages:
    if name in ("Product", "Checkout", "About"): continue
    s.append(f'<path d="M{hx},{hy+34} L{hx},{hy+90} L{x},{hy+90} L{x},{y-36}" fill="none" stroke="#555" stroke-width="1.6" marker-end="url(#a)"/>')
s.append(f'<path d="M{hx},{hy+34} L{hx},{hy+90} L1400,{hy+90} L1400,470 L1377,470" fill="none" stroke="#555" stroke-width="1.6" marker-end="url(#a)"/>')
for (x1, y1, x2, y2) in [(140, 334, 140, 434), (700, 334, 700, 434), (420, 334, 255, 470), (980, 334, 980, 380)]:
    pass
s.append('<line x1="140" y1="334" x2="140" y2="434" stroke="#555" stroke-width="1.6" marker-end="url(#a)"/>')
s.append('<line x1="700" y1="376" x2="700" y2="434" stroke="#555" stroke-width="1.6" marker-end="url(#a)"/>')
s.append('<path d="M420,376 L420,470 L257,470" fill="none" stroke="#555" stroke-width="1.6" stroke-dasharray="6,4" marker-end="url(#a)"/>')
s.append('<path d="M815,470 L845,470 L845,250 L980,250 L980,264" fill="none" stroke="#555" stroke-width="1.6" stroke-dasharray="6,4" marker-end="url(#a)"/>')
box(hx, hy, "Home", "index.html", 260)
for name, f, x, y, feats in pages:
    box(x, y, name, f)
    for i, (k, t) in enumerate(feats):
        yy = y + 46 + i * 34
        s.append(f'<rect x="{x-115}" y="{yy}" width="230" height="28" rx="14" fill="{C[k]}" stroke="#999"/><text x="{x}" y="{yy+19}" text-anchor="middle" font-size="13"><tspan font-weight="bold">{k}</tspan> {html.escape(t)}</text>')
s.append(f'<rect x="20" y="20" width="400" height="40" rx="20" fill="{C["F2"]}" stroke="#999"/><text x="220" y="46" text-anchor="middle" font-size="14"><tspan font-weight="bold">F2</tspan> Home Assistant chat button on every page</text>')
s.append('<text x="20" y="700" font-size="13" fill="#555">Solid arrow: main menu link. Dashed arrow: next step in the journey (Room Match set to product or cart; order placed to Track Order).</text>')
ly = 715
for i, k in enumerate(["F1", "F2", "F3", "F4", "F5"]):
    x = 20 + i * 290
    s.append(f'<rect x="{x}" y="{ly+5}" width="22" height="16" fill="{C[k]}" stroke="#999"/><text x="{x+30}" y="{ly+18}" font-size="13">{html.escape(FN[k])}</text>')
s.append('</svg>')
OUT.mkdir(parents=True, exist_ok=True); (OUT / "sitemap.svg").write_text("\n".join(s), encoding="utf-8"); print("ok")
