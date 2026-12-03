// 洗漱包刻字制版：选图案 → 填顾客内容 → 下载生产稿（文字全部转曲线，工厂不用装字体）
const FONTS = { pf4: "playfair-display-400", pf9: "playfair-display-900", cz4: "cinzel-400", cz6: "cinzel-600",
  mont: "montserrat-700", bebas: "bebas-neue-400", vibes: "great-vibes-400", dafoe: "mr-dafoe-400", yt: "yellowtail-400" };
const F = {};
const LEATHER = [["焦糖", "#7A4A2B"], ["浅棕", "#8E5A34"], ["深棕", "#4E3022"], ["黑", "#262220"]];
const GOLD = '<linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="0" y1="20" x2="120" y2="250"><stop offset="0" stop-color="#E8CB8A"/><stop offset=".55" stop-color="#C79A4F"/><stop offset="1" stop-color="#A97C3A"/></linearGradient>';
const S = { cur: 0, vals: {}, mode: "gold", leather: 0, mm: 90, mmH: 60, dpi: 600, order: "", custom: null, thr: 140, inv: false };
const $ = (q) => document.querySelector(q);
let uid = 0;

async function loadFont(u) { try { const r = await fetch(u); return r.ok ? opentype.parse(await r.arrayBuffer()) : null; } catch { return null; } }
async function loadFonts() {
  await Promise.all(Object.entries(FONTS).map(async ([k, f]) => {
    F[k] = (await Promise.all([loadFont(`fonts/${f}.woff`), loadFont(`fonts/${f}-ext.woff`)])).filter(Boolean);
  }));
}

// —— 文字排版成路径 ——
function glyphRun(str, fk, miss) {
  const fonts = F[fk], runs = [];
  for (const ch of str) {
    let fi = fonts.findIndex((f) => f.charToGlyphIndex(ch) > 0);
    if (fi < 0) { if (ch.trim()) miss.add(ch); fi = 0; }
    const l = runs[runs.length - 1];
    if (l && l.fi === fi) l.s += ch; else runs.push({ fi, s: ch });
  }
  const items = [];
  for (const r of runs) { const f = fonts[r.fi]; for (const g of f.stringToGlyphs(r.s)) items.push({ f, g }); }
  return items;
}
function build(items, size, ls, ws, cx, y) {
  let x = 0; const pos = [];
  items.forEach((it, i) => {
    const sc = size / it.f.unitsPerEm;
    if (i > 0) { const p = items[i - 1]; if (p.f === it.f) x += (it.f.getKerningValue(p.g, it.g) || 0) * sc; x += ls; }
    pos.push(x); x += it.g.advanceWidth * sc;
    if (it.g.unicode === 32) x += ws;
  });
  const x0 = cx - x / 2; let d = ""; const bb = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
  items.forEach((it, i) => {
    const p = it.g.getPath(x0 + pos[i], y, size); const b = p.getBoundingBox();
    if (b.x2 > b.x1) { bb.x1 = Math.min(bb.x1, b.x1); bb.x2 = Math.max(bb.x2, b.x2); bb.y1 = Math.min(bb.y1, b.y1); bb.y2 = Math.max(bb.y2, b.y2); }
    d += p.toPathData(2);
  });
  return { d, bb };
}
function textSvg(el, val, I, id, miss) {
  let s = (val ?? "").replace(/\s+/g, " ").trim();
  if (el.upper) s = s.toUpperCase();
  if (!s) return "";
  const items = glyphRun(s, el.font, miss);
  let size = el.size, ls = el.ls || 0, ws = el.ws || 0, y = el.y;
  let r = build(items, size, ls, ws, el.x, y);
  const w = r.bb.x2 - r.bb.x1;
  if (el.maxW && w > el.maxW) {   // 太长自动缩小，并往上提一点保持视觉居中
    const k = el.maxW / w; y = el.y - el.size * (1 - k) * 0.35;
    size *= k; ls *= k; ws *= k; r = build(items, size, ls, ws, el.x, y);
  }
  const m = el.mask ? ` mask="url(#${id}${el.mask})"` : "";
  return `<path fill="${I}"${m} d="${r.d}"/>`;
}

