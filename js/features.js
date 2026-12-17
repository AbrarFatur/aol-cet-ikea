// Feature code for the prototype. Runs fully in the browser; nothing is sent to a server.

// =============== F4 Know Your Total Now: delivery estimate ===============
// Zone 1 fee (Rp169.000) and lead time (7 days) were observed on ikea.co.id for postal code 40115 (Bandung) on 17 Dec 2026.
// Zone 2 and 3 values are illustrative rules for this prototype only.
const ZONES = [
  { id: 1, name: "Near an IKEA store (Jabodetabek, Bandung, Surabaya, Bali)", fee: 169000, days: 7, real: true,
    match: pc => /^(1[0-7]|40|6[01]|80)/.test(pc) },
  { id: 2, name: "Other cities in Java", fee: 299000, days: 9, real: false, match: pc => /^[1-6]/.test(pc) },
  { id: 3, name: "Outside Java", fee: 599000, days: 14, real: false, match: pc => /^[7-9]/.test(pc) }
];
const ASSEMBLY_FROM = 99000; // "Assembly starts from Rp 99.000" on ikea.co.id product pages
function zoneFor(pc) { pc = String(pc || "").trim(); return /^\d{5}$/.test(pc) ? ZONES.find(z => z.match(pc)) : null; }
function addDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }); }
const smallItem = p => p.type === "shelf" || p.type === "table";

// =============== F5 rewards engine ===============
const LEVELS = [{ name: "Bronze", min: 0 }, { name: "Silver", min: 300 }, { name: "Gold", min: 1000 }];
const BADGES = {
  explorer: { icon: "🧭", name: "Room Explorer", how: "Viewed a product in 3D or AR" },
  matcher: { icon: "🧩", name: "Room Matcher", how: "Finished Room Match" },
  reviewer: { icon: "✍️", name: "First Review", how: "Wrote your first review" },
  critic: { icon: "⭐", name: "Trusted Reviewer", how: "Wrote 3 reviews" },
  buyer: { icon: "🛋️", name: "First Home Piece", how: "Placed your first order" },
  helper: { icon: "💬", name: "Curious Mind", how: "Asked Home Assistant 3 questions" }
};
const rewards = {
  state() { return store.get("rewards", { points: 0, badges: [], log: [], once: {} }); },
  level(p = this.state().points) { return [...LEVELS].reverse().find(l => p >= l.min); },
  next(p = this.state().points) { return LEVELS.find(l => l.min > p); },
  earn(pts, why, onceKey) {
    const s = this.state();
    if (onceKey) { if (s.once[onceKey]) return false; s.once[onceKey] = 1; }
    s.points += pts; s.log.unshift({ pts, why, at: new Date().toISOString() }); s.log = s.log.slice(0, 30);
    store.set("rewards", s); toast(`+${pts} points: ${why}`); return true;
  },
  badge(id) {
    const s = this.state(); if (s.badges.includes(id)) return;
    s.badges.push(id); store.set("rewards", s); toast(`Badge unlocked: ${BADGES[id].icon} ${BADGES[id].name}`);
  },
  spend(pts) { const s = this.state(); if (s.points < pts) return false; s.points -= pts; s.log.unshift({ pts: -pts, why: "Redeemed voucher", at: new Date().toISOString() }); store.set("rewards", s); return true; }
};
function toast(msg) {
  let t = $("#toast"); if (!t) { document.body.insertAdjacentHTML("beforeend", `<div id="toast"></div>`); t = $("#toast"); }
  t.textContent = msg; t.className = "show"; clearTimeout(t._h); t._h = setTimeout(() => t.className = "", 2600);
}

