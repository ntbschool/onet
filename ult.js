/* ท่าไม้ตายตอนชนะบอส วาดบน canvas 1280×720 · draw(ctx, t) ให้ภาพเดิมเสมอเมื่อ t เท่าเดิม จึงใช้ทั้งในเกมและอัดวิดีโอ */
(function () {
  const W = 1280, H = 720, G = 640;
  const T = { cut: 1.25, back: 2.75, s1: 3.1, s2: 3.36, s3: 3.62, sky: 3.95, drop: 4.78, hit: 4.95, boom: 5.38, pose: 6.35, word: 6.98, end: 8.8 };
  const R = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), p = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
  const out = (k) => 1 - Math.pow(1 - k, 3), inn = (k) => k * k * k, back = (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
  // แถบภาพ: คอลัมน์ จำนวนเฟรม จุดเท้า (px) และขนาดวาด
  const SHEET = {};
  let I = {}, bits = [], tmp, BASE, DS = 1, DIZZY = 1, BITE = 1;
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  /** o = { base: ที่อยู่โฟลเดอร์ img/, boss: ชื่อบอส } พิกัดบอสมาจาก HERO_ART */
  async function init(o) {
    const id = o.hero || "knight"; C = HEROES[id]; readyKey = id + "|" + o.boss; still = null; I = {};
    const h = o.base + "hero/", b = o.base + "bg/", H = window.HERO_ART, M = H.MON[o.boss], A = H.MON_ANIM[o.boss];
    const HA = H.ANIM[id], list = { big: o.base + `ult/${id}_big.webp` };
    for (const p of ["idle", "walk", "strike"]) list[p] = h + `${id}_a_${p}.${HA.ext || "png"}?v=${HA.v}`;
    for (const p of ["idle", "bite", "hurt"]) list["d_" + p] = o.base + H.monFile(o.boss, p).replace(/^img\//, "");
    for (const k of ["sky", "far", "mid", "clouds", "ground"]) { list[k] = b + `boss_${k}.webp`; list["d_" + k] = b + `day_${k}.webp`; }
    await Promise.all(Object.keys(list).map(async (k) => { const im = await load(list[k]); I[k] = window.createImageBitmap ? await createImageBitmap(im).catch(() => im) : im; }));
    bake(""); bake("d_");
    DS = Math.min(1.45, 405 / M.h);
    for (const p of ["idle", "bite", "hurt"]) { const a = A[p], u = I["d_" + p].width / a.cols / a.w; SHEET["d_" + p] = { c: a.cols, r: Math.ceil(a.n / a.cols), ax: (M.ax - a.x) * u, ay: (M.h - a.y) * u, k: 1 / u, n: a.n }; }
    for (const p of ["idle", "walk", "strike"]) { const a = HA.layers[p], c = a.cols || a.n, P = H.POSES[id], u = I[p].width / c / a.w; SHEET[p] = { c, r: a.cols ? Math.ceil(a.n / c) : 1, ax: (P.ax - a.x) * u, ay: (P.h - a.y) * u, k: 1.7 / u, n: a.n, fps: a.fps }; }
    if (id === "astro" && !SCENE.space) bakeSpace();
    DIZZY = A.hurt.n - 1; BITE = o.boss === "dragon" ? 1 : 2;
    tmp = document.createElement("canvas"); tmp.width = W; tmp.height = 720;
    // เก็บสีของบอสเป็นจุด ๆ ไว้ให้แตกเป็นละอองแสง
    const c = document.createElement("canvas"); c.width = 640; c.height = 600;
    const x = c.getContext("2d", { willReadFrequently: true }); spr(x, "d_hurt", DIZZY, 320, 560, DS);
    const px = x.getImageData(0, 0, 640, 600).data; bits = [];
    for (let yy = 4; yy < 600; yy += 9) for (let xx = 4; xx < 640; xx += 9) { const i = (yy * 640 + xx) * 4; if (px[i + 3] > 200 && px[i] + px[i + 1] + px[i + 2] > 130) bits.push([xx - 320, yy - 560, px[i], px[i + 1], px[i + 2]]); }
    await Promise.all(["700 90px Mitr", "600 30px Mitr"].map((f) => document.fonts.load(f, "ดาบชนะ!")));
  }
  function spr(g, name, f, x, y, s, o = {}) {
    const S = SHEET[name], im = I[name], w = im.width / S.c, h = im.height / S.r;
    s *= S.k || 1; g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.scale(o.flip ? -s * (o.sx || 1) : s * (o.sx || 1), s * (o.sy || 1)); if (o.a != null) g.globalAlpha *= o.a;
    g.drawImage(im, (f % S.c) * w, Math.floor(f / S.c) * h, w, h, -S.ax, -S.ay, w, h); g.restore();
  }
  /** วาดเป็นเงาสีเดียว */
  let Q = .5; // เงาที่พุ่งเร็ววาดครึ่งความละเอียดก็พอ ประหยัดแรงเครื่อง · ฉากเงาดำใช้เต็ม
  const follow = (x, m) => { x.setTransform(Q, 0, 0, Q, 0, 0); x.transform(m.a, m.b, m.c, m.d, m.e, m.f); };
  function shade(g, color, a, fn, q = .5) {
    Q = q; const w = Math.ceil(g.canvas.width * q), h = Math.ceil(g.canvas.height * q);
    if (tmp.width < w || tmp.height < h) { tmp.width = w; tmp.height = h; }
    const x = tmp.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, w, h); follow(x, BASE); fn(x);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, w, h); x.globalCompositeOperation = "source-over";
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha *= a; g.drawImage(tmp, 0, 0, w, h, 0, 0, w / q, h / q); g.restore();
  }
  const add = (g, fn) => { g.save(); g.globalCompositeOperation = "lighter"; fn(); g.restore(); };
  const GLOW = {};
  function glow(g, x, y, r, col, a = 1) {
    if (r <= 0 || a <= 0) return;
    let c = GLOW[col];
    if (!c) {
      c = GLOW[col] = document.createElement("canvas"); c.width = c.height = 256; const z = c.getContext("2d"), q = z.createRadialGradient(128, 128, 0, 128, 128, 128);
      q.addColorStop(0, `rgba(${col},1)`); q.addColorStop(.35, `rgba(${col},.45)`); q.addColorStop(1, `rgba(${col},0)`); z.fillStyle = q; z.fillRect(0, 0, 256, 256);
    }
    g.save(); g.globalAlpha *= Math.min(1, a); g.drawImage(c, x - r, y - r, r * 2, r * 2); g.restore();
  }
  function bolt(g, x1, y1, x2, y2, seed, w, a = 1, jag = 1) {
    const n = Math.max(5, Math.round(Math.hypot(x2 - x1, y2 - y1) / 42)), L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / L, ny = (x2 - x1) / L, P = [];
    for (let i = 0; i <= n; i++) { const k = i / n, o = i && i < n ? (R(seed + i * 3.7) - .5) * 70 * jag : 0; P.push([mix(x1, x2, k) + nx * o, mix(y1, y2, k) + ny * o]); }
    const line = (ww, col, aa) => { g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.lineWidth = ww; g.strokeStyle = col; g.globalAlpha = aa * a; g.stroke(); };
    add(g, () => { g.lineJoin = "round"; g.lineCap = "round"; line(w * 5, "#1d5bff", .22); line(w * 2.4, "#39a8ff", .55); line(w, "#ffffff", 1); });
    if (w > 3) for (let j = 0; j < 3; j++) { const q = P[1 + Math.floor(R(seed + j * 9) * (n - 2))], an = R(seed + j) * 6.28; bolt(g, q[0], q[1], q[0] + Math.cos(an) * 110, q[1] + Math.abs(Math.sin(an)) * 130, seed + 50 + j, w * .35, a * .8, .6); }
  }
  /** คมดาบเสี้ยวพระจันทร์ กวาดจากต้นไปปลาย */
  function cut(g, x, y, len, wid, rot, k, col = "90,190,255") {
    if (k <= 0 || k >= 1) return;
    const grow = out(cl(k / .35)), thin = 1 - inn(cl((k - .25) / .75)), L = len * grow;
    g.save(); g.translate(x, y); g.rotate(rot); g.globalCompositeOperation = "lighter";
    for (const [m, c, a] of [[2.6, `rgba(${col},1)`, .28], [1.5, `rgba(${col},1)`, .6], [.8, "#fff", 1]]) {
      const w = wid * m * thin; g.globalAlpha = a * Math.min(1, thin * 1.6); g.fillStyle = c;
      g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -w - wid * .5, L, 0); g.quadraticCurveTo(0, w * .2 - wid * .5, -L, 0); g.fill();
    }
    g.restore();
  }
  function rush(g, cx, cy, t, a, col = "255,255,255", n = 60, r0 = 300) {
    const s = Math.floor(t * 20); g.save(); g.fillStyle = `rgba(${col},${a})`;
    for (let i = 0; i < n; i++) { const an = (i + R(i + s * 7)) / n * 6.283, r = r0 + R(i * 3 + s) * 220, w = .004 + R(i * 5 + s) * .012; g.beginPath(); g.moveTo(cx + Math.cos(an) * r, cy + Math.sin(an) * r); g.lineTo(cx + Math.cos(an - w) * 1600, cy + Math.sin(an - w) * 1600); g.lineTo(cx + Math.cos(an + w) * 1600, cy + Math.sin(an + w) * 1600); g.fill(); }
    g.restore();
  }
  function word(g, s, x, y, size, o = {}) {
    g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.transform(1, 0, o.skew || 0, 1, 0, 0); g.scale(o.k || 1, o.k || 1); g.globalAlpha *= o.a == null ? 1 : o.a;
    const font = (z) => { g.font = `${o.w || 700} ${z}px Mitr, "Noto Sans Thai", sans-serif`; }; font(size); if (o.max) { const m = g.measureText(s).width; if (m > o.max) font(size = Math.floor(size * o.max / m)); } g.textAlign = o.align || "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
    (o.lines || []).forEach(([c, w]) => { g.strokeStyle = c; g.lineWidth = w; g.strokeText(s, 0, o.dy && w === o.lines[0][1] ? o.dy : 0); });
    const f = g.createLinearGradient(0, -size, 0, size * .25); (o.fill || ["#fff"]).forEach((c, i, L) => f.addColorStop(L.length > 1 ? i / (L.length - 1) : 0, c)); g.fillStyle = f; g.fillText(s, 0, 0); g.restore();
  }

  const SCENE = {};
  function bake(d) {
    const c = document.createElement("canvas"); c.width = 1880; c.height = 930; const g = c.getContext("2d", { alpha: false }); g.translate(300, 60);
    const lay = (im, par, y = 0, s = 1.06) => g.drawImage(im, -440 - par, y, im.width * s, im.height * s);
    g.drawImage(I[d + "sky"], 0, 0, 2048, 4, -440, -60, 2171, 62); // ขอบบนกันจอสั่นแล้วเห็นขอบภาพ
    lay(I[d + "sky"], 0); lay(I[d + "far"], 6); lay(I[d + "clouds"], 60); lay(I[d + "mid"], 14); const gr = I[d + "ground"]; lay(gr, 0, H - 160 * 1.06 + 4); g.drawImage(gr, 0, gr.height - 14, gr.width, 14, -440, 718, gr.width * 1.06, 150);
    SCENE[d] = c;
  }
  function scenery(g, t, dark, d = "") {
    g.drawImage(SCENE[d], -300, -60);
    if (dark) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, `rgba(${C.tint},${dark})`); q.addColorStop(1, `rgba(${C.tint},${dark * .85})`); g.fillStyle = q; g.fillRect(-300, -300, W + 600, H + 600); }
  }
  const HS = .8, HX = 330, DX = 900, H2 = 560, D2 = 1010;
  const shadow = (g, x, w, a = .35) => { g.save(); g.fillStyle = `rgba(0,0,20,${a})`; g.beginPath(); g.ellipse(x, G + 2, w, w * .13, 0, 0, 7); g.fill(); g.restore(); };
  function cam(g, x, y, z, rot = 0, sh = 0, t = 0) { const s = Math.floor(t * 40); g.translate(W / 2 + (R(s) - .5) * sh, H / 2 + (R(s + 9) - .5) * sh); g.rotate(rot); g.scale(z, z); g.translate(-x, -y); }

  /* 1 รวมพลัง */
  function charge(g, t) {
    const k = t / T.cut, z = mix(1, 1.42, out(p(t, .15, T.cut)));
    g.save(); cam(g, mix(640, 440, out(p(t, .1, 1.1))), mix(360, 430, out(p(t, .1, 1.1))), z, 0, 5 * k, t);
    scenery(g, t, .72 * p(t, 0, .4));
    if (C.scene) { g.save(); g.globalAlpha = p(t, .1, .6); scenery(g, t, 0, C.scene); g.restore(); }
    if (C.back) C.back(g, t, p(t, .1, .8));
    shadow(g, DX, 170); spr(g, t < .75 ? "d_idle" : "d_idle", [0, 1, 2, 2][Math.min(3, Math.floor(t * 4))], DX, G, DS);
    g.save(); g.globalAlpha = .45 * p(t, 0, .4); g.fillStyle = "#070c30"; g.restore();
    const f = t < .22 ? 0 : t < .38 ? 1 : 2, tip = tipAt(HX, G, HS);
    add(g, () => { glow(g, HX, G - 170, 330 * p(t, .2, 1), C.aura[0], .55); glow(g, HX, G, 240 * p(t, .3, 1), C.aura[1], .5); });
    for (let i = 0; i < 70; i++) { const st = R(i) * .9, q = p(t, st, st + .42); if (q <= 0 || q >= 1) continue; const an = R(i + 40) * 6.28, r = 420 * (1 - inn(q) * 1) * (1 - q * .4), tx = f === 2 ? tip[0] : HX, ty = f === 2 ? tip[1] : G - 200, x = tx + Math.cos(an) * r, y = ty + Math.sin(an) * r * .8;
      add(g, () => { g.strokeStyle = C.dust[i % 3 ? 0 : 1]; g.lineWidth = 3; g.globalAlpha = q; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * 34 * (1 - q * .5), y + Math.sin(an) * 28); g.stroke(); }); }
    shadow(g, HX, 100); spr(g, "strike", F(f), HX + (R(Math.floor(t * 30)) - .5) * 4 * k, G, HS);
    if (f === 2) { add(g, () => { glow(g, tip[0], tip[1], 60 + 130 * p(t, .4, 1.2), C.aura[1], .95); }); if (C === HEROES.knight) { const s = Math.floor(t * 14); for (let j = 0; j < 3; j++) bolt(g, tip[0], tip[1], tip[0] + (R(s + j) - .5) * 300, tip[1] + (R(s + j + 5) - .35) * 260, s * 3 + j * 11, 2.2, .85, .7); } }
    g.restore();
  }
  /* 2 เปิดตัวเต็มจอ */
  let still = null, readyKey = "";
  function cutin(g, t) {
    const cw = g.canvas.width, ch = g.canvas.height;
    if (!still || still.width !== cw || still._b !== readyKey) { still = document.createElement("canvas"); still.width = cw; still.height = ch; still._b = readyKey; const z = still.getContext("2d", { alpha: false }); z.setTransform(BASE); charge(z, T.cut - .01); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(still, 0, 0); g.restore();
    const u = t - T.cut, dur = T.back - T.cut, inK = out(cl(u / .2)), outK = inn(cl((u - dur + .2) / .2));
    g.fillStyle = `rgba(3,6,30,${.7 * inK * (1 - outK)})`; g.fillRect(0, 0, W, H);
    const h = 480 * inK * (1 - outK); if (h < 2) return;
    g.save(); g.translate(W / 2, H / 2); g.rotate(-.1); g.save(); g.beginPath(); g.rect(-900, -h / 2, 1800, h); g.clip();
    const q = g.createLinearGradient(-700, 0, 700, 0); C.bg.forEach((c, i) => q.addColorStop(i / 2, c)); g.fillStyle = q; g.fillRect(-900, -400, 1800, 800);
    for (let i = 0; i < 46; i++) { const y = -300 + R(i) * 600, sp = 1500 + R(i + 3) * 2200, L = 200 + R(i + 7) * 500, x = 1100 - ((u * sp + R(i + 1) * 2600) % 2600); g.fillStyle = i % 4 ? `rgba(255,255,255,${.1 + R(i + 2) * .25})` : "rgba(255,226,90,.5)"; g.fillRect(x, y, L, 2 + R(i + 5) * 7); }
    g.rotate(.1);
    const B = C.big, s = B.s + u * .035, x = mix(-1000, -276, out(cl(u / .26))) + u * 26 + outK * 900;
    const big = (gg) => { gg.save(); gg.translate(x, 6); gg.scale(s, s); gg.drawImage(I.big, -B.cx, -B.cy); gg.restore(); };
    shade(g, "#02083a", .35, (c) => { follow(c, g.getTransform()); c.translate(-26, 14); big(c); }); big(g);
    const gl = p(u, .35, .75); if (gl > 0 && gl < 1) add(g, () => { const sx = x + (B.gx - B.cx) * s, sy = 6 + (B.gy - B.cy) * s, r = 150 * Math.sin(gl * 3.14); glow(g, sx, sy, r, "255,255,255", 1); g.fillStyle = "#fff"; g.globalAlpha = Math.sin(gl * 3.14); for (const [a, b] of [[r * 1.5, 5], [5, r * 1.5]]) { g.beginPath(); g.moveTo(sx - a, sy); g.lineTo(sx, sy - b); g.lineTo(sx + a, sy); g.lineTo(sx, sy + b); g.fill(); } });
    g.restore();
    for (const sgn of [-1, 1]) { g.fillStyle = "#fff"; g.fillRect(-900, sgn * h / 2 - 5, 1800, 10); g.fillStyle = "#ffd23c"; g.fillRect(-900, sgn * (h / 2 + 12) - 4, 1800, 8); }
    g.restore();
    const w1 = back(cl((u - .24) / .22)), a1 = cl((u - .24) / .1) * (1 - outK), sh = u > .46 && u < .62 ? (R(Math.floor(t * 50)) - .5) * 12 : 0;
    if (a1 > 0) {
      const two = C.title.length > 1, ol = [[C.ink[1], 36], ["#ffffff", 21], [C.ink[2], 9]];
      word(g, C.name, 700 + (1 - w1) * 200, two ? 272 : 322, 46, { w: 600, align: "left", rot: -.1, skew: -.15, a: a1, lines: [[C.ink[0], 13]] });
      C.title.forEach((w, i) => { const wi = back(cl((u - .24 - i * .14) / .22)), ai = cl((u - .24 - i * .14) / .1) * (1 - outK); if (ai > 0) word(g, w, 640 + i * 26 + (1 - wi) * 300 + sh, two ? 400 + i * 132 : 468, 142, { max: 590 - i * 26, align: "left", rot: -.1, skew: -.18, a: ai, k: mix(1.5, 1, wi), dy: 9, lines: ol, fill: ["#fff", "#fff6b0", "#ffc21f"] }); });
    }
  }
  /* 3 พุ่งฟันสามครั้ง */
  const CUTS = [[T.s1, -.5, -1], [T.s2, .55, 1], [T.s3, -.05, -1]];
  function combo(g, t) {
    let sh = 0, last = 0; CUTS.forEach(([a]) => { if (t >= a) { last = a; sh = 16 * (1 - p(t, a, a + .16)); } });
    const z = mix(1.05, 1.3, out(p(t, T.back, T.s1 + .1)));
    g.save(); cam(g, mix(560, 830, out(p(t, T.back + .05, T.s1))), mix(400, 440, p(t, T.back, T.s1)), z, last ? (last === T.s2 ? .02 : -.02) : 0, sh, t);
    scenery(g, t, .62); shadow(g, DX, 170);
    const hurt = last && t - last < .2, n = CUTS.filter(([a]) => t >= a).length;
    spr(g, last ? "d_hurt" : "d_bite", last ? 0 : BITE, DX + (hurt ? (n === 2 ? -1 : 1) * 24 * (1 - p(t, last, last + .2)) : 0), G, DS, { rot: last ? (n === 2 ? -.05 : .05) : 0 });
    if (last && t - last < .07) shade(g, "#dff4ff", .4, (x) => { follow(x, g.getTransform()); spr(x, "d_hurt", 0, DX, G, DS); });
    // เส้นทางของอัศวิน: ซ้าย→ขวา→ซ้าย→ขวา ทิ้งเงาไว้ข้างหลัง
    const way = [[T.back, HX], [T.s1 - .1, HX + 60], [T.s1 + .04, 1210], [T.s2 - .06, 1210], [T.s2 + .06, 600], [T.s3 - .06, 600], [T.s3 + .06, 1190], [T.sky, 1190]];
    const at = (tt) => { for (let i = 1; i < way.length; i++) if (tt <= way[i][0]) return mix(way[i - 1][1], way[i][1], p(tt, way[i - 1][0], way[i][0])); return 1190; };
    const pose = (gg, tt, a) => { const v = at(tt + .01) - at(tt - .01), left = tt > T.s2 - .1 && tt < T.s3 - .08, fast = Math.abs(v) > 20; spr(gg, tt < T.s1 - .1 ? "walk" : "strike", tt < T.s1 - .1 ? Math.floor(tt * 14) % 8 : fast ? 3 : 4, at(tt), G - (fast ? 30 : 0), HS, { flip: left, a, rot: fast ? (left ? -.12 : .12) : 0 }); };
    for (let i = 6; i > 0; i--) { const tt = t - i * .014; if (Math.abs(at(t) - at(tt)) > 12) shade(g, i % 2 ? "#4db4ff" : "#c6ecff", .32 - i * .035, (x) => { follow(x, g.getTransform()); pose(x, tt, 1); }); }
    shadow(g, at(t), 90, .25); pose(g, t, 1);
    CUTS.forEach(([a, r, d], i) => { cut(g, DX - 10, G - 220 + i * 18, 460, 62, r, p(t, a, a + .34)); for (let j = 0; j < 16; j++) { const q = p(t, a, a + .3 + R(j) * .2); if (q <= 0 || q >= 1) continue; const an = R(j + i * 20) * 6.28, v = 120 + R(j + 3) * 260; add(g, () => { g.fillStyle = j % 2 ? "#fff" : "#ffe27a"; g.globalAlpha = 1 - q; g.beginPath(); g.arc(DX + Math.cos(an) * v * out(q), G - 220 + Math.sin(an) * v * out(q) + 120 * q * q, 7 * (1 - q) + 1, 0, 7); g.fill(); }); } });
    g.restore();
    if (t < T.s1 + .1) rush(g, 760, 380, t, .35 * p(t, T.back, T.back + .15), "200,230,255", 50, 380);
  }
  /* 4 กระโดดขึ้นฟ้า รับสายฟ้า */
  function leap(g, t) {
    const u = p(t, T.sky, T.drop), y = mix(G, 330, out(cl(u * 2.2))), x = mix(1190, 640, out(cl(u * 1.8)));
    g.save(); cam(g, 640, mix(400, 285, out(u)), mix(1.2, 1.38, out(u)), -.03 * u, 4 + 10 * p(t, T.sky + .3, T.sky + .4) * (1 - u), t);
    g.save(); g.translate(640, 0); g.scale(1 + .5 * out(u), 1 + .5 * out(u)); g.translate(-640, 0); scenery(g, t, .72); g.restore();
    const tip = [x + (14 - 235) * .95, y + 175 + (8 - 447) * .95];
    add(g, () => { glow(g, tip[0], tip[1], 420 * p(u, .3, .5), "70,160,255", .7); glow(g, tip[0], tip[1], 130 * p(u, .3, .45), "255,255,255", 1); });
    if (u > .3) { const s = Math.floor(t * 16); bolt(g, tip[0] + 60, -260, tip[0], tip[1], s, 9, 1); bolt(g, tip[0] - 180, -260, tip[0], tip[1], s + 30, 4, .7); for (let j = 0; j < 4; j++) bolt(g, tip[0], tip[1], tip[0] + (R(s + j) - .5) * 520, tip[1] + (R(s + j + 8) - .3) * 360, s + j * 13, 2.4, .8, .7); }
    if (u < .35) for (let i = 5; i > 0; i--) { const k = out(cl((u - i * .03) * 2.2)), k2 = out(cl((u - i * .03) * 1.8)); shade(g, "#5cbcff", .25 - i * .035, (c) => { follow(c, g.getTransform()); spr(c, "strike", 1, mix(1190, 640, k2), mix(G, 330, k) + 175 * k, .95, { flip: false }); }); }
    spr(g, "strike", u < .28 ? 1 : 2, x, y + 175, .95); g.restore();
    rush(g, 640, 330, t, .28 * p(u, .3, .5), "170,215,255", 56, 330);
  }
  /* 5 ฟันใหญ่ */
  function drop(g, t) {
    const k = inn(p(t, T.drop, T.hit));
    g.save(); cam(g, mix(640, 800, k), mix(285, 395, k), mix(1.38, 1.12, k), 0, 6, t); scenery(g, t, .7); shadow(g, DX, 170); spr(g, "d_hurt", 0, DX, G, DS);
    const x = mix(620, H2, k), y = mix(330, G, k);
    for (let i = 6; i >= 0; i--) { const q = cl(k - i * .07), f = (c) => spr(c, "strike", 3, mix(620, H2, q), mix(300, G, q), .95, { rot: .2 * (1 - q) }); i ? shade(g, "#7fd0ff", .3 - i * .035, (c) => { follow(c, g.getTransform()); f(c); }) : f(g); }
    bolt(g, x + 140, -200, x + 150, y - 160, Math.floor(t * 30), 10, k); g.restore(); rush(g, 700, 420, t, .4, "210,235,255", 60, 260);
  }
  /* 6 หยุดภาพ เงาดำ รอยฟันพาดจอ */
  function freeze(g, t) {
    const u = p(t, T.hit, T.boom), q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, C.fz[0]); q.addColorStop(1, C.fz[1]); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(-.42); g.fillStyle = "rgba(255,255,255,.16)"; for (let i = -7; i < 8; i++) g.fillRect(-900, i * 92 - 14 + R(i + 9) * 30, 1800, 10 + R(i + 20) * 30); g.restore(); if (C.fzBack) C.fzBack(g, u);
    const z = 1.12 + u * .05, sil = (dx, dy, open) => { shade(g, "#060a24", 1, (c) => { c.save(); c.beginPath(); // ครึ่งบนและครึ่งล่างเลื่อนออกจากกันตามรอยฟัน
      const a = open < 0 ? [[-50, -900], [1700, -900], [1700, -40], [-50, 734]] : [[-50, 734], [1700, -40], [1700, 1600], [-50, 1600]]; a.forEach((v, i) => i ? c.lineTo(...v) : c.moveTo(...v)); c.clip();
      c.translate(dx, dy); cam(c, 800, 420, z); spr(c, "d_hurt", 0, D2, G - (C.lift || 0), DS); c.restore(); }, 1); };
    const o = out(p(t, T.hit + .1, T.boom)) * 16; sil(o, -o * .5, -1); sil(-o, o * .5, 1);
    shade(g, "#060a24", 1, (c) => { cam(c, 800, 420, z); spr(c, "strike", F(C.hitF || 4), H2, G, .95, { flip: C.flip }); }, 1);
    const w = 30 * Math.sin(Math.min(1, .25 + u * 1.2) * 1.57) * (1 - inn(u) * .3), L = out(cl(u * 5));
    if (C.mark) C.mark(g, u); else slashLine(g, W / 2, 345, -.416, L, w);
    const fl = 1 - p(t, T.hit, T.hit + .1); if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * .8})`; g.fillRect(0, 0, W, H); }
  }
  /* 7 บอสสลายเป็นแสง */
  function boom(g, t) {
    const u = t - T.boom, k = p(t, T.boom, T.pose);
    g.save(); cam(g, 800, 372, mix(1.18, 1.04, out(k)), 0, 26 * (1 - p(u, 0, .32)), t); scenery(g, t, C.scene ? 0 : mix(.7, .15, k), C.scene || ""); shadow(g, D2, 170, .35 * (1 - k)); const lf = (C.lift || 0) * (1 - p(u, .05, .6));
    add(g, () => { glow(g, D2, G - 200, 680 * out(cl(u / .4)), "255,190,80", .9 * (1 - k)); glow(g, D2, G - 200, 360 * out(cl(u / .25)), "255,255,240", 1 - k); });
    for (const [d, w] of [[0, 26], [.1, 14]]) { const q = p(u, d, d + .6); if (q > 0 && q < 1) { g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = "#cdefff"; g.globalAlpha = 1 - q; g.lineWidth = w * (1 - q) + 1; g.beginPath(); g.ellipse(D2, G - 190, 720 * out(q), 520 * out(q), 0, 0, 7); g.stroke(); g.restore(); } }
    const fade = 1 - p(u, .08, .5); if (fade > 0) { spr(g, "d_hurt", DIZZY, D2, G - lf - u * 30, DS, { a: fade }); shade(g, "#fff6d8", .8 * p(u, 0, .3) * fade, (c) => { follow(c, g.getTransform()); spr(c, "d_hurt", DIZZY, D2, G - lf - u * 30, DS); }); }
    sparks(g, t); shadow(g, H2, 100); spr(g, "strike", F(u < .6 ? C.hitF || 4 : 5), H2, G, .95, { flip: C.flip && u < .6 }); g.restore();
    const fl = 1 - p(u, 0, .22); if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * .85})`; g.fillRect(0, 0, W, H); }
  }
  function sparks(g, t) {
    const u = t - T.boom;
    add(g, () => bits.forEach((b, i) => { const d = R(i) * .25, q = p(u, d, d + .9 + R(i + 5) * .9); if (q <= 0 || q >= 1) return; const an = Math.atan2(b[1] + 200, b[0]) + (R(i + 2) - .5), v = 90 + R(i + 1) * 380, e = out(q);
      g.globalAlpha = (1 - q) * .95; g.fillStyle = `rgb(${Math.min(255, b[2] + 90 * q)},${Math.min(255, b[3] + 130 * q)},${Math.min(255, b[4] + 90 * q)})`; const s = (7 - 5 * q) * (i % 9 ? 1 : 1.8), x = D2 + b[0] + Math.cos(an) * v * e, y = G - (C.lift || 0) + b[1] + Math.sin(an) * v * e - 190 * q * q; g.save(); g.translate(x, y); g.rotate(q * 5 + i); g.fillRect(-s / 2, -s / 2, s, s); g.restore(); }));
  }
  /* 8 ท่าโพสและคำว่าชนะ */
  function pose(g, t) {
    const u = t - T.pose, k = out(cl(u / .5));
    g.save(); cam(g, mix(800, 640, k), 372, mix(1.04, 1.12, k)); scenery(g, t, C.scene ? 0 : .12 * (1 - k), C.scene || ""); g.globalAlpha = cl(u / .7); scenery(g, t, 0, "d_"); g.restore();
    g.save(); g.translate(640, 330); g.globalAlpha = .38 * k; g.rotate(t * .16); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); const q = g.createLinearGradient(0, 0, 900, 0); q.addColorStop(0, "rgba(255,244,190,.95)"); q.addColorStop(1, "rgba(255,226,120,0)"); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.lineTo(1000, -90); g.lineTo(1000, 90); g.fill(); } g.restore();
    add(g, () => glow(g, 640, 380, 460 * k, "255,220,120", .55));
    g.save(); cam(g, 800, 372, 1.04); sparks(g, t); g.restore();
    const hop = u < .62 ? Math.sin(cl((u - .05) / .5) * Math.PI) * 120 : 0, x = mix(390, 640, out(cl(u / .5))), sq = u > .55 && u < .72 ? 1 - .1 * Math.sin((u - .55) / .17 * 3.14) : 1, s = mix(.99, .94, k) * (1 - (1 - (C.end || 1)) * k);
    g.save(); g.fillStyle = `rgba(0,10,40,${.35 - hop * .0015})`; g.beginPath(); g.ellipse(x, 690, 130, 17, 0, 0, 7); g.fill(); g.restore();
    const f = u < .55 ? null : SHEET.idle.n > 6 ? Math.floor((u - .55) * SHEET.idle.fps) % SHEET.idle.n : [0, 1, 2, 3, 4, 4, 5, 0, 1, 2, 3][Math.min(10, Math.floor((u - .55) * 5))];
    spr(g, u < .08 ? "strike" : u < .55 ? "strike" : "idle", u < .08 ? F(5) : u < .55 ? F(2) : f, x, 690 - hop, s, { sy: sq, sx: 2 - sq });
    for (let i = 0; i < 80; i++) { const st = T.word - T.pose + R(i) * .5, q = (u - st) / (1.5 + R(i + 2)); if (q <= 0 || q >= 1) continue; const side = i % 2 ? 1 : -1, e = out(cl(q * 1.6)), cx = 640 + side * (560 - R(i + 4) * 540 * e), cy = 640 - (300 + R(i + 6) * 420) * e + 620 * q * q; g.save(); g.translate(cx, cy); g.rotate(q * 9 + i); g.scale(1, Math.cos(q * 14 + i)); const cc = C.conf[i % C.conf.length]; if (C.petal) petal(g, 0, 0, 11, 0, cc); else { g.fillStyle = cc; g.fillRect(-7, -4, 14, 9); } g.restore(); }
    const w = (t - T.word) / .26; if (w > 0) { const b = back(cl(w)), sh = w > 1 && w < 1.7 ? (R(Math.floor(t * 50)) - .5) * 10 : 0; word(g, "ชนะ!", 640 + sh, 172, 170, { rot: -.05, skew: -.1, a: cl(w * 3), k: mix(2.4, 1, b), dy: 12, lines: [["#5a1c00", 46], ["#ffffff", 28], ["#e06a00", 12]], fill: ["#fffbe0", "#ffe14d", "#ff9d00"] });
      const c = p(t, T.word + .28, T.word + .5); if (c > 0) word(g, "ปราบบอสสำเร็จ", 640, 240, 42, { w: 600, a: c, k: mix(.8, 1, back(c)), lines: [["#0a1c6b", 16]], fill: ["#fff", "#dff4ff"] }); }
  }
  function draw(g, t) {
    BASE = g.getTransform();
    g.save(); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    (t < T.cut ? charge : t < T.back ? cutin : t < T.hit ? C.act : t < T.boom ? freeze : t < T.pose ? boom : pose)(g, t);
    g.restore();
  }
  /** วาดทุกฉากลงจอเล็กก่อนทีละฉาก เครื่องจะได้ไม่สะดุดตอนเล่นจริง */
  async function warm() {
    const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 320; c.height = 180;
    for (const t of [.1, .3, 1, 2, 2.9, 3.2, 4.3, 4.9, 5.2, 5.5, 6.5, 7.6]) { g.setTransform(.25, 0, 0, .25, 0, 0); draw(g, t); await new Promise((ok) => setTimeout(ok, 30)); }
    still = null;
  }
  /* ================= ท่าของแต่ละตัว =================
     big = ภาพใหญ่ตอนเปิดตัว (จุดกลางหน้า cx,cy / ขนาด s / จุดประกาย gx,gy) · tip = ปลายดาบในเฟรมง้าง (px ของแถบภาพ)
     f = เฟรมของท่าฟัน [ตั้งท่า, ง้าง, ชูดาบ, ฟัน, ตาม, เก็บ] */
  const HEROES = {
    knight: { name: "อัศวินฟ้า", title: ["ดาบฟ้าผ่า"], tip: [14, 8], f: [0, 1, 2, 3, 4, 5], big: { cx: 532, cy: 476, s: .98, gx: 860, gy: 365 },
      bg: ["#0a2bd6", "#1583ff", "#7fe0ff"], ink: ["#071560", "#04103f", "#0b3fe0"], aura: ["40,120,255", "120,210,255"], dust: ["#7fd0ff", "#ffe98a"], tint: "4,8,38",
      fz: ["#0a35e8", "#22b7ff"], glow: "#bdf0ff", conf: ["#ffd23c", "#ff5d73", "#3fb6ff", "#5fdc8c", "#ffffff"], act: (g, t) => (t < T.sky ? combo : t < T.drop ? leap : drop)(g, t) },
    ninja: { name: "นินจาเงา", title: ["เงาพันร่าง"], tip: [21, 85], f: [0, 1, 2, 3, 4, 5], big: { cx: 640, cy: 480, s: .95, gx: 1048, gy: 292 }, flip: true,
      bg: ["#12062e", "#5a1fc4", "#d8264f"], ink: ["#1b0838", "#12042b", "#7a1fd6"], aura: ["110,50,230", "190,120,255"], dust: ["#b98bff", "#ff6b86"], tint: "14,4,36",
      fz: ["#3a0716", "#c3142f"], glow: "#ffc2cf", conf: ["#b98bff", "#ff5d73", "#ffffff", "#ffd23c"], back: (g, t, a) => moon(g, 660, 190, 150, a), act: ninjaAct, mark: ninjaMark, fzBack: (g) => moon(g, 800, 300, 250, 1, "#ff5a4a", "#ffb08a") },
    lady: { name: "นักดาบดอกไม้", title: ["พายุ", "กลีบดอกไม้"], tip: [88, 7], f: [0, 1, 2, 3, 4, 5], big: { cx: 690, cy: 500, s: .95, gx: 1000, gy: 412 }, lift: 110,
      bg: ["#7a1fc2", "#f0469c", "#ffc1dc"], ink: ["#5a0f5c", "#4a0a4c", "#e0318a"], aura: ["255,90,170", "255,190,225"], dust: ["#ffb3d6", "#fff0a8"], tint: "36,6,40",
      fz: ["#c2187a", "#ff8fc4"], glow: "#ffe3f1", conf: ["#ff8fc4", "#ffc9e2", "#ffffff", "#ff5fa8"], petal: true, back: (g, t, a) => vortex(g, HX, G, t, .55 * a, 34, 0), act: ladyAct, fzBack: (g, u) => flower(g, 800, 330, 330 + u * 40, u * .3, .55) },
    thai: { name: "นักรบไทยน้อย", title: ["ดาบ", "พญาครุฑ"], tip: [191, 59], f: [0, 3, 7, 11, 14, 21], end: .92, big: { cx: 440, cy: 520, s: 1.06, gx: 700, gy: 480 },
      bg: ["#7d0c12", "#d9241f", "#ffb52e"], ink: ["#5c0a08", "#4a0705", "#c21812"], aura: ["255,150,30", "255,220,120"], dust: ["#ffd76a", "#ff8a3c"], tint: "38,8,4",
      fz: ["#8a0c10", "#f0481c"], glow: "#ffe9a8", conf: ["#ffd23c", "#e8322e", "#ffffff", "#3fae5a"], back: (g, t, a) => { g.save(); g.translate(HX, G + 6); g.scale(1, .3); seal(g, 0, 0, 300 * out(a), t * .8, .95 * a); g.restore(); }, act: thaiAct, fzBack: (g, u) => { rays(g, 590, 330, u * .2, "rgba(255,214,110,.35)"); wings(g, 566, 400, 1, 1.5, 1); } },
    astro: { name: "นักบินอวกาศน้อย", title: ["ดาวตก", "พิฆาต"], tip: [135, 7], f: [0, 1, 2, 3, 4, 5], big: { cx: 390, cy: 400, s: 1.08, gx: 545, gy: 110 }, hitF: 2, end: .84, scene: "space",
      bg: ["#0b1250", "#2b5be0", "#ff9a3c"], ink: ["#0a1450", "#070d38", "#1f59d8"], aura: ["60,170,255", "170,240,255"], dust: ["#9fe8ff", "#ffd98a"], tint: "4,4,30",
      fz: ["#2622a0", "#8a63ff"], glow: "#ffd9a0", conf: ["#ffd23c", "#ff9a3c", "#7fe0ff", "#ffffff"], act: astroAct, mark: astroMark, fzBack: (g) => { g.save(); g.fillStyle = "#fff"; for (let i = 0; i < 70; i++) { g.globalAlpha = .3 + R(i) * .7; const s = 2 + R(i + 9) * 4; g.fillRect(R(i + 1) * W, R(i + 2) * H, s, s); } g.restore(); } },
  };
  let C = HEROES.knight;

  /* ---------- ของประกอบฉาก ---------- */
  function moon(g, x, y, r, a = 1, c1 = "#efe6ff", c2 = "#ffffff") {
    g.save(); g.globalAlpha *= a; add(g, () => glow(g, x, y, r * 2.1, c1 === "#efe6ff" ? "150,110,255" : "255,90,60", .6));
    const q = g.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); q.addColorStop(0, c2); q.addColorStop(1, c1); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = "rgba(90,40,120,.13)"; for (const [a1, b, s] of [[-.35, -.2, .2], [.3, .25, .26], [.1, -.45, .13], [-.2, .42, .15]]) { g.beginPath(); g.arc(x + a1 * r, y + b * r, s * r, 0, 7); g.fill(); } g.restore();
  }
  /** ควันพุ่งออกแล้วจาง k 0→1 */
  function puff(g, x, y, r, k, col = "205,190,240", seed = 0) {
    if (k <= 0 || k >= 1) return; g.save();
    for (let i = 0; i < 9; i++) { const an = i / 9 * 6.28 + R(i + seed), d = r * (.25 + .75 * out(k)) * (.5 + R(i + seed + 4) * .5), s = r * (.34 + .3 * R(i + seed + 8)) * (1 - k * .45); glow(g, x + Math.cos(an) * d, y + Math.sin(an) * d * .8 - k * 26, s * 1.9, col, (1 - k) * .95); }
    g.restore();
  }
  function petal(g, x, y, s, rot, col, flat = 1) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, flat); g.fillStyle = col; g.beginPath(); g.moveTo(0, -s); g.bezierCurveTo(s * .9, -s * .5, s * .6, s * .8, 0, s); g.bezierCurveTo(-s * .6, s * .8, -s * .9, -s * .5, 0, -s); g.fill(); g.restore(); }
  const PINK = ["#ff8fc4", "#ffc9e2", "#ff5fa8", "#ffe6f2"];
  /** พายุกลีบดอกไม้ half: 0 ทั้งหมด, 1 ครึ่งหลัง (อยู่หลังบอส), 2 ครึ่งหน้า */
  function vortex(g, x, y, t, a, n, half, top = 470, wide = 1) {
    if (a <= 0) return; g.save();
    for (let i = 0; i < n; i++) {
      const h = (R(i) + t * (.35 + R(i + 3) * .3)) % 1, an = t * (6.5 - h * 2) + R(i + 5) * 6.28, rad = (90 + h * 210 + R(i + 7) * 40) * wide, z = Math.sin(an); if (half === 1 && z > 0 || half === 2 && z <= 0) continue;
      g.globalAlpha = a * Math.sin(Math.min(1, h * 1.05) * 3.14) ** .5 * (z > 0 ? 1 : .65); petal(g, x + Math.cos(an) * rad, y - h * top + z * rad * .2, (11 + R(i + 2) * 12) * (1 + z * .25), an * 1.6 + i, PINK[i % 4], .55 + .45 * Math.abs(Math.cos(an + i)));
    }
    if (half) { g.globalCompositeOperation = "lighter"; for (let i = 0; i < 6; i++) { const h = (i / 6 + t * .5) % 1, rad = (90 + h * 230) * wide, st = -t * 7 + i * 1.9, y1 = y - h * top; g.globalAlpha = a * .5 * Math.sin(h * 3.14); g.strokeStyle = i % 2 ? "#ff9fd0" : "#ffe0ef"; g.lineWidth = 3 + 7 * h; g.beginPath(); g.ellipse(x, y1, rad, rad * .2, 0, half === 1 ? 3.14 + (Math.cos(st) + 1) * .5 : (Math.cos(st) + 1) * .5, half === 1 ? 5.4 + Math.sin(st) * .6 : 2.3 + Math.sin(st) * .6); g.stroke(); } }
    g.restore();
  }
  function flower(g, x, y, r, rot, a) { g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha *= a; for (let L = 0; L < 2; L++) for (let i = 0; i < 6; i++) { g.save(); g.rotate(i / 6 * 6.283 + L * .52); petal(g, 0, -r * (L ? .42 : .56), r * (L ? .38 : .5), 0, L ? "#fff3f9" : "#ffd0e6"); g.restore(); } g.fillStyle = "#ffe27a"; g.beginPath(); g.arc(0, 0, r * .17, 0, 7); g.fill(); g.restore(); }
  function rays(g, x, y, rot, col, n = 14) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = col; for (let i = 0; i < n; i++) { g.rotate(6.283 / n); g.beginPath(); g.moveTo(0, 0); g.lineTo(1500, -130); g.lineTo(1500, 130); g.fill(); } g.restore(); }
  /** ลายดอกบัวทอง วาดครั้งเดียวเก็บไว้ */
  let SEAL = null, WING = null;
  function seal(g, x, y, r, rot, a) {
    if (r <= 0 || a <= 0) return;
    if (!SEAL) {
      SEAL = document.createElement("canvas"); SEAL.width = SEAL.height = 640; const c = SEAL.getContext("2d"); c.translate(320, 320); c.lineJoin = "round";
      const ring = (n, r0, r1, w, fill, lw) => { for (let i = 0; i < n; i++) { c.save(); c.rotate(i / n * 6.2832); c.beginPath(); c.moveTo(-w, -r0); c.bezierCurveTo(-w * 1.5, -(r0 + r1) / 2, -w * .3, -r1 * .92, 0, -r1); c.bezierCurveTo(w * .3, -r1 * .92, w * 1.5, -(r0 + r1) / 2, w, -r0); c.fillStyle = fill; c.fill(); c.strokeStyle = "#ffe9a0"; c.lineWidth = lw; c.stroke(); c.beginPath(); c.moveTo(0, -r0 - 6); c.quadraticCurveTo(w * .45, -(r0 + r1) / 2, 0, -r1 * .9); c.quadraticCurveTo(-w * .45, -(r0 + r1) / 2, 0, -r0 - 6); c.lineWidth = lw * .6; c.stroke(); c.restore(); } };
      ring(24, 232, 306, 26, "rgba(255,150,20,.35)", 4); ring(16, 150, 236, 28, "rgba(255,120,10,.4)", 4); ring(8, 60, 156, 30, "rgba(255,190,50,.5)", 4);
      c.strokeStyle = "#ffd65c"; for (const [q, w] of [[312, 5], [232, 6], [150, 5], [58, 5]]) { c.lineWidth = w; c.beginPath(); c.arc(0, 0, q, 0, 7); c.stroke(); } c.fillStyle = "#fff0b0"; for (let i = 0; i < 48; i++) { c.beginPath(); c.arc(Math.cos(i / 48 * 6.2832) * 222, Math.sin(i / 48 * 6.2832) * 222, 4, 0, 7); c.fill(); } c.beginPath(); c.arc(0, 0, 26, 0, 7); c.fill();
    }
    g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha *= Math.min(1, a); g.drawImage(SEAL, -r, -r, r * 2, r * 2); g.restore();
  }
  /** ปีกแสงสีทอง open 0→1 */
  function wings(g, x, y, open, s, a) {
    if (open <= 0 || a <= 0) return;
    if (!WING) {
      WING = document.createElement("canvas"); WING.width = 640; WING.height = 620; const c = WING.getContext("2d"); c.translate(30, 400);
      const feather = (an, L, w, x0, y0, c1, c2) => { c.save(); c.translate(x0, y0); c.rotate(an); const q = c.createLinearGradient(0, 0, L, 0); q.addColorStop(0, c1); q.addColorStop(1, c2); c.fillStyle = q; c.beginPath(); c.moveTo(0, -w * .35); c.bezierCurveTo(L * .4, -w, L * .85, -w * .8, L, w * .25); c.bezierCurveTo(L * .75, w * .7, L * .35, w * .75, 0, w * .4); c.fill(); c.strokeStyle = "#fff3bf"; c.lineWidth = 3; c.stroke(); c.beginPath(); c.moveTo(6, 0); c.quadraticCurveTo(L * .5, -w * .1, L * .92, w * .15); c.lineWidth = 2; c.globalAlpha = .7; c.stroke(); c.restore(); };
      for (let i = 0; i < 10; i++) { const k = i / 9; feather(mix(.3, -1.02, k), mix(250, 520, Math.sin(k * 2)), 40, mix(40, 100, k), mix(20, -40, k), "#ff9a1f", "#ffe98c"); }
      for (let i = 0; i < 8; i++) { const k = i / 7; feather(mix(.22, -1.08, k), mix(150, 330, Math.sin(k * 2)), 34, mix(24, 84, k), mix(12, -36, k), "#f2641a", "#ffd257"); }
      for (let i = 0; i < 6; i++) { const k = i / 5; feather(mix(.1, -1.12, k), mix(80, 175, Math.sin(k * 2)), 28, mix(8, 60, k), mix(4, -28, k), "#d9341a", "#ffb93c"); }
    }
    g.save(); g.translate(x, y); g.globalAlpha *= a; for (const d of [-1, 1]) { g.save(); g.scale(d * s * mix(.25, 1, open), s); g.rotate(mix(.9, 0, open)); g.drawImage(WING, -30, -400); g.restore(); } g.restore();
  }
  /** ดาวตก: หัวไฟกับหาง */
  function meteor(g, x, y, r, an, a = 1) {
    add(g, () => { g.globalAlpha *= a; g.save(); g.translate(x, y); g.rotate(an); const L = r * 9; for (const [w, c] of [[1.25, "255,90,20"], [.8, "255,180,60"], [.4, "255,250,220"]]) { const q = g.createLinearGradient(0, 0, L, 0); q.addColorStop(0, `rgba(${c},.85)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.moveTo(0, -r * w); g.lineTo(L, 0); g.lineTo(0, r * w); g.fill(); } g.restore(); glow(g, x, y, r * 2.6, "255,150,50", 1); });
    g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(an * 3 + x * .004); g.fillStyle = "#6b3420"; g.beginPath(); for (let i = 0; i < 18; i++) { const q = i / 18 * 6.283, d = r * (.92 + R(i) * .13); g.lineTo(Math.cos(q) * d, Math.sin(q) * d); } g.fill(); g.strokeStyle = "#ffc46b"; g.lineWidth = r * .13; g.stroke(); g.fillStyle = "#ff9a3c"; for (const [a1, b, s] of [[-.3, -.2, .2], [.3, .2, .26], [.05, -.5, .12]]) { g.beginPath(); g.arc(a1 * r, b * r, s * r, 0, 7); g.fill(); } g.restore();
  }
  function bakeSpace() {
    const c = document.createElement("canvas"); c.width = 1880; c.height = 930; const g = c.getContext("2d", { alpha: false }); g.translate(300, 60);
    let q = g.createLinearGradient(0, -60, 0, 640); q.addColorStop(0, "#050418"); q.addColorStop(.55, "#1a1150"); q.addColorStop(1, "#4a1f78"); g.fillStyle = q; g.fillRect(-300, -60, 1880, 930);
    add(g, () => { glow(g, 260, 200, 420, "70,60,220", .5); glow(g, 760, 360, 460, "190,50,170", .4); glow(g, 1250, 120, 380, "40,120,220", .45); });
    for (let i = 0; i < 420; i++) { g.globalAlpha = .3 + R(i) * .7; g.fillStyle = i % 7 ? "#fff" : i % 2 ? "#9fe8ff" : "#ffd98a"; const s = i % 23 ? 1.2 + R(i + 5) * 2 : 4.5; g.beginPath(); g.arc(-300 + R(i + 1) * 1880, -60 + R(i + 2) * 700, s, 0, 7); g.fill(); } g.globalAlpha = 1;
    // ดาวมีวงแหวน
    const px = 640, py = 150, r = 92, band = (from) => { g.save(); g.translate(px, py); g.rotate(-.35); g.scale(1, .26); for (const [w, col, d] of [[20, "#ffd9a0", 1.62], [10, "#c98fe8", 1.92]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r * d, from, from + 3.1416); g.stroke(); } g.restore(); };
    band(3.1416); q = g.createRadialGradient(px - 34, py - 36, 8, px, py, r); q.addColorStop(0, "#ffcf9a"); q.addColorStop(.6, "#f0793c"); q.addColorStop(1, "#8a2a52"); g.fillStyle = q; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill(); band(0);
    // พื้นดวงจันทร์
    g.fillStyle = "#4b4878"; g.beginPath(); g.moveTo(-300, 600); for (let x = -300; x <= 1600; x += 60) g.lineTo(x, 545 + R(x) * 34); g.lineTo(1600, 900); g.lineTo(-300, 900); g.fill();
    q = g.createLinearGradient(0, 580, 0, 800); q.addColorStop(0, "#a9a6cf"); q.addColorStop(1, "#5a5788"); g.fillStyle = q; g.beginPath(); g.moveTo(-300, 900); for (let x = -300; x <= 1600; x += 40) g.lineTo(x, 588 + Math.sin(x * .011) * 7); g.lineTo(1600, 900); g.fill();
    for (let i = 0; i < 26; i++) { const x = -280 + i * 73 + R(i) * 40, y = 612 + R(i + 4) * 170, w = 16 + R(i + 6) * 44; g.fillStyle = "#6d6a9c"; g.beginPath(); g.ellipse(x, y, w, w * .26, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(230,228,255,.6)"; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y + 2, w, w * .26, 0, .2, 2.9); g.stroke(); }
    SCENE.space = c;
  }
  const F = (i) => C.f[i];
  const near = (t, list, d) => { let l = 0; list.forEach((a) => { if (t >= a) l = a; }); return l && t - l < d ? 1 - (t - l) / d : 0; };
  /** บอสในฉากโจมตี: สะดุ้งทุกครั้งที่โดน */
  function foe(g, t, hits, o = {}) {
    const h = near(t, hits, .16), n = hits.filter((a) => t >= a).length, x = o.x || DX, y = G - (o.y || 0); if (!o.y || o.y < 20) shadow(g, x, 170);
    const flash = near(t, o.flash || hits, .16);
    const w = (c) => spr(c, n ? "d_hurt" : "d_bite", n ? 0 : BITE, x + (n % 2 ? 1 : -1) * 22 * h, y, DS, { rot: (o.rot || 0) + (n % 2 ? .05 : -.05) * h }); w(g);
    if (flash > .6) shade(g, "#ffffff", .3, (c) => { follow(c, g.getTransform()); w(c); });
  }
  function trail(g, n, dt, t, cols, fn) { for (let i = n; i > 0; i--) shade(g, cols[i % cols.length], .34 - i * .035, (c) => { follow(c, g.getTransform()); fn(c, t - i * dt); }); fn(g, t); }

  /* ---------- นินจาเงา: แยก 6 ร่าง แล้วโผล่หลังบอส ---------- */
  const NP = [[-430, 0], [-350, -215], [-150, -345], [150, -345], [350, -215], [430, 0]], NT = [3.14, 3.42, 3.7, 3.28, 3.56, 3.84];
  function ninjaAct(g, t) {
    const last = t > 4.08, k = p(t, 2.78, 3.05), z = last ? mix(1.0, 1.24, out(p(t, 4.08, 4.7))) : mix(1.1, .96, out(k)), cx = last ? mix(900, 1000, p(t, 4.08, 4.5)) - 200 * inn(p(t, T.drop, T.hit)) : mix(640, 900, out(k));
    g.save(); cam(g, cx, last ? mix(345, 420, p(t, 4.08, 4.7)) : mix(385, 345, out(k)), z, 0, 14 * near(t, NT, .14), t); scenery(g, t, last ? .8 : .66); moon(g, 900, 190, 170, 1);
    foe(g, t, NT, { flash: [NT[0], NT[4]] });
    if (!last) {
      if (t < 2.86) spr(g, "strike", F(0), HX, G, HS); puff(g, HX, G - 170, 190, p(t, 2.82, 3.15), "190,170,235", 3);
      NP.forEach(([x, y], i) => {
        const s0 = 2.88 + i * .035, a = NT[i], x1 = -x * .95, y1 = Math.min(0, -430 - y), v = p(t, a - .05, a + .06), e = p(t, a + .2, a + .24), left = x > 0; if (t < s0) return;
        const at = (tt) => { const q = p(tt, a - .05, a + .06); return [DX + mix(x, x1, q), G + mix(y, y1, q)]; };
        const one = (c, tt) => { const [px, py] = at(tt), q = p(tt, a - .05, a + .06); spr(c, "strike", q > 0 ? F(q < 1 ? 3 : 4) : F(t > a - .2 ? 2 : 0), px, py + (q > 0 || y ? 60 * (y < 0) : 0), .66, { flip: left }); };
        if (e < 1) { if (v > 0 && v < 1) trail(g, 5, .014, t, ["#7a3cff", "#c9a6ff"], one); else one(g, t); }
        const [ax, ay] = at(t); puff(g, DX + x, G + y - 90, 120, p(t, s0 - .04, s0 + .26), "190,170,235", i); puff(g, ax, ay - 90, 130, p(t, a + .19, a + .5), "190,170,235", i + 9);
        cut(g, DX, G - 215, 430, 50, Math.atan2(y1 - y, x1 - x), p(t, a, a + .32), i % 2 ? "255,70,110" : "150,90,255");
      });
      if (t < 3.1) rush(g, 900, 380, t, .22, "215,190,255", 40, 420);
    } else {
      const go = p(t, T.drop, T.hit), X = 1235; puff(g, X, G - 150, 170, p(t, 4.08, 4.45), "190,170,235", 5);
      const me = (c, tt) => { const q = inn(p(tt, T.drop, T.hit)); spr(c, "strike", F(tt < T.drop ? 2 : q > .55 ? 4 : 3), mix(X, H2, q), G, .9, { flip: true }); };
      if (t > 4.14) { if (go > 0) trail(g, 6, .02, t, ["#7a3cff", "#ff5d86"], me); else { g.save(); me(g, t); g.restore(); const [tx, ty] = tipAt(X, G, .9, true), q = p(t, 4.4, 4.7); if (q > 0 && q < 1) sparkle(g, tx, ty, 170 * Math.sin(q * 3.14)); } }
    }
    g.restore();
  }
  const tipAt = (x, y, s, flip) => { const S = SHEET.strike; return [x + (C.tip[0] - S.ax) * S.k * s * (flip ? -1 : 1), y + (C.tip[1] - S.ay) * S.k * s]; };
  function sparkle(g, x, y, r) { add(g, () => { glow(g, x, y, r, "255,255,255", 1); g.fillStyle = "#fff"; for (const [a, b] of [[r * 1.3, 5], [5, r * 1.1]]) { g.beginPath(); g.moveTo(x - a, y); g.lineTo(x, y - b); g.lineTo(x + a, y); g.lineTo(x, y + b); g.fill(); } }); }
  function slashLine(g, x, y, rot, L, w) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = "#fff"; g.shadowColor = C.glow; g.shadowBlur = 34; g.beginPath(); g.moveTo(-820, 0); g.lineTo(-820 + 820 * L, -w); g.lineTo(-820 + 1640 * L, 0); g.lineTo(-820 + 820 * L, w); g.fill(); g.restore(); }
  function ninjaMark(g, u) { [-.42, .5, 1.25, -1.1, .05, -.75].forEach((r, i) => { const k = cl(u * 7 - i * .75); if (k > 0) slashLine(g, 985, 330, r, out(k), (i ? 9 : 17) * (1 - inn(u) * .3)); }); }

  /* ---------- นักดาบดอกไม้: หมุนฟันรอบบอส พายุกลีบยกบอสลอย ---------- */
  function ladyAct(g, t) {
    const hits = [3.1, 3.36, 3.62, 3.86], up = out(p(t, 3.95, 4.7)), fin = p(t, T.drop, T.hit);
    g.save(); cam(g, mix(mix(560, 860, out(p(t, 2.75, 3.1))), 745, up), mix(392, 370, up), mix(1.12, 1.16, up), 0, 10 * near(t, hits, .14) + 4 * up, t); scenery(g, t, .5);
    add(g, () => glow(g, DX, G - 210, 420 * p(t, 3, 3.7), "255,90,170", .4));
    const pw = p(t, 3.0, 3.7), wd = 1 + up * .15; vortex(g, DX, G + 10, t, pw, 190, 1, 520, wd);
    const orbit = (tt) => { const q = p(tt, 3.02, 3.95), a = Math.PI + q * Math.PI * 4; return tt < 3.02 ? [mix(HX, DX - 300, p(tt, 2.75, 3.02)), 0, false] : [DX + Math.cos(a) * 300, Math.sin(a) * 46, Math.sin(a) > 0]; };
    const spin = (c, tt) => { const [x, y, left] = orbit(tt); spr(c, tt < 2.98 ? "walk" : "strike", tt < 2.98 ? Math.floor(tt * 14) % SHEET.walk.n : F(3), x, G + y, HS * (1 + y * .0022), { flip: left }); };
    const isSpin = t < 3.95, behind = isSpin && t > 3.02 && orbit(t)[1] < 0;
    if (behind) trail(g, 5, .02, t, ["#ff7fbd", "#ffd6ea"], spin);
    foe(g, t, hits, { flash: [hits[0], hits[2]], y: C.lift * up, rot: Math.sin(t * 9) * .09 * up });
    if (isSpin && !behind) trail(g, t < 3.02 ? 2 : 5, .02, t, ["#ff7fbd", "#ffd6ea"], spin);
    hits.forEach((a, i) => { cut(g, DX, G - 215 + (i % 2) * 40, 430, 60, i % 2 ? .28 : -.28, p(t, a, a + .34), "255,90,175"); });
    if (!isSpin) { const me = (c, tt) => { const q = inn(p(tt, T.drop, T.hit)); spr(c, "strike", F(q > .6 ? 4 : q > 0 ? 3 : 2), mix(410, H2, q), G, mix(HS, .95, up)); }; shadow(g, 410, 100, .25); puff(g, 410, G - 20, 90, p(t, 3.95, 4.3), "255,205,228", 2); fin > 0 ? trail(g, 5, .02, t, ["#ff7fbd", "#ffd6ea"], me) : me(g, t); if (!fin) { const [tx, ty] = tipAt(410, G, mix(HS, .95, up)); add(g, () => glow(g, tx, ty, 150 * p(t, 4.1, 4.6), "255,150,205", 1)); } }
    vortex(g, DX, G + 10, t, pw, 190, 2, 520, wd); g.restore();
    if (t < 3.1 || fin > 0) rush(g, 760, 380, t, .3, "255,215,235", 46, 380);
  }

  /* ---------- นักรบไทยน้อย: ฟันตามจังหวะกลอง แล้วกางปีกทอง ---------- */
  const TH = [T.s1, T.s2, T.s3];
  function thaiAct(g, t) {
    if (t < T.sky) {
      const z = mix(1.08, 1.26, out(p(t, 2.75, 3.6))); g.save(); cam(g, mix(520, 770, out(p(t, 2.75, 3.1))), 420, z, 0, 15 * near(t, TH, .15), t); scenery(g, t, .55);
      TH.forEach((a, i) => { const q = p(t, a, a + .5); if (q > 0 && q < 1) { add(g, () => seal(g, DX, G - 210, 120 + 260 * out(q), i + q, (1 - q) * .85)); g.save(); g.strokeStyle = "#ffd65c"; g.globalAlpha = 1 - q; g.lineWidth = 10 * (1 - q) + 1; g.beginPath(); g.ellipse(560 + i * 45, G + 4, 60 + 420 * out(q), (60 + 420 * out(q)) * .16, 0, 0, 7); g.stroke(); g.restore(); } });
      foe(g, t, TH);
      const st = [HX, 545, 600, 655], pos = (tt) => { let x = st[0]; TH.forEach((a, i) => { x = mix(x, st[i + 1], out(p(tt, a - .16, a - .01))); }); return x; };
      const fr = (tt) => { for (const a of TH) if (tt > a - .13 && tt < a + .13) return ["strike", Math.round(mix(7, 14, p(tt, a - .08, a + .05)))]; return tt < 2.95 ? ["walk", Math.floor(tt * 20) % SHEET.walk.n] : ["strike", 5]; };
      const me = (c, tt) => { const [s, f] = fr(tt); spr(c, s, f, pos(tt), G, HS); }; shadow(g, pos(t), 90, .25); trail(g, 4, .018, t, ["#ffb93c", "#ff7a3c"], me);
      TH.forEach((a, i) => cut(g, DX - 20, G - 215, 430, 64, [-.62, .5, -.04][i], p(t, a, a + .34), "255,170,40")); g.restore();
      if (t < 3.05) rush(g, 760, 380, t, .28, "255,225,170", 46, 380); return;
    }
    const u = p(t, T.sky, T.drop), k = inn(p(t, T.drop, T.hit)), y = mix(G, 500, out(cl(u * 2))), x = mix(655, 600, out(cl(u * 1.6))), op = back(cl((u - .22) / .34));
    g.save(); cam(g, mix(620, 790, k), mix(mix(410, 330, out(u)), 400, k), mix(mix(1.2, 1.3, out(u)), 1.12, k), 0, 6 * p(u, .22, .3) * (1 - u) + 6 * k, t);
    g.save(); const zz = mix(1 + .4 * out(u), 1, k); g.translate(640, 0); g.scale(zz, zz); g.translate(-640, 0); scenery(g, t, .66); g.restore();
    if (k > 0) foe(g, t, [3]);
    const ex = mix(x, H2, k), ey = mix(y, G, k), a = 1 - k * .3;
    add(g, () => { glow(g, ex, ey - 190, 560 * p(u, .2, .5), "255,170,40", .75 * a); seal(g, ex, ey - 190, 340 * out(p(u, .1, .5)), t * .9, .6 * a); });
    if (op > 0) wings(g, ex, ey - 150, op * mix(1, .7, k), .95, a); 
    const me = (c, tt) => { const q = inn(p(tt, T.drop, T.hit)); spr(c, "strike", tt < T.drop ? 7 : Math.round(mix(8, 13, q)), mix(x, H2, q), mix(y, G, q), .95, { rot: .12 * Math.sin(q * 3.14) }); }; k > 0 ? trail(g, 5, .018, t, ["#ffb93c", "#ff7a3c"], me) : me(g, t);
    for (let i = 0; i < 34; i++) { const h = (R(i) + t * (.5 + R(i + 2) * .5)) % 1; add(g, () => { g.fillStyle = i % 2 ? "#ffd76a" : "#ff9a3c"; g.globalAlpha = Math.sin(h * 3.14) * p(u, .15, .4); g.beginPath(); g.arc(ex + (R(i + 5) - .5) * 760, ey + 120 - h * 560, 2 + R(i + 7) * 4, 0, 7); g.fill(); }); }
    g.restore(); rush(g, 640, 340, t, .3 * p(u, .2, .4), "255,226,160", 50, k > 0 ? 270 : 360);
  }

  /* ---------- นักบินอวกาศน้อย: ไอพ่นฟันสวน แล้วเรียกฝนดาวตก ---------- */
  const AW = [[2.75, 330, 0], [2.95, 400, -40], [3.05, 470, -60], [3.17, 1240, -250], [3.3, 1250, -260], [3.43, 550, -265], [3.55, 540, -255], [3.69, 1250, -60], [3.9, 1250, -80], [4.2, 400, -165], [9, 400, -165]], AH = [3.11, 3.37, 3.62];
  function astroAct(g, t) {
    const at = (tt) => { for (let i = 1; i < AW.length; i++) if (tt <= AW[i][0]) { const q = p(tt, AW[i - 1][0], AW[i][0]); return [mix(AW[i - 1][1], AW[i][1], q), G + mix(AW[i - 1][2], AW[i][2], q)]; } return [400, G - 165]; };
    const up = p(t, 3.95, 4.3), ms = [0, 1, 2, 3, 4, 5].map((i) => 4.32 + i * .075), big = p(t, 4.5, T.hit);
    g.save(); cam(g, mix(mix(560, 860, out(p(t, 2.75, 3.1))), 760, up), mix(400, 340, up), mix(1.1, 1.0, up), 0, 14 * near(t, AH.concat(ms), .14) + 8 * big, t); scenery(g, t, .12, "space");
    foe(g, t, AH.concat(ms), { flash: [AH[0], AH[2]] });
    const me = (c, tt, jet) => { const [x, y] = at(tt), [x0, y0] = at(tt - .01), v = Math.hypot(x - x0, y - y0), fast = v > 14, left = tt > 3.3 && tt < 3.5; const rot = fast ? Math.atan((y - y0) / (x - x0)) * .7 : 0;
      if (jet) { const s = Math.floor(tt * 30), jx = x + (left ? 1 : -1) * 62, jy = y - 105; add(g, () => { glow(g, jx, jy + 70, 70 + R(s) * 26, "255,140,40", 1); glow(g, jx, jy + 48, 40, "255,240,200", 1); }); }
      spr(c, "strike", fast && tt < 3.9 ? F(3) : F(tt > 3.9 || tt > 3.44 && tt < 3.56 ? 2 : 0), x, y, HS, { flip: left, rot }); };
    trail(g, 5, .014, t, ["#4de0ff", "#ffb066"], (c, tt) => me(c, tt, c === g));
    AH.forEach((a, i) => cut(g, DX - 10, G - 215, 430, 56, [-.32, .1, .36][i], p(t, a, a + .32), "60,210,255"));
    if (up > 0) { const [tx, ty] = tipAt(400, G - 165, HS); add(g, () => glow(g, tx, ty, 190 * up, "120,230,255", 1)); g.save(); g.strokeStyle = "#9fefff"; g.lineWidth = 4; for (let i = 0; i < 2; i++) { const q = (t * 1.6 + i * .5) % 1; g.globalAlpha = (1 - q) * up; g.beginPath(); g.arc(tx, ty, 40 + q * 190, 0, 7); g.stroke(); } g.restore(); }
    ms.forEach((a, i) => { const ox = [-150, 120, -40, 190, -210, 60][i], q = p(t, a - .3, a), an = -.95; if (q > 0 && q < 1) meteor(g, DX + ox + 520 * (1 - q), G - 60 - i % 3 * 90 - 730 * (1 - q), 24 + R(i) * 10, an); const h = p(t, a, a + .35); if (h > 0 && h < 1) { add(g, () => glow(g, DX + ox, G - 60 - i % 3 * 90, 170 * out(h), "255,170,70", 1 - h)); puff(g, DX + ox, G - 60 - i % 3 * 90, 90, h, "255,190,120", i); } });
    if (big > 0) { const q = big * big; add(g, () => glow(g, DX, G - 200, 420, "255,140,50", .7 * q)); meteor(g, DX + 640 * (1 - q), G - 200 - 900 * (1 - q), mix(60, 128, q), -.95); }
    g.restore(); if (t < 3.1) rush(g, 760, 380, t, .25, "190,235,255", 46, 380);
  }
  function astroMark(g, u) { const k = out(cl(u * 4)); add(g, () => { const x = 1062, y = 262; g.save(); g.translate(x, y); g.rotate(-.75); const L = 1100; for (const [w, c, a] of [[78, "255,110,30", .7], [50, "255,190,80", .9], [25, "255,255,240", 1]]) { const q = g.createLinearGradient(0, 0, L, 0); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.beginPath(); g.moveTo(0, -w * k); g.lineTo(L, 0); g.lineTo(0, w * k); g.arc(0, 0, w * k, 1.57, 4.71); g.fill(); } g.restore(); glow(g, x, y, 150 * k, "255,240,200", .9); }); }

  /** โหลดภาพและเสียงล่วงหน้า (เรียกตอนเจอบอส) คืน true เมื่อพร้อม */
  let ready = null, asked = ""; const sounds = {};
  function prepare(boss, hero = "knight", base = "img/") {
    const key = hero + "|" + boss; if (asked === key && ready) return ready;
    asked = key; sounds[hero] = sounds[hero] || fetch(base + `ult/${hero}.mp3?v=1`).then((r) => r.ok ? r.arrayBuffer() : null).catch(() => null);
    return (ready = init({ base, boss, hero }).then(warm).then(() => true, (e) => { console.error("ult", e); asked = ""; return false; }));
  }
  /** เล่นทับทั้งจอ จบแล้ว resolve · actx = AudioContext ของเกม หรือ null ถ้าปิดเสียง */
  async function play(actx) {
    let buf = null;
    if (actx) { try { const raw = await Promise.race([sounds[asked.split("|")[0]], new Promise((r) => setTimeout(r, 300))]); if (raw) buf = await actx.decodeAudioData(raw.slice(0)); if (actx.state === "suspended") actx.resume(); } catch { /* ไม่มีเสียงก็เล่นภาพต่อ */ } }
    return new Promise((done) => {
      const box = document.createElement("div"), c = document.createElement("canvas"), skip = document.createElement("button"), g = c.getContext("2d");
      box.className = "g-ult"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "ท่าไม้ตาย " + C.title.join("")); skip.type = "button"; skip.textContent = "ข้าม ▸"; box.append(c, skip); document.body.append(box);
      let k = Math.min(1.25, Math.max(.5, c.clientWidth * Math.min(2, devicePixelRatio || 1) / W)), over = false, src = null, raf = 0, n = 0, t0 = 0, mark = 0;
      const size = () => { c.width = Math.round(W * k); c.height = Math.round(H * k); };
      const stop = () => { if (over) return; over = true; cancelAnimationFrame(raf); clearTimeout(guard); try { src && src.stop(); } catch { /* */ } document.removeEventListener("keydown", key); window.removeEventListener("hashchange", stop); box.classList.add("out"); setTimeout(() => box.remove(), 250); still = null; done(); };
      const key = (e) => { if (e.key === "Escape") { e.preventDefault(); stop(); } };
      const guard = setTimeout(stop, (T.end + 2) * 1000);
      skip.onclick = stop; document.addEventListener("keydown", key); window.addEventListener("hashchange", stop); size(); skip.focus({ preventScroll: true });
      const frame = (now) => {
        if (over) return;
        if (n < 2) { n++; g.setTransform(k, 0, 0, k, 0, 0); draw(g, 0); raf = requestAnimationFrame(frame); return; }
        if (!t0) { t0 = mark = now; if (buf) { src = actx.createBufferSource(); src.buffer = buf; const v = actx.createGain(); v.gain.value = .55; src.connect(v).connect(actx.destination); src.start(); } }
        const t = (now - t0) / 1000; if (t >= T.end) return stop();
        try { g.setTransform(k, 0, 0, k, 0, 0); draw(g, t); } catch (e) { console.error("ult", e); return stop(); }
        if (++n % 20 === 0) { if ((now - mark) / 20 > 42 && k > .5) { k = Math.max(.5, k * .75); size(); } mark = now; } // เครื่องช้า: ลดความละเอียด ไม่ให้กระตุก
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
      box._k = () => ({ k, n });
    });
  }
  window.ULT = { ids: Object.keys(HEROES), init, draw, prepare, play, T, W, H, dur: T.end };
})();
