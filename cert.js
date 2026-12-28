/* เกียรติบัตรตัวชี้วัด — วาดบน canvas จากภาพพื้นหลัง img/cert/bg.jpg แล้วให้ดาวน์โหลด/พิมพ์
   ใช้ทั้งหน้านักเรียน (ชื่อ + ชื่อจริง) และหน้าครู (ชื่อเต็ม) : OnetCert.open(cert) */
(() => {
  "use strict";
  const BASE = new URL(".", document.currentScript.src).href; // โฟลเดอร์ของไฟล์นี้ (ใช้ได้ทั้ง /onet/ และ /onet/admin/)
  const W = 1491, H = 1055, S = 2;                              // ขนาดภาพพื้นหลัง และตัวคูณความคมตอนวาด
  const SIGNER = { name: "นางพัชรินทร์ กุตัน", role: "ผู้อำนวยการโรงเรียนบ้านโนนสว่างท่ากระบือ" };
  const SCHOOL = "โรงเรียนบ้านโนนสว่างท่ากระบือ";
  const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
  const HEAD = '"Kanit", "Noto Sans Thai", sans-serif', BODY = '"Noto Sans Thai", "Kanit", sans-serif';

  // ฟอนต์หัวเรื่อง (Kanit) — โหลดครั้งเดียว
  if (!document.querySelector('link[data-cert-font]')) {
    const l = document.createElement("link");
    l.rel = "stylesheet"; l.dataset.certFont = "1";
    l.href = "https://fonts.googleapis.com/css2?family=Kanit:wght@500;600&family=Noto+Sans+Thai:wght@400;600;700&display=swap";
    document.head.append(l);
  }
  const fontsReady = () => Promise.all(["600 60px Kanit", "500 24px Kanit", "400 24px 'Noto Sans Thai'", "600 24px 'Noto Sans Thai'"]
    .map((f) => document.fonts.load(f, "กขค ABC 123").catch(() => null))).then(() => document.fonts.ready);

  const imgCache = {};
  const loadImg = (src) => imgCache[src] || (imgCache[src] = new Promise((ok, no) => {
    const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete imgCache[src]; no(new Error("โหลดรูปไม่ได้ " + src)); }; i.src = src;
  }));
  const optImg = (src) => loadImg(src).catch(() => null);

  /** "7/12/2569 21:05" → "7 ธันวาคม พ.ศ. 2569" */
  function thaiDate(t) {
    const m = String(t || "").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return `${+m[1]} ${MONTHS[+m[2] - 1]} พ.ศ. ${m[3]}`;
    const d = new Date();
    return `${d.getDate()} ${MONTHS[d.getMonth()]} พ.ศ. ${d.getFullYear() + 543}`;
  }

  /** ตัดบรรทัดภาษาไทยตามคำ (Intl.Segmenter) ให้กว้างไม่เกิน maxW */
  function wrap(ctx, text, maxW, maxLines) {
    // ตัดที่ช่องว่างก่อน ถ้าวลีเดียวยาวเกินบรรทัดจึงค่อยตัดตามคำ (Intl.Segmenter)
    const words = (t) => (window.Intl && Intl.Segmenter ? [...new Intl.Segmenter("th", { granularity: "word" }).segment(t)].map((s) => s.segment) : [...t]);
    const lines = []; let cur = "";
    const push = (piece, sep) => {
      const t = cur ? cur + sep + piece : piece;
      if (ctx.measureText(t).width <= maxW) { cur = t; return; }
      if (cur) { lines.push(cur); cur = ""; }
      if (ctx.measureText(piece).width <= maxW) { cur = piece; return; }
      for (const w of words(piece)) { if (cur && ctx.measureText(cur + w).width > maxW) { lines.push(cur); cur = w; } else cur += w; }
    };
    text.split(" ").forEach((p) => push(p, " "));
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      const keep = lines.slice(0, maxLines);
      let last = keep[maxLines - 1];
      while (last && ctx.measureText(last + "…").width > maxW) last = last.slice(0, -1);
      keep[maxLines - 1] = last + "…";
      return keep;
    }
    return lines;
  }

  function grad(ctx, x0, x1, a, b) { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function fitFont(ctx, weight, size, family, text, maxW) {
    let s = size;
    do { ctx.font = `${weight} ${s}px ${family}`; } while (ctx.measureText(text).width > maxW && --s > 20);
    return s;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /** วาดตรากลางวงกลมด้านบน: ใช้ img/cert/logo.png ถ้ามี ไม่งั้นวาดหมวกครุย */
  function drawEmblem(ctx, logo) {
    const cx = 745, cy = 126, r = logo ? 74 : 66;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    if (logo) {
      const k = (r * 2 - 16) / logo.height; // โลโก้ทรงตั้ง มุมล่างเป็นพื้นขาว ตัดขอบวงกลมได้
      ctx.fillStyle = "#fff"; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.drawImage(logo, cx - logo.width * k / 2, cy - logo.height * k / 2, logo.width * k, logo.height * k);
    } else {
      const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      g.addColorStop(0, "#38BDF8"); g.addColorStop(1, "#1D4ED8");
      ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.translate(cx - 48, cy - 50); ctx.scale(2, 2); // ไอคอนโรงเรียน 48×48
      ctx.fillStyle = "#fff";
      ctx.fill(new Path2D("M24 8 4 18l20 10 20-10L24 8z"));
      ctx.globalAlpha = .85; ctx.fill(new Path2D("M11 22v9c0 3.5 6 7 13 7s13-3.5 13-7v-9l-13 6.5L11 22z")); ctx.globalAlpha = 1;
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.stroke(new Path2D("M42 19v11"));
      ctx.fillStyle = "#FFD60A"; ctx.beginPath(); ctx.arc(42, 32, 2.4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /** ชื่อวิชา/การสอบ จากรหัสวิชา เช่น nt_math → คณิตศาสตร์ · NT ป.3 */
  const subjName = (c) => String(c.subject_th || "").replace(/^(NT|RT) ป\.\d\s*/, "").replace(/\s*\((NT|RT).*?\)\s*$/, "").trim();
  const examName = (c) => (c.subject === "rt" ? "RT ป.1" : /^nt_/.test(c.subject) ? "NT ป.3" : "O-NET ป.6");

  /** c = {id,name,class,no,subject,subject_th,indicator_text,percent,time} — เกียรติบัตรรายวิชา */
  async function draw(c) {
    const [bg, logo, sign] = await Promise.all([loadImg(BASE + "img/cert/bg.jpg"), optImg(BASE + "img/cert/logo.png"), optImg(BASE + "img/cert/sign.png"), fontsReady()]);
    const cv = document.createElement("canvas");
    cv.width = W * S; cv.height = H * S;
    const ctx = cv.getContext("2d");
    ctx.scale(S, S);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bg, 0, 0, W, H);
    drawEmblem(ctx, logo);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const CX = W / 2;
    const INK = "#1B1F4B", SUB = "#5B6386", BLUE = "#1D4ED8";

    // หัวเรื่อง
    ctx.font = `600 68px ${HEAD}`;
    ctx.fillStyle = grad(ctx, CX - 200, CX + 200, "#1E3A8A", "#0891B2");
    ctx.fillText("เกียรติบัตร", CX, 284);

    // ป้ายแคปซูล วิชา
    const pill = `คลังข้อสอบ ${examName(c)}`;
    ctx.font = `500 22px ${HEAD}`;
    const pw = ctx.measureText(pill).width + 56;
    roundRect(ctx, CX - pw / 2, 322, pw, 40, 20);
    ctx.fillStyle = grad(ctx, CX - pw / 2, CX + pw / 2, "#2563EB", "#14B8A6"); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.fillText(pill, CX, 343);

    // ให้ไว้เพื่อแสดงว่า + เส้นทองสองข้าง
    ctx.font = `400 25px ${BODY}`; ctx.fillStyle = SUB;
    const intro = "เกียรติบัตรฉบับนี้ให้ไว้เพื่อแสดงว่า";
    ctx.fillText(intro, CX, 402);
    const iw = ctx.measureText(intro).width / 2 + 18;
    ctx.strokeStyle = "#E3B341"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(CX - iw - 56, 404); ctx.lineTo(CX - iw, 404); ctx.moveTo(CX + iw, 404); ctx.lineTo(CX + iw + 56, 404); ctx.stroke();

    // ชื่อนักเรียน (จุดเด่นที่สุด)
    fitFont(ctx, 600, 58, HEAD, c.name, 900);
    ctx.fillStyle = INK; ctx.fillText(c.name, CX, 466);
    ctx.fillStyle = grad(ctx, CX - 320, CX + 320, "#60A5FA", "#2DD4BF");
    roundRect(ctx, CX - 320, 506, 640, 3.5, 1.75); ctx.fill();


    // วิชา
    fitFont(ctx, 600, 42, HEAD, `ผ่านเกณฑ์วิชา${subjName(c)}`, 900); ctx.fillStyle = BLUE;
    ctx.fillText(`ผ่านเกณฑ์วิชา${subjName(c)}`, CX, 563);
    const itext = "โดยทำคะแนนรวมทั้งวิชาได้ไม่ต่ำกว่าร้อยละ 75";
    ctx.font = `400 23px ${BODY}`; ctx.fillStyle = INK;
    let lines = wrap(ctx, itext, 960, 9);
    if (lines.length > 2) { ctx.font = `400 20px ${BODY}`; lines = wrap(ctx, itext, 1010, 2); }
    let y = 614;
    lines.forEach((l) => { ctx.fillText(l, CX, y); y += 35; });

    // คะแนน
    const sc = `คะแนนรวม ${c.percent}%${c.indicator_text ? `  ·  ${c.indicator_text}` : ""}`;
    ctx.font = `600 22px ${BODY}`;
    const sw = ctx.measureText(sc).width + 44;
    y += 10;
    roundRect(ctx, CX - sw / 2, y - 19, sw, 38, 19);
    ctx.fillStyle = "#ECFDF5"; ctx.fill(); ctx.strokeStyle = "#6EE7B7"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = "#047857"; ctx.fillText(sc, CX, y + 1);

    // วันที่ + ผู้ลงนาม
    ctx.font = `400 22px ${BODY}`; ctx.fillStyle = INK;
    ctx.fillText(`ให้ไว้ ณ วันที่ ${thaiDate(c.time)}`, CX, y + 50);
    const sy = 862;
    if (sign) {
      const k = Math.min(220 / sign.width, 94 / sign.height);
      ctx.drawImage(sign, CX - sign.width * k / 2 + 10, sy - 18 - sign.height * k, sign.width * k, sign.height * k);
    }
    ctx.strokeStyle = "#CBD5E1"; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(CX - 150, sy - 28); ctx.lineTo(CX + 150, sy - 28); ctx.stroke(); ctx.setLineDash([]);
    ctx.font = `600 23px ${BODY}`; ctx.fillStyle = INK; ctx.fillText(`(${SIGNER.name})`, CX, sy);
    ctx.font = `400 19px ${BODY}`; ctx.fillStyle = SUB; ctx.fillText(SIGNER.role, CX, sy + 32);
    return cv;
  }

  const fileName = (c) => `เกียรติบัตร วิชา${subjName(c)} ${c.name}.png`.replace(/[\\/:*?"<>|]/g, "-");

  function printCanvas(cv) {
    const url = cv.toDataURL("image/jpeg", 0.95);
    const fr = document.createElement("iframe");
    fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    document.body.append(fr);
    const d = fr.contentDocument;
    d.open();
    d.write(`<!doctype html><html><head><style>@page{size:A4 landscape;margin:0}html,body{margin:0}img{display:block;width:297mm;height:210mm;object-fit:contain}</style></head><body><img src="${url}"></body></html>`);
    d.close();
    const img = d.querySelector("img");
    const go = () => { fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(() => fr.remove(), 60000); };
    if (img.complete) setTimeout(go, 50); else img.onload = go;
  }

  // ---------- หน้าต่างดูเกียรติบัตร ----------
  const CSS = `.cert-ov{position:fixed;inset:0;z-index:300;background:rgba(10,20,50,.72);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;padding:16px;animation:certIn .2s ease}
@keyframes certIn{from{opacity:0}to{opacity:1}}
.cert-box{width:min(960px,100%);max-height:100%;display:flex;flex-direction:column;gap:12px;align-items:center}
.cert-img{width:100%;aspect-ratio:${W}/${H};border-radius:10px;box-shadow:0 18px 50px rgba(0,0,0,.45);background:#dbeafe center/cover no-repeat;object-fit:contain;max-height:calc(100vh - 120px)}
.cert-wait{width:100%;aspect-ratio:${W}/${H};border-radius:10px;background:rgba(255,255,255,.12);display:flex;align-items:center;justify-content:center;color:#fff;font-size:17px;max-height:calc(100vh - 120px)}
.cert-acts{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.cert-acts button{font:inherit;font-weight:600;font-size:16px;border:0;border-radius:12px;padding:11px 20px;cursor:pointer;background:#fff;color:#1D4ED8}
.cert-acts button.pri{background:linear-gradient(90deg,#2563EB,#14B8A6);color:#fff}
.cert-acts button:disabled{opacity:.5}`;
  function ensureCss() {
    if (document.getElementById("cert-css")) return;
    const st = document.createElement("style"); st.id = "cert-css"; st.textContent = CSS; document.head.append(st);
  }
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  function open(c) {
    ensureCss();
    const ov = el("div", "cert-ov"), box = el("div", "cert-box"), wait = el("div", "cert-wait", "กำลังสร้างเกียรติบัตร…");
    const acts = el("div", "cert-acts");
    const bSave = el("button", "pri", "⬇ บันทึกรูป"), bPrint = el("button", "", "🖨 พิมพ์"), bClose = el("button", "", "ปิด");
    bSave.disabled = bPrint.disabled = true;
    acts.append(bSave, bPrint, bClose); box.append(wait, acts); ov.append(box);
    ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "เกียรติบัตร");
    const close = () => { ov.remove(); document.removeEventListener("keydown", onKey); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    ov.addEventListener("click", (e) => { if (e.target === ov) close(); });
    bClose.onclick = close;
    document.body.append(ov);
    draw(c).then((cv) => {
      const img = el("img", "cert-img"); img.alt = `เกียรติบัตร ${c.name} วิชา${subjName(c)}`;
      cv.toBlob((blob) => {
        const url = URL.createObjectURL(blob);
        img.src = url; wait.replaceWith(img);
        bSave.disabled = bPrint.disabled = false;
        bSave.onclick = async () => {
          const f = new File([blob], fileName(c), { type: "image/png" });
          if (/Android|iPhone|iPad/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) {
            try { await navigator.share({ files: [f], title: "เกียรติบัตร" }); return; } catch (e) { if (e.name === "AbortError") return; }
          }
          const a = document.createElement("a"); a.href = url; a.download = fileName(c); document.body.append(a); a.click(); a.remove();
        };
        bPrint.onclick = () => printCanvas(cv);
      }, "image/png");
    }).catch((e) => { wait.textContent = "สร้างเกียรติบัตรไม่สำเร็จ: " + e.message; });
  }

  window.OnetCert = { open, draw, thaiDate };
})();