// =============== F3 Room Match: content-based recommender ===============
const STYLES = ["minimal", "scandinavian", "modern", "cozy"];
const NEEDS = { living: ["sofa", "table", "shelf"], bedroom: ["bed", "wardrobe", "shelf"] };
function styleScore(p, wanted) { // cosine similarity between one-hot style vectors
  const a = STYLES.map(s => wanted.includes(s) ? 1 : 0), b = STYLES.map(s => p.styles.includes(s) ? 1 : 0);
  const dot = a.reduce((t, v, i) => t + v * b[i], 0), n = Math.sqrt(a.reduce((t, v) => t + v, 0) * b.reduce((t, v) => t + v, 0));
  return n ? dot / n : 0;
}
function roomMatch({ room, length, width, styles, budget }) {
  const area = length * width * 10000, longWall = Math.max(length, width) * 100, shortWall = Math.min(length, width) * 100;
  const groups = NEEDS[room].map(t => PRODUCTS.filter(p => p.room === room || (t === "shelf")).filter(p => p.type === t));
  const sets = [];
  const walk = (i, pick) => {
    if (i === groups.length) {
      const total = pick.reduce((t, p) => t + p.price, 0), foot = pick.reduce((t, p) => t + p.w * p.d, 0);
      const fits = pick.every(p => p.w <= longWall && Math.min(p.w, p.d) <= shortWall), floorShare = foot / area;
      if (!fits || floorShare > 0.45 || total > budget) return;
      const style = pick.reduce((t, p) => t + styleScore(p, styles), 0) / pick.length;
      const space = 1 - Math.min(1, floorShare / 0.45);      // more free floor = better
      const value = total / budget;                            // use the budget well, but never over it
      const score = 0.55 * style + 0.25 * space + 0.20 * value;
      sets.push({ pick, total, floorShare, style, score });
      return;
    }
    for (const p of groups[i]) walk(i + 1, [...pick, p]);
  };
  walk(0, []);
  return sets.sort((a, b) => b.score - a.score).slice(0, 3);
}

// =============== F2 Ask Home Assistant: NLP intent classifier ===============
// Multinomial Naive Bayes over word unigrams+bigrams, trained in the browser on the examples below (English and Indonesian).
const TRAIN = {
  greet: ["hi", "hello", "hai", "halo", "good morning", "selamat pagi", "hey there", "permisi"],
  price: ["how much is", "price of", "berapa harga", "harganya berapa", "cost of the sofa", "is it on sale", "ada diskon", "how expensive", "murah", "cheap", "mahal", "is it cheap", "price"],
  size: ["how big is", "what size", "dimensions", "ukuran", "berapa ukurannya", "how wide", "lebar", "tinggi", "how tall", "measurements", "panjang", "big enough", "is it big enough", "how many people can sit", "seat how many", "muat berapa orang", "cukup untuk 2 orang", "how deep"],
  fit: ["will it fit", "fit in my room", "muat tidak", "muat di kamar", "my wall is 200 cm", "space is 150 cm", "kamar saya 3x3", "does it fit", "cukup tidak"],
  delivery: ["delivery cost", "ongkir", "berapa ongkir", "ongkos kirim", "biaya kirim", "shipping fee", "how long delivery", "kapan sampai", "kirim ke bandung", "deliver to postal code", "kode pos", "pengiriman", "when will it arrive"],
  assembly: ["assembly", "rakit", "jasa rakit", "can you assemble", "pasang", "install", "who builds it", "perakitan"],
  returns: ["return policy", "can i return", "retur", "pengembalian", "refund", "tukar barang", "not happy with it", "garansi", "bisa retur", "mau kembalikan barang"],
  payment: ["payment", "pay with", "cicilan", "installment", "paylater", "kredivo", "credit card", "kartu kredit", "bayar", "transfer bank"],
  stores: ["store location", "where is the store", "toko dimana", "alamat toko", "nearest store", "toko terdekat", "pick up", "click and collect", "ambil di toko", "where pick up", "pick it up", "collect my order", "pickup point"],
  recommend: ["recommend", "suggest", "rekomendasi", "saran", "what should i buy", "cocok untuk kamar kecil", "small room ideas", "minimalis", "budget 5 juta", "set for bedroom", "kamar kos", "ide kamar", "what goes with", "matching furniture"],
  human: ["talk to a person", "real person", "customer service", "cs", "agent", "manusia", "hubungi admin", "complain", "komplain", "call me", "operator", "staff", "mau komplain", "bicara dengan cs", "chat admin", "human", "speak with human", "speak to someone", "orang asli", "live chat"],
  thanks: ["thanks", "thank you", "terima kasih", "makasih", "ok thanks", "mantap"]
};
const STOP = new Set("a an the is are am i me my it its to of for in on at with and or can could do does will would you your please this that be ya ga gak saya aku kamu yang di ke ini itu dan atau mau ingin bisa apa ada what how".split(" "));
const tok = s => { const w = s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(x => x && !STOP.has(x)); return [...w, ...w.slice(1).map((x, i) => w[i] + "_" + x)]; };
const nb = (() => {
  const vocab = new Set(), cnt = {}, tot = {}, docs = {};
  let nDocs = 0;
  for (const [c, ex] of Object.entries(TRAIN)) { cnt[c] = {}; tot[c] = 0; docs[c] = ex.length; nDocs += ex.length;
    for (const e of ex) for (const t of tok(e)) { vocab.add(t); cnt[c][t] = (cnt[c][t] || 0) + 1; tot[c]++; } }
  const V = vocab.size, A = 0.05; // small Laplace smoothing suits short chat messages
  return text => {
    const ts = tok(text).filter(t => vocab.has(t));
    if (!ts.length) return { intent: "unknown", conf: 0 };
    const logp = Object.keys(TRAIN).map(c => [c, Math.log(docs[c] / nDocs) + ts.reduce((a, t) => a + Math.log(((cnt[c][t] || 0) + A) / (tot[c] + A * V)), 0)]);
    const m = Math.max(...logp.map(x => x[1])), ex = logp.map(([c, l]) => [c, Math.exp(l - m)]), sum = ex.reduce((a, x) => a + x[1], 0);
    const best = ex.sort((a, b) => b[1] - a[1])[0];
    return { intent: best[0], conf: best[1] / sum };
  };
})();
const INTENT_LABEL = { greet: "Greeting", price: "Price", size: "Size", fit: "Will it fit", delivery: "Delivery", assembly: "Assembly", returns: "Returns", payment: "Payment", stores: "Stores", recommend: "Recommendation", human: "Talk to a person", thanks: "Thanks", unknown: "Not sure" };