// —— 自定义来图：二值化成「白色=刻」的透明 PNG，当遮罩用 ——
function customSvg(I, id) {
  const cu = S.custom;
  if (!cu) return `<rect x="${c-150}" y="40" width="300" height="180" rx="14" stroke="${I}" stroke-width="2.5" stroke-dasharray="10 8" fill="none"/>` +
    `<text x="${c}" y="138" text-anchor="middle" font-size="20" font-family="sans-serif" fill="${I}">在右边上传买家的图</text>`;
  const bw = 400, bh = 230, sc = Math.min(bw / cu.w, bh / cu.h), w = cu.w * sc, h = cu.h * sc, x = c - w / 2, y = (H - h) / 2;
  return `<mask id="${id}cu" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><image href="${cu.url}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/></mask>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${I}" mask="url(#${id}cu)"/>`;
}
async function processCustom() {
  const src = S.customSrc; if (!src) return;
  const cv = document.createElement("canvas"), k = Math.min(1, 2400 / Math.max(src.width, src.height));
  cv.width = Math.round(src.width * k); cv.height = Math.round(src.height * k);
  const ctx = cv.getContext("2d"); ctx.drawImage(src, 0, 0, cv.width, cv.height);
  const im = ctx.getImageData(0, 0, cv.width, cv.height), p = im.data;
  let x1 = cv.width, y1 = cv.height, x2 = -1, y2 = -1;
  for (let i = 0; i < p.length; i += 4) {
    const lum = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
    let on = p[i + 3] > 128 && lum < S.thr; if (S.inv && p[i + 3] > 128) on = !on;
    p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = on ? 255 : 0;
    if (on) { const q = i / 4, x = q % cv.width, y = (q / cv.width) | 0; if (x < x1) x1 = x; if (x > x2) x2 = x; if (y < y1) y1 = y; if (y > y2) y2 = y; }
  }
  if (x2 < 0) { S.custom = null; return; }
  ctx.putImageData(im, 0, 0);
  const out = document.createElement("canvas"); out.width = x2 - x1 + 1; out.height = y2 - y1 + 1;
  out.getContext("2d").drawImage(cv, x1, y1, out.width, out.height, 0, 0, out.width, out.height);
  S.custom = { url: out.toDataURL("image/png"), w: out.width, h: out.height };
}

// —— 渲染 ——
function vals(i) {
  if (!S.vals[i]) { S.vals[i] = {}; for (const t of DESIGNS[i].texts) S.vals[i][t.key] = t.def; }
  return S.vals[i];
}
function body(i, I, v, miss) {
  const d = DESIGNS[i], id = `u${++uid}_`;
  let s = d.raw(I, id);
  if (d.custom) s += customSvg(I, id);
  for (const t of d.texts) s += textSvg(t, v[t.key], I, id, miss);
  return s;
}
function svgGold(i, v, miss) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${GOLD}</defs><g class="ink">${body(i, "url(#gold)", v, miss)}</g></svg>`;
}

// 生产稿：黑色、裁到图案边缘、按毫米标尺寸
function prodSvg(i) {
  const inner = body(i, "#000", vals(i), new Set());
  const tmp = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  tmp.setAttribute("viewBox", `0 0 ${W} ${H}`); tmp.style.cssText = "position:absolute;left:-9999px;width:440px;height:260px";
  tmp.innerHTML = `<g>${inner}</g>`; document.body.appendChild(tmp);
  const b = tmp.firstChild.getBBox(); tmp.remove();
  const pad = 1, x = b.x - pad, y = b.y - pad, w = b.width + pad * 2, h = b.height + pad * 2;
  const k = Math.min(S.mm / w, S.mmH / h), mmW = +(w * k).toFixed(1), mmH = +(h * k).toFixed(1);
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${mmW}mm" height="${mmH}mm" viewBox="${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}">${inner}</svg>`, mmW, mmH };
}
function prodPng(i) {
  const { svg, mmW, mmH } = prodSvg(i);
  const pw = Math.round(mmW / 25.4 * S.dpi), ph = Math.round(mmH / 25.4 * S.dpi);
  return new Promise((ok, bad) => {
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement("canvas"); cv.width = pw; cv.height = ph;
      const ctx = cv.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, pw, ph); ctx.drawImage(img, 0, 0, pw, ph);
      cv.toBlob(ok, "image/png");
    };
    img.onerror = bad;
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
}
function fname(ext) {
  const d = DESIGNS[S.cur], v = vals(S.cur);
  const who = (v.name || v.ini || Object.values(v).join("") || "").replace(/[^\w\-]+/g, "").slice(0, 20);
  return [S.order.trim().replace(/[^\w\-]+/g, "") || "plate", String(S.cur + 1).padStart(2, "0") + d.title.replace(/\W+/g, ""), who].filter(Boolean).join("_") + "." + ext;
}
function save(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000); }

