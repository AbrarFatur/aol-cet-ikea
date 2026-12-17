// Shared helpers: header, footer, cart, money format, product drawings.
// Everything is stored in the visitor's own browser (localStorage). Nothing is sent anywhere.

const rp = n => "Rp" + Math.round(n).toLocaleString("id-ID");
const $ = (s, el = document) => el.querySelector(s);
const qs = k => new URLSearchParams(location.search).get(k);
const byId = id => PRODUCTS.find(p => p.id === id);

const store = {
  get(k, def) { try { return JSON.parse(localStorage.getItem("aolcet_" + k)) ?? def; } catch { return def; } },
  set(k, v) { localStorage.setItem("aolcet_" + k, JSON.stringify(v)); }
};

// ---------- cart ----------
const cart = {
  items() { return store.get("cart", []); },
  count() { return this.items().reduce((a, i) => a + i.qty, 0); },
  add(id, qty = 1) {
    const items = this.items();
    const f = items.find(i => i.id === id);
    if (f) f.qty += qty; else items.push({ id, qty });
    store.set("cart", items); renderCartBadge();
  },
  setQty(id, qty) {
    let items = this.items().map(i => i.id === id ? { ...i, qty } : i).filter(i => i.qty > 0);
    store.set("cart", items); renderCartBadge();
  },
  clear() { store.set("cart", []); renderCartBadge(); },
  subtotal() { return this.items().reduce((a, i) => a + byId(i.id).price * i.qty, 0); }
};

// ---------- simple drawing of each product (front view, true proportions) ----------
function drawProduct(p, size = 260) {
  const W = size, H = size * 0.75, pad = 16;
  const scale = Math.min((W - pad * 2) / Math.max(p.w, 60), (H - pad * 2) / 200);
  const w = p.w * scale, h = p.h * scale, x = (W - w) / 2, y = H - pad - h, c = p.color;
  const dark = "rgba(0,0,0,.18)";
  let s = "";
  if (p.type === "sofa") {
    const arm = 18 * scale, seat = 43 * scale, leg = 11 * scale;
    s = `<rect x="${x}" y="${y}" width="${w}" height="${h - leg}" rx="${6 * scale}" fill="${c}"/>
      <rect x="${x + arm}" y="${H - pad - seat - leg}" width="${w - 2 * arm}" height="${seat * .35}" fill="${dark}"/>
      <rect x="${x + 6}" y="${H - pad - leg}" width="4" height="${leg}" fill="#999"/><rect x="${x + w - 10}" y="${H - pad - leg}" width="4" height="${leg}" fill="#999"/>`;
  } else if (p.type === "bed") {
    const foot = 38 * scale, mat = 22 * scale;
    s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${c}" stroke="${dark}"/>
      <rect x="${x + 4}" y="${H - pad - foot - mat}" width="${w - 8}" height="${mat}" rx="4" fill="#fbfaf7" stroke="${dark}"/>
      <rect x="${x}" y="${H - pad - foot}" width="${w}" height="${foot}" fill="${c}" stroke="${dark}"/>`;
  } else if (p.type === "wardrobe") {
    const doors = p.w > 100 ? 3 : p.w > 60 ? 2 : 1, dw = w / doors;
    s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="${dark}"/>`;
    for (let i = 0; i < doors; i++) s += `<rect x="${x + i * dw + 2}" y="${y + 3}" width="${dw - 4}" height="${h - 6}" fill="none" stroke="${dark}"/><circle cx="${x + i * dw + (i % 2 ? 7 : dw - 7)}" cy="${y + h / 2}" r="2" fill="#777"/>`;
  } else if (p.type === "shelf") {
    const cols = Math.round(p.w / 38), rows = Math.round(p.h / 38), cw = w / cols, ch = h / rows;
    s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="${dark}"/>`;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) s += `<rect x="${x + k * cw + 3}" y="${y + r * ch + 3}" width="${cw - 6}" height="${ch - 6}" fill="rgba(0,0,0,.07)"/>`;
  } else {
    const top = 5 * scale;
    s = `<rect x="${x}" y="${y}" width="${w}" height="${top}" fill="${c}"/>
      <rect x="${x + 4}" y="${y}" width="${4 * scale}" height="${h}" fill="${c}"/><rect x="${x + w - 4 - 4 * scale}" y="${y}" width="${4 * scale}" height="${h}" fill="${c}"/>
      <rect x="${x + 4}" y="${y + h * .6}" width="${w - 8}" height="${top * .7}" fill="${c}" opacity=".7"/>`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" class="pdraw" role="img" aria-label="${p.name} drawing, ${p.w} cm wide, ${p.h} cm high">
    <rect width="${W}" height="${H}" fill="#f3f1ec"/><line x1="0" y1="${H - pad}" x2="${W}" y2="${H - pad}" stroke="#ddd"/>${s}
    <text x="${W - 8}" y="16" text-anchor="end" font-size="11" fill="#888">${p.w}×${p.d}×${p.h} cm</text></svg>`;
}

function card(p) {
  return `<a class="card" href="product.html?id=${p.id}">
    ${drawProduct(p)}
    <div class="card-body"><b>${p.name}</b><span>${p.desc}</span>
    <div class="price">${p.was ? `<s>${rp(p.was)}</s> ` : ""}<strong>${rp(p.price)}</strong></div></div></a>`;
}

// ---------- layout ----------
function renderCartBadge() { const b = $("#cart-count"); if (b) b.textContent = cart.count(); }

function layout(active) {
  const nav = [["index.html", "Home"], ["shop.html", "Shop"], ["room-match.html", "Room Match"], ["rewards.html", "Rewards"], ["track.html", "Track Order"]];
  document.body.insertAdjacentHTML("afterbegin", `
    <div class="disclaimer">Student project for the course Commercializing Emerging Technology (Binus University). Not affiliated with or endorsed by IKEA. No real orders or payments.</div>
    <header class="top"><a class="logo" href="index.html">AOL CET <span>IKEA</span></a>
      <nav>${nav.map(([h, t]) => `<a href="${h}" class="${active === h ? "on" : ""}">${t}</a>`).join("")}</nav>
      <a class="cart-link" href="cart.html" aria-label="Cart">Cart <span id="cart-count">0</span></a></header>`);
  document.body.insertAdjacentHTML("beforeend", `
    <footer><p><b>AOL CET IKEA</b> is a concept prototype by Group 3, BC81, Binus University Bandung (2026).</p>
    <p>Product names, prices and sizes copied from ikea.co.id on ${DATA_DATE} for study only. Drawings and 3D models were made by the team from published sizes. <a href="about.html">About and sources</a></p></footer>`);
  renderCartBadge();
  if (typeof mountChat === "function") mountChat();
}