function findProduct(text) {
  const t = text.toLowerCase();
  const named = PRODUCTS.filter(p => t.includes(p.name.toLowerCase().replace("ö", "o")) || t.includes(p.name.toLowerCase()));
  if (named.length) return named[0];
  const types = { sofa: ["sofa"], bed: ["bed", "kasur", "ranjang"], wardrobe: ["wardrobe", "lemari"], shelf: ["shelf", "rak", "kallax"], table: ["table", "meja"] };
  for (const [ty, ws] of Object.entries(types)) if (ws.some(w => t.includes(w))) return PRODUCTS.find(p => p.type === ty);
  return typeof qs === "function" && qs("id") ? byId(qs("id")) : null;
}
function answer(text) {
  const { intent, conf } = nb(text);
  const p = findProduct(text), pc = (text.match(/\b\d{5}\b/) || [])[0], cm = +(text.match(/(\d{2,3})\s*(cm)?/) || [])[1];
  const plink = p ? `<a href="product.html?id=${p.id}">${p.name}</a>` : "";
  let r;
  const low = conf < 0.4;
  switch (low ? "unknown" : intent) {
    case "greet": r = "Hi! I can help with size, price, delivery cost, assembly, returns and payment. You can also ask for a real person any time."; break;
    case "thanks": r = "You're welcome. Happy decorating!"; break;
    case "price": r = p ? `${plink} costs <b>${rp(p.price)}</b>${p.was ? ` (was ${rp(p.was)})` : ""}.` : "Which product? For example: \"price of KLIPPAN\"."; break;
    case "size": r = p ? `${plink} is ${p.w} cm wide, ${p.d} cm deep and ${p.h} cm high.` : "Which product? For example: \"size of MALM bed\"."; break;
    case "fit":
      if (p && cm) r = cm >= p.w + 10 ? `Yes. ${plink} is ${p.w} cm wide, so a ${cm} cm space leaves ${cm - p.w} cm free. Try it in AR on the product page to be sure.` : `Probably not. ${plink} is ${p.w} cm wide and your space is ${cm} cm. Keep at least 10 cm extra. Try Room Match for smaller options.`;
      else r = "Tell me the product and your space in cm, for example: \"will KLIPPAN fit in 200 cm?\""; break;
    case "delivery": {
      const z = zoneFor(pc || store.get("postal", ""));
      r = z ? `To postal code ${pc || store.get("postal", "")}: delivery about <b>${rp(z.fee)}</b>, earliest around <b>${addDays(z.days)}</b>.${z.real ? "" : " (prototype estimate)"}` : "Send me your 5-digit postal code, for example: \"delivery to 40115\"."; break; }
    case "assembly": r = `Assembly service starts from <b>${rp(ASSEMBLY_FROM)}</b>. You can add it on the product page and see the full total.`; break;
    case "returns": r = "IKEA Indonesia offers a 90-day return policy. In this prototype no real orders are made."; break;
    case "payment": r = "On ikea.co.id you can pay with 0% credit card instalments or a non-credit-card paylater option (Kredivo). This prototype only simulates payment."; break;
    case "stores": r = "IKEA Indonesia has 7 stores: Alam Sutera, Sentul City, Jakarta Garden City, Mal Taman Anggrek, Kota Baru Parahyangan (Bandung), Surabaya and Bali, plus 17 Click & Collect pick-up points."; break;
    case "recommend": r = `Try <a href="room-match.html">Room Match</a>: give your room size, style and budget and I will pick a set that fits.`; break;
    case "human": r = `Sure. <button class="btn" style="padding:6px 12px" onclick="handoff()">Connect me to a person</button>`; break;
    default: r = `Sorry, I am not sure I understood. <button class="btn alt" style="padding:6px 12px" onclick="handoff()">Ask a person instead</button>`;
  }
  return { r, intent: low ? "unknown" : intent, conf };
}
function handoff() {
  const n = "CS-" + Math.floor(100000 + Math.random() * 899999);
  addMsg("bot", `Request <b>${n}</b> sent to Customer Service (demo). In the real site a staff member joins this chat during opening hours. Average wait shown here would come from live data.`);
}
function addMsg(who, html, meta) {
  const box = $("#chat-log"); box.insertAdjacentHTML("beforeend", `<div class="msg ${who}">${html}${meta ? `<small>${meta}</small>` : ""}</div>`); box.scrollTop = box.scrollHeight;
}
function mountChat() {
  document.body.insertAdjacentHTML("beforeend", `
  <button id="chat-fab" aria-label="Open Home Assistant">💬 Ask</button>
  <section id="chat" hidden aria-label="Home Assistant">
    <header><b>Home Assistant</b><span class="muted" style="color:#dfe">AI, runs in your browser</span><button id="chat-x" aria-label="Close">×</button></header>
    <div id="chat-log"></div>
    <div class="chips" id="chat-chips"></div>
    <form id="chat-f"><input id="chat-in" placeholder="Ask about size, delivery, returns..." autocomplete="off"><button class="btn">Send</button></form>
  </section>`);
  const open = () => { $("#chat").hidden = false; $("#chat-in").focus(); if (!$("#chat-log").children.length) addMsg("bot", answer("hello").r); };
  $("#chat-fab").onclick = open; $("#chat-x").onclick = () => $("#chat").hidden = true;
  const p = qs("id") && byId(qs("id"));
  const sugg = p ? [`Will ${p.name} fit in 200 cm?`, "Delivery to 40115", "Can I return it?", "Talk to a person"] : ["Price of KLIPPAN", "Delivery to 40115", "Rekomendasi kamar kecil", "Talk to a person"];
  $("#chat-chips").innerHTML = sugg.map(s => `<button type="button" class="chip">${s}</button>`).join("");
  $("#chat-chips").onclick = e => { if (e.target.tagName === "BUTTON") { $("#chat-in").value = e.target.textContent; $("#chat-f").requestSubmit(); } };
  $("#chat-f").onsubmit = e => {
    e.preventDefault(); const q = $("#chat-in").value.trim(); if (!q) return;
    addMsg("me", q.replace(/</g, "&lt;")); $("#chat-in").value = "";
    const a = answer(q);
    setTimeout(() => addMsg("bot", a.r, `Understood as: ${INTENT_LABEL[a.intent]} (${Math.round(a.conf * 100)}%)`), 250);
    const n = store.get("asked", 0) + 1; store.set("asked", n); if (n === 3) { rewards.badge("helper"); rewards.earn(15, "Asked Home Assistant 3 questions", "helper"); }
  };
}
