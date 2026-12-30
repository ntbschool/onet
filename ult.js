/* ท่าไม้ตายตอนชนะบอส วาดบน canvas 1280×720 · draw(ctx, t) ให้ภาพเดิมเสมอเมื่อ t เท่าเดิม จึงใช้ทั้งในเกมและอัดวิดีโอ */
(function () {
  const W = 1280, H = 720, G = 640;
  const T = { cut: 1.25, back: 2.75, s1: 3.1, s2: 3.36, s3: 3.62, sky: 3.95, drop: 4.78, hit: 4.95, boom: 5.38, pose: 6.35, word: 6.98, end: 8.8 };
  const R = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), p = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
  const out = (k) => 1 - Math.pow(1 - k, 3), inn = (k) => k * k * k, back = (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
  // แถบภาพ: คอลัมน์ จำนวนเฟรม จุดเท้า (px) และขนาดวาด
  const SHEET = {
    idle: { c: 3, r: 2, ax: 208, ay: 436 }, walk: { c: 4, r: 2, ax: 201, ay: 448 }, strike: { c: 3, r: 2, ax: 235, ay: 447 },
  };
  let I = {}, bits = [], tmp, BASE, DS = 1, DIZZY = 1, BITE = 1;
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  /** o = { base: ที่อยู่โฟลเดอร์ img/, boss: ชื่อบอส } พิกัดบอสมาจาก HERO_ART */
  async function init(o) {
    const h = o.base + "hero/", b = o.base + "bg/", H = window.HERO_ART, M = H.MON[o.boss], A = H.MON_ANIM[o.boss], v = "?v=2";
    const list = { idle: h + "knight_a_idle.webp" + v, walk: h + "knight_a_walk.webp" + v, strike: h + "knight_a_strike.webp" + v, big: o.base + "ult/knight_big.webp" };
    for (const p of ["idle", "bite", "hurt"]) list["d_" + p] = o.base + H.monFile(o.boss, p).replace(/^img\//, "");
    for (const k of ["sky", "far", "mid", "clouds", "ground"]) { list[k] = b + `boss_${k}.webp`; list["d_" + k] = b + `day_${k}.webp`; }
    await Promise.all(Object.keys(list).map(async (k) => { const im = await load(list[k]); I[k] = window.createImageBitmap ? await createImageBitmap(im).catch(() => im) : im; }));
    bake(""); bake("d_");
    DS = Math.min(1.45, 405 / M.h);
    for (const p of ["idle", "bite", "hurt"]) { const a = A[p], u = I["d_" + p].width / a.cols / a.w; SHEET["d_" + p] = { c: a.cols, r: Math.ceil(a.n / a.cols), ax: (M.ax - a.x) * u, ay: (M.h - a.y) * u, k: 1 / u, n: a.n }; }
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
    g.font = `${o.w || 700} ${size}px Mitr, "Noto Sans Thai", sans-serif`; g.textAlign = o.align || "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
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
    if (dark) { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, `rgba(4,8,38,${dark})`); q.addColorStop(1, `rgba(10,16,60,${dark * .82})`); g.fillStyle = q; g.fillRect(-300, -300, W + 600, H + 600); }
  }
  const HS = .8, HX = 330, DX = 900, H2 = 560, D2 = 1010;
  const shadow = (g, x, w, a = .35) => { g.save(); g.fillStyle = `rgba(0,0,20,${a})`; g.beginPath(); g.ellipse(x, G + 2, w, w * .13, 0, 0, 7); g.fill(); g.restore(); };
  function cam(g, x, y, z, rot = 0, sh = 0, t = 0) { const s = Math.floor(t * 40); g.translate(W / 2 + (R(s) - .5) * sh, H / 2 + (R(s + 9) - .5) * sh); g.rotate(rot); g.scale(z, z); g.translate(-x, -y); }

  /* 1 รวมพลัง */
  function charge(g, t) {
    const k = t / T.cut, z = mix(1, 1.42, out(p(t, .15, T.cut)));
    g.save(); cam(g, mix(640, 440, out(p(t, .1, 1.1))), mix(360, 430, out(p(t, .1, 1.1))), z, 0, 5 * k, t);
    scenery(g, t, .72 * p(t, 0, .4));
    shadow(g, DX, 170); spr(g, t < .75 ? "d_idle" : "d_idle", [0, 1, 2, 2][Math.min(3, Math.floor(t * 4))], DX, G, DS);
    g.save(); g.globalAlpha = .45 * p(t, 0, .4); g.fillStyle = "#070c30"; g.restore();
    const f = t < .22 ? 0 : t < .38 ? 1 : 2, tip = [HX + (14 - 235) * HS, G + (8 - 447) * HS];
    add(g, () => { glow(g, HX, G - 170, 330 * p(t, .2, 1), "40,120,255", .55); glow(g, HX, G, 240 * p(t, .3, 1), "120,210,255", .5); });
    for (let i = 0; i < 70; i++) { const st = R(i) * .9, q = p(t, st, st + .42); if (q <= 0 || q >= 1) continue; const an = R(i + 40) * 6.28, r = 420 * (1 - inn(q) * 1) * (1 - q * .4), tx = f === 2 ? tip[0] : HX, ty = f === 2 ? tip[1] : G - 200, x = tx + Math.cos(an) * r, y = ty + Math.sin(an) * r * .8;
      add(g, () => { g.strokeStyle = i % 3 ? "#7fd0ff" : "#ffe98a"; g.lineWidth = 3; g.globalAlpha = q; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * 34 * (1 - q * .5), y + Math.sin(an) * 28); g.stroke(); }); }
    shadow(g, HX, 100); spr(g, "strike", f, HX + (R(Math.floor(t * 30)) - .5) * 4 * k, G, HS);
    if (f === 2) { add(g, () => { glow(g, tip[0], tip[1], 60 + 130 * p(t, .4, 1.2), "150,225,255", .95); }); const s = Math.floor(t * 14); for (let j = 0; j < 3; j++) bolt(g, tip[0], tip[1], tip[0] + (R(s + j) - .5) * 300, tip[1] + (R(s + j + 5) - .35) * 260, s * 3 + j * 11, 2.2, .85, .7); }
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
    const q = g.createLinearGradient(-700, 0, 700, 0); q.addColorStop(0, "#0a2bd6"); q.addColorStop(.5, "#1583ff"); q.addColorStop(1, "#7fe0ff"); g.fillStyle = q; g.fillRect(-900, -400, 1800, 800);
    for (let i = 0; i < 46; i++) { const y = -300 + R(i) * 600, sp = 1500 + R(i + 3) * 2200, L = 200 + R(i + 7) * 500, x = 1100 - ((u * sp + R(i + 1) * 2600) % 2600); g.fillStyle = i % 4 ? `rgba(255,255,255,${.1 + R(i + 2) * .25})` : "rgba(255,226,90,.5)"; g.fillRect(x, y, L, 2 + R(i + 5) * 7); }
    g.rotate(.1);
    const s = .98 + u * .035, x = mix(-1100, -352, out(cl(u / .26))) + u * 26 + outK * 900, y = 672;
    const big = (gg) => { gg.save(); gg.translate(x, y); gg.scale(s, s); gg.drawImage(I.big, -I.big.width / 2 + 60, -I.big.height + 60); gg.restore(); };
    shade(g, "#02083a", .35, (c) => { follow(c, g.getTransform()); c.translate(-26, 14); big(c); }); big(g);
    const gl = p(u, .35, .75); if (gl > 0 && gl < 1) add(g, () => { const sx = x + 330 * s, sy = y - 760 * s, r = 150 * Math.sin(gl * 3.14); glow(g, sx, sy, r, "255,255,255", 1); g.fillStyle = "#fff"; g.globalAlpha = Math.sin(gl * 3.14); for (const [a, b] of [[r * 1.5, 5], [5, r * 1.5]]) { g.beginPath(); g.moveTo(sx - a, sy); g.lineTo(sx, sy - b); g.lineTo(sx + a, sy); g.lineTo(sx, sy + b); g.fill(); } });
    g.restore();
    for (const sgn of [-1, 1]) { g.fillStyle = "#fff"; g.fillRect(-900, sgn * h / 2 - 5, 1800, 10); g.fillStyle = "#ffd23c"; g.fillRect(-900, sgn * (h / 2 + 12) - 4, 1800, 8); }
    g.restore();
    const w1 = back(cl((u - .24) / .22)), a1 = cl((u - .24) / .1) * (1 - outK), sh = u > .46 && u < .62 ? (R(Math.floor(t * 50)) - .5) * 12 : 0;
    if (a1 > 0) {
      word(g, "อัศวินฟ้า", 700 + (1 - w1) * 200, 322, 46, { w: 600, align: "left", rot: -.1, skew: -.15, a: a1, lines: [["#071560", 13]] });
      word(g, "ดาบฟ้าผ่า", 640 + (1 - w1) * 300 + sh, 468, 142, { align: "left", rot: -.1, skew: -.18, a: a1, k: mix(1.5, 1, w1), dy: 9, lines: [["#04103f", 36], ["#ffffff", 21], ["#0b3fe0", 9]], fill: ["#fff", "#fff6b0", "#ffc21f"] });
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
    const u = p(t, T.hit, T.boom), q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, "#0a35e8"); q.addColorStop(1, "#22b7ff"); g.fillStyle = q; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.rotate(-.42); g.fillStyle = "rgba(255,255,255,.16)"; for (let i = -7; i < 8; i++) g.fillRect(-900, i * 92 - 14 + R(i + 9) * 30, 1800, 10 + R(i + 20) * 30); g.restore();
    const z = 1.12 + u * .05, sil = (dx, dy, open) => { shade(g, "#060a24", 1, (c) => { c.save(); c.beginPath(); // ครึ่งบนและครึ่งล่างเลื่อนออกจากกันตามรอยฟัน
      const a = open < 0 ? [[-50, -900], [1700, -900], [1700, -40], [-50, 734]] : [[-50, 734], [1700, -40], [1700, 1600], [-50, 1600]]; a.forEach((v, i) => i ? c.lineTo(...v) : c.moveTo(...v)); c.clip();
      c.translate(dx, dy); cam(c, 800, 420, z); spr(c, "d_hurt", 0, D2, G, DS); c.restore(); }, 1); };
    const o = out(p(t, T.hit + .1, T.boom)) * 16; sil(o, -o * .5, -1); sil(-o, o * .5, 1);
    shade(g, "#060a24", 1, (c) => { cam(c, 800, 420, z); spr(c, "strike", 4, H2, G, .95); }, 1);
    const w = 30 * Math.sin(Math.min(1, .25 + u * 1.2) * 1.57) * (1 - inn(u) * .3), L = out(cl(u * 5));
    g.save(); g.translate(W / 2, 345); g.rotate(-.416); g.fillStyle = "#fff"; g.shadowColor = "#bdf0ff"; g.shadowBlur = 40; g.beginPath(); g.moveTo(-820, 0); g.lineTo(-820 + 1640 * L * .5, -w); g.lineTo(-820 + 1640 * L, 0); g.lineTo(-820 + 1640 * L * .5, w); g.fill(); g.restore();
    const fl = 1 - p(t, T.hit, T.hit + .1); if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * .8})`; g.fillRect(0, 0, W, H); }
  }
  /* 7 บอสสลายเป็นแสง */
  function boom(g, t) {
    const u = t - T.boom, k = p(t, T.boom, T.pose);
    g.save(); cam(g, 800, 372, mix(1.18, 1.04, out(k)), 0, 26 * (1 - p(u, 0, .32)), t); scenery(g, t, mix(.7, .15, k)); shadow(g, D2, 170, .35 * (1 - k));
    add(g, () => { glow(g, D2, G - 200, 680 * out(cl(u / .4)), "255,190,80", .9 * (1 - k)); glow(g, D2, G - 200, 360 * out(cl(u / .25)), "255,255,240", 1 - k); });
    for (const [d, w] of [[0, 26], [.1, 14]]) { const q = p(u, d, d + .6); if (q > 0 && q < 1) { g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = "#cdefff"; g.globalAlpha = 1 - q; g.lineWidth = w * (1 - q) + 1; g.beginPath(); g.ellipse(D2, G - 190, 720 * out(q), 520 * out(q), 0, 0, 7); g.stroke(); g.restore(); } }
    const fade = 1 - p(u, .08, .5); if (fade > 0) { spr(g, "d_hurt", DIZZY, D2, G - u * 30, DS, { a: fade }); shade(g, "#fff6d8", .8 * p(u, 0, .3) * fade, (c) => { follow(c, g.getTransform()); spr(c, "d_hurt", DIZZY, D2, G - u * 30, DS); }); }
    sparks(g, t); shadow(g, H2, 100); spr(g, "strike", u < .6 ? 4 : 5, H2, G, .95); g.restore();
    const fl = 1 - p(u, 0, .22); if (fl > 0) { g.fillStyle = `rgba(255,255,255,${fl * .85})`; g.fillRect(0, 0, W, H); }
  }
  function sparks(g, t) {
    const u = t - T.boom;
    add(g, () => bits.forEach((b, i) => { const d = R(i) * .25, q = p(u, d, d + .9 + R(i + 5) * .9); if (q <= 0 || q >= 1) return; const an = Math.atan2(b[1] + 200, b[0]) + (R(i + 2) - .5), v = 90 + R(i + 1) * 380, e = out(q);
      g.globalAlpha = (1 - q) * .95; g.fillStyle = `rgb(${Math.min(255, b[2] + 90 * q)},${Math.min(255, b[3] + 130 * q)},${Math.min(255, b[4] + 90 * q)})`; const s = (7 - 5 * q) * (i % 9 ? 1 : 1.8), x = D2 + b[0] + Math.cos(an) * v * e, y = G + b[1] + Math.sin(an) * v * e - 190 * q * q; g.save(); g.translate(x, y); g.rotate(q * 5 + i); g.fillRect(-s / 2, -s / 2, s, s); g.restore(); }));
  }
  /* 8 ท่าโพสและคำว่าชนะ */
  function pose(g, t) {
    const u = t - T.pose, k = out(cl(u / .5));
    g.save(); cam(g, mix(800, 640, k), 372, mix(1.04, 1.12, k)); scenery(g, t, .12 * (1 - k)); g.globalAlpha = cl(u / .7); scenery(g, t, 0, "d_"); g.restore();
    g.save(); g.translate(640, 330); g.globalAlpha = .38 * k; g.rotate(t * .16); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); const q = g.createLinearGradient(0, 0, 900, 0); q.addColorStop(0, "rgba(255,244,190,.95)"); q.addColorStop(1, "rgba(255,226,120,0)"); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.lineTo(1000, -90); g.lineTo(1000, 90); g.fill(); } g.restore();
    add(g, () => glow(g, 640, 380, 460 * k, "255,220,120", .55));
    g.save(); cam(g, 800, 372, 1.04); sparks(g, t); g.restore();
    const hop = u < .62 ? Math.sin(cl((u - .05) / .5) * Math.PI) * 120 : 0, x = mix(390, 640, out(cl(u / .5))), sq = u > .55 && u < .72 ? 1 - .1 * Math.sin((u - .55) / .17 * 3.14) : 1, s = mix(.99, .94, k);
    g.save(); g.fillStyle = `rgba(0,10,40,${.35 - hop * .0015})`; g.beginPath(); g.ellipse(x, 690, 130, 17, 0, 0, 7); g.fill(); g.restore();
    const f = u < .55 ? null : [0, 1, 2, 3, 4, 4, 5, 0, 1, 2, 3][Math.min(10, Math.floor((u - .55) * 5))];
    spr(g, u < .08 ? "strike" : u < .55 ? "strike" : "idle", u < .08 ? 5 : u < .55 ? 2 : f, x, 690 - hop, s, { sy: sq, sx: 2 - sq });
    for (let i = 0; i < 80; i++) { const st = T.word - T.pose + R(i) * .5, q = (u - st) / (1.5 + R(i + 2)); if (q <= 0 || q >= 1) continue; const side = i % 2 ? 1 : -1, e = out(cl(q * 1.6)), cx = 640 + side * (560 - R(i + 4) * 540 * e), cy = 640 - (300 + R(i + 6) * 420) * e + 620 * q * q; g.save(); g.translate(cx, cy); g.rotate(q * 9 + i); g.scale(1, Math.cos(q * 14 + i)); g.fillStyle = ["#ffd23c", "#ff5d73", "#3fb6ff", "#5fe08a", "#ffffff"][i % 5]; g.fillRect(-7, -4, 14, 9); g.restore(); }
    const w = (t - T.word) / .26; if (w > 0) { const b = back(cl(w)), sh = w > 1 && w < 1.7 ? (R(Math.floor(t * 50)) - .5) * 10 : 0; word(g, "ชนะ!", 640 + sh, 172, 170, { rot: -.05, skew: -.1, a: cl(w * 3), k: mix(2.4, 1, b), dy: 12, lines: [["#5a1c00", 46], ["#ffffff", 28], ["#e06a00", 12]], fill: ["#fffbe0", "#ffe14d", "#ff9d00"] });
      const c = p(t, T.word + .28, T.word + .5); if (c > 0) word(g, "ปราบบอสสำเร็จ", 640, 240, 42, { w: 600, a: c, k: mix(.8, 1, back(c)), lines: [["#0a1c6b", 16]], fill: ["#fff", "#dff4ff"] }); }
  }
  function draw(g, t) {
    BASE = g.getTransform();
    g.save(); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    (t < T.cut ? charge : t < T.back ? cutin : t < T.sky ? combo : t < T.drop ? leap : t < T.hit ? drop : t < T.boom ? freeze : t < T.pose ? boom : pose)(g, t);
    g.restore();
  }
  /** วาดทุกฉากลงจอเล็กก่อนทีละฉาก เครื่องจะได้ไม่สะดุดตอนเล่นจริง */
  async function warm() {
    const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = 320; c.height = 180;
    for (const t of [.1, .3, 1, 2, 2.9, 3.2, 4.3, 4.9, 5.2, 5.5, 6.5, 7.6]) { g.setTransform(.25, 0, 0, .25, 0, 0); draw(g, t); await new Promise((ok) => setTimeout(ok, 30)); }
    still = null;
  }
  /** โหลดภาพและเสียงล่วงหน้า (เรียกตอนเจอบอส) คืน true เมื่อพร้อม */
  let ready = null, sound = null;
  function prepare(boss, base = "img/") {
    if (readyKey === boss && ready) return ready;
    readyKey = boss;
    if (!sound) sound = fetch(base + "ult/knight.mp3?v=1").then((r) => r.ok ? r.arrayBuffer() : null).catch(() => null);
    return (ready = init({ base, boss }).then(warm).then(() => true, () => { readyKey = ""; return false; }));
  }
  /** เล่นทับทั้งจอ จบแล้ว resolve · actx = AudioContext ของเกม หรือ null ถ้าปิดเสียง */
  async function play(actx) {
    let buf = null;
    if (actx) { try { const raw = await Promise.race([sound, new Promise((r) => setTimeout(r, 300))]); if (raw) buf = await actx.decodeAudioData(raw.slice(0)); if (actx.state === "suspended") actx.resume(); } catch { /* ไม่มีเสียงก็เล่นภาพต่อ */ } }
    return new Promise((done) => {
      const box = document.createElement("div"), c = document.createElement("canvas"), skip = document.createElement("button"), g = c.getContext("2d");
      box.className = "g-ult"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "ท่าไม้ตาย ดาบฟ้าผ่า"); skip.type = "button"; skip.textContent = "ข้าม ▸"; box.append(c, skip); document.body.append(box);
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
  window.ULT = { init, draw, prepare, play, T, W, H, dur: T.end };
})();