function renderGallery() {
  $("#gallery").innerHTML = DESIGNS.map((d, i) =>
    `<button class="tile${i === S.cur ? " on" : ""}" data-i="${i}" style="--lea:${LEATHER[i % 4][1]}">
      <div class="lea">${svgGold(i, Object.fromEntries(d.texts.map((t) => [t.key, t.def])), new Set())}</div>
      <div class="cap"><b>${String(i + 1).padStart(2, "0")}</b>${d.title}<span>${d.group}</span></div></button>`).join("");
}
function renderForm() {
  const d = DESIGNS[S.cur], v = vals(S.cur);
  $("#dtitle").textContent = `${String(S.cur + 1).padStart(2, "0")} ${d.title}`;
  $("#dcn").textContent = d.cn;
  $("#fields").innerHTML = d.texts.map((t) =>
    `<label>${t.label}<input data-k="${t.key}" value="${(v[t.key] ?? "").replace(/"/g, "&quot;")}" ${t.max ? `maxlength="${t.max}"` : ""} placeholder="${t.def}"></label>`).join("") +
    (d.custom ? `<label>买家的图（PNG / JPG / SVG，深色部分=刻出来）<input type="file" id="up" accept="image/*"></label>
      <label>黑白分界 <input type="range" id="thr" min="20" max="240" value="${S.thr}"></label>
      <label class="chk"><input type="checkbox" id="inv" ${S.inv ? "checked" : ""}> 反过来（浅色部分刻）</label>` : "");
  $("#fields").querySelectorAll("input[data-k]").forEach((el) => el.addEventListener("input", () => { v[el.dataset.k] = el.value; renderPreview(); }));
  if (d.custom) {
    $("#up").addEventListener("change", (e) => {
      const f = e.target.files[0]; if (!f) return;
      const img = new Image(); img.onload = async () => { S.customSrc = img; await processCustom(); renderPreview(); }; img.src = URL.createObjectURL(f);
    });
    $("#thr").addEventListener("input", async (e) => { S.thr = +e.target.value; await processCustom(); renderPreview(); });
    $("#inv").addEventListener("change", async (e) => { S.inv = e.target.checked; await processCustom(); renderPreview(); });
  }
  renderPreview();
}
function renderPreview() {
  const miss = new Set(), box = $("#preview");
  if (S.mode === "gold") {
    box.className = "lea big"; box.style.setProperty("--lea", LEATHER[S.leather][1]);
    box.innerHTML = svgGold(S.cur, vals(S.cur), miss);
  } else {
    box.className = "prod big"; box.style.removeProperty("--lea");
    body(S.cur, "#000", vals(S.cur), miss);
    box.innerHTML = prodSvg(S.cur).svg.replace(/width="[^"]+mm" height="[^"]+mm"/, "");
  }
  const { mmW, mmH } = prodSvg(S.cur);
  $("#size").textContent = `成品图案 ${mmW} × ${mmH} mm`;
  $("#warn").textContent = miss.size ? `⚠ 这些字符字体里没有，会刻不出来：${[...miss].join(" ")}` : "";
  const noArt = DESIGNS[S.cur].custom && !S.custom;
  document.querySelectorAll(".exp").forEach((b) => (b.disabled = noArt));
}

async function init() {
  await loadFonts();
  $("#loading").remove();
  renderGallery(); renderForm();
  $("#leathers").innerHTML = LEATHER.map(([n, col], i) => `<button data-l="${i}" style="background:${col}" title="${n}">${n}</button>`).join("");
  $("#gallery").addEventListener("click", (e) => {
    const t = e.target.closest(".tile"); if (!t) return;
    S.cur = +t.dataset.i; document.querySelectorAll(".tile").forEach((x) => x.classList.toggle("on", x === t)); renderForm();
    if (innerWidth < 900) $("#editor").scrollIntoView({ behavior: "smooth" });
  });
  $("#leathers").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; S.leather = +b.dataset.l; S.mode = "gold"; syncMode(); renderPreview(); });
  document.querySelectorAll("[name=mode]").forEach((r) => r.addEventListener("change", () => { S.mode = r.value; renderPreview(); }));
  $("#mm").addEventListener("input", (e) => { S.mm = Math.max(10, +e.target.value || 90); renderPreview(); });
  $("#mmh").addEventListener("input", (e) => { S.mmH = Math.max(10, +e.target.value || 60); renderPreview(); });
  $("#dpi").addEventListener("change", (e) => (S.dpi = +e.target.value));
  $("#order").addEventListener("input", (e) => (S.order = e.target.value));
  $("#reset").addEventListener("click", () => { delete S.vals[S.cur]; renderForm(); });
  $("#dlsvg").addEventListener("click", () => save(new Blob([prodSvg(S.cur).svg], { type: "image/svg+xml" }), fname("svg")));
  $("#dlpng").addEventListener("click", async () => save(await prodPng(S.cur), fname("png")));
  $("#copy").addEventListener("click", async (e) => {
    try { await navigator.clipboard.write([new ClipboardItem({ "image/png": prodPng(S.cur) })]); flash(e.target, "已复制 ✓"); }
    catch { flash(e.target, "复制失败，请用下载"); }
  });
}
function syncMode() { document.querySelectorAll("[name=mode]").forEach((r) => (r.checked = r.value === S.mode)); }
function flash(b, t) { const o = b.textContent; b.textContent = t; setTimeout(() => (b.textContent = o), 1500); }
init();
