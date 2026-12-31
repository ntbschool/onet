/* แผนที่หมู่เกาะ (หน้าเลือกชุดข้อสอบ) · 1 ชุด = 1 เกาะ ไม่มีเส้นทาง/ลำดับ เลือกเล่นเกาะไหนก่อนก็ได้
   ภาพ img/map/ ตัดจากชีต ChatGPT ด้วย tools/worldmap/cut.py (ของตกแต่ง) และ cut_isles.py (เกาะ)
   OnetMap.build({ sets, theme, mon(k), marks{setId:"1101…" 1=ถูก 0=ผิด เรียงตามข้อในชุด มีเฉพาะชุดที่ชนะบอสแล้ว}, fresh, onPick(k) }) */
window.OnetMap = (() => {
  "use strict";
  // ขนาดจริงของภาพ (กว้าง, สูง) — ให้ตรงกับที่ cut.py พิมพ์ออกมา
  const SIZE = { castle: [502, 695], oak: [200, 204], pine: [151, 210], pines: [206, 191], blossom: [185, 200], palm: [182, 213], rocks: [199, 146], arch: [174, 167], fall: [195, 184], peak: [212, 176], crystal: [152, 166],
    house: [203, 213], mill: [159, 215], tent: [225, 216], sign: [144, 193], chest: [171, 162], bush: [189, 159], shroom: [177, 168] };
  // เกาะแต่ละแบบ + ของประจำเกาะ [ชิ้นใหญ่ด้านหลัง, ชิ้นเล็กด้านหน้า] สลับไปเรื่อย ๆ ให้ไม่ซ้ำกัน
  const ISLE = {
    green: [["oak", "bush"], ["mill", "sign"], ["house", "bush"], ["fall", "rocks"], ["blossom", "bush"]],
    sand: [["palm", "chest"], ["tent", "rocks"], ["palm", "sign"]],
    snow: [["peak", "crystal"], ["pines", "rocks"], ["pine", "crystal"]],
    moss: [["shroom", "crystal"], ["arch", "shroom"], ["pines", "shroom"], ["fall", "bush"]],
    autumn: [["mill", "rocks"], ["house", "sign"], ["arch", "bush"], ["tent", "chest"]],
    lava: [["castle", "chest"]],
  };
  // ลำดับชนิดเกาะของแต่ละวิชา (ชุดสุดท้ายที่มังกรเฝ้าเป็นเกาะภูเขาไฟเสมอ) และสีทะเล
  const SEA = {
    math: { isles: ["green", "sand", "moss", "autumn", "snow"], c: ["#4FD0EE", "#1B8FD6"], w: ["#1468B4", "#2A9FDC", "#62E0DC"] }, science: { isles: ["moss", "green", "snow", "sand", "autumn"], c: ["#58DDCB", "#148FA8"], w: ["#0B7488", "#1FA9AE", "#74EBCB"] },
    technology: { isles: ["snow", "moss", "sand", "green"], c: ["#7FB6FF", "#3F63D8"], w: ["#2C4DB0", "#4C86E0", "#86D8F8"] }, thai: { isles: ["autumn", "green", "sand"], c: ["#62D3E8", "#2387C9"], w: ["#1566A6", "#2C9CCB", "#70E2D4"] },
    english: { isles: ["green", "autumn", "snow"], c: ["#6FD0F2", "#3A7FD6"], w: ["#2056AC", "#3C92DC", "#78DEEA"] },
  };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const src = (n) => `img/map/${n}.webp?v=1`;
  const glue = (s) => String(s).replace(/ตัวชี้วัด/g, "ตัว\u2060ชี้\u2060วัด"); // ไม่ให้ตัดคำกลาง
  const star = (on) => `<svg viewBox="0 0 24 24" class="${on ? "on" : ""}" aria-hidden="true"><path d="M12 2.2l3 6.3 6.9.9-5 4.8 1.2 6.9-6.1-3.4-6.1 3.4 1.2-6.9-5-4.8 6.9-.9z"/></svg>`;
  const right = (m) => String(m || "").split("1").length - 1;
  /** ดาว 1 ดวงต่อ 1 ข้อ: ทอง = ถูก, เทา = ผิดหรือยังไม่ได้ทำ · เกิน 6 ข้อแบ่งสองแถว */
  const starRow = (n, m) => `<span class="wm-stars${n > 10 ? " many" : ""}" style="--per:${n > 6 ? Math.ceil(n / 2) : n}" role="img" aria-label="ถูก ${right(m)} จาก ${n} ข้อ">${Array.from({ length: n }, (_, i) => star(String(m || "")[i] === "1")).join("")}</span>`;
  const rnd = (seed) => { let s = seed * 9301 + 49297; return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; };
  const prop = (nm, x, y, w, cls = "") => { const z = SIZE[nm], k = w / Math.max(z[0], z[1] * .92); return `<img class="${cls}" src="${src(nm)}" alt="" style="left:${x}%;bottom:${y}%;width:${(z[0] * k).toFixed(1)}%;transform:translateX(-50%)">`; };

  function build(o) {
    const n = o.sets.length, sea = SEA[o.theme] || SEA.math, marks = o.marks || {}, used = {};
    const root = el("section", "wmap"); root.setAttribute("aria-label", "หมู่เกาะข้อสอบ เลือกชุดไหนก่อนก็ได้");
    root.style.setProperty("--g1", sea.c[0]); root.style.setProperty("--g2", sea.c[1]);
    const deco = el("div", "wm-deco"); deco.setAttribute("aria-hidden", "true");
    const list = el("ul", "wm-list");
    const nodes = o.sets.map((t, k) => {
      const s = marks[t.id], last = k === n - 1, kind = last ? "lava" : sea.isles[k % sea.isles.length], u = used[kind] = (used[kind] || 0) + 1;
      const [big, small] = ISLE[kind][(u - 1) % ISLE[kind].length], flip = k % 2;
      const li = el("li"), b = el("button", `wm-node${s ? " done" : ""}${o.fresh === t.id && s ? " fresh" : ""}`);
      b.type = "button"; b.style.setProperty("--dl", `${-(k * 1.7) % 6}s`);
      b.setAttribute("aria-label", `${t.title} ${t.count} ข้อ ${s ? `ชนะบอสแล้ว ถูก ${right(s)} ข้อ` : "ยังไม่ได้เล่น"}`);
      const isle = el("span", "wm-isle", `<i class="wm-foam"></i><span class="wm-land"><img class="wm-base" src="${src("isle_" + kind)}" alt="">${prop(big, flip ? 74 : 26, 52, big === "castle" ? 47 : 36)}${prop(small, flip ? 20 : 80, 30, 19)}</span>`);
      const land = isle.lastChild; land.append(o.mon(k));
      if (s) land.append(Object.assign(el("img", "wm-flag"), { src: src("flag"), alt: "" }));
      const lab = el("span", "wm-label"); lab.append(Object.assign(el("span", "wm-name"), { textContent: glue(t.title) }), el("span", "wm-sub", starRow(t.count, s)));
      b.append(isle, lab); b.onclick = () => o.onPick(k);
      li.append(b); list.append(li); return b;
    });
    root.append(deco, list);

    let W0 = 0;
    function place() {
      const W = Math.round(root.clientWidth); if (!W || W === W0) return; W0 = W;
      const small = W < 540, per = Math.min(n, small ? 2 : W < 780 ? 3 : 4), cell = W / per, iw = Math.min(cell * (small ? 1.02 : .98), 290), r = rnd(n * 7 + 3);
      root.style.setProperty("--iw", iw + "px"); root.style.setProperty("--lw", Math.min(204, cell - 12) + "px");
      const RH = iw * .84 + 118, y0 = iw * .16 + 14, step = small ? 58 : 46;
      // แบ่งแถวให้จำนวนใกล้เคียงกัน (5 เกาะ = 3+2) · แถวที่จำนวนไม่เท่าแถวบนเว้นระยะเพิ่ม ป้ายแถวบนจะได้ไม่บังเกาะ
      const rows = Math.ceil(n / per), pos = [], isles = []; let H = 0, ry = y0, prev = 0;
      for (let q = 0, left = n; q < rows; q++) { const m = Math.ceil(left / (rows - q)); if (q) ry += RH + (m !== prev ? step + 10 : 0); for (let c = 0; c < m; c++) pos.push({ c, m, y: ry }); left -= m; prev = m; }
      nodes.forEach((b, k) => { // กระจายแบบหมู่เกาะ: คอลัมน์เว้นคอลัมน์เลื่อนลง แถวสุดท้ายที่ไม่เต็มจัดให้อยู่กลาง
        const { c, m, y: top } = pos[k], x = (W - m * cell) / 2 + cell * (c + .5) + (small ? 0 : (r() - .5) * 12);
        const y = top + (c % 2 ? step : 0) + (small ? 0 : r() * 12);
        isles.push({ x, y: y + iw * .47, rx: iw * .5, ry: iw * .36 }); b.style.left = x + "px"; b.style.top = y + "px"; H = Math.max(H, y + iw * .84 + 128);
      });
      root.style.height = H + "px";
      let w1 = "", w2 = ""; for (let i = 0; i < W * H / 9000; i++) { const x = r() * W, y = r() * H, z = 8 + r() * 12, p = `M${x.toFixed()} ${y.toFixed()}q${z / 2} ${-z / 2} ${z} 0t${z} 0`; i % 2 ? w1 += p : w2 += p; }
      let blob = ""; for (let i = 0; i < H / 80; i++) blob += `<ellipse cx="${(r() * W).toFixed()}" cy="${(r() * H).toFixed()}" rx="${(70 + r() * 130).toFixed()}" ry="${(24 + r() * 36).toFixed()}" fill="${i % 2 ? "#fff" : "#0A4E9A"}" opacity="${i % 2 ? .13 : .1}"/>`;
      let h = `<svg class="wm-sea" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${blob}<g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path class="wv" d="${w1}"/><path class="wv b" d="${w2}"/></g></svg>`;
      const clouds = Math.max(1, Math.round(H / 700));
      for (let i = 0; i < clouds; i++) h += `<img class="wm-cloud" src="${src("cloud")}" alt="" style="top:${(H * (i + .1) / clouds - 30).toFixed()}px;width:${small ? 90 : 140}px;animation-duration:${60 + i * 17}s;animation-delay:${-18 - i * 23}s">`;
      deco.innerHTML = h;
      root.classList.toggle("water", !!window.OnetSea && OnetSea.show(root, W, H, isles, sea.w)); // ใช้น้ำจริงได้ → ซ่อนลายคลื่นวาด
    }
    new ResizeObserver(place).observe(root);
    root.place = place; // เรียกทันทีหลังใส่ลงหน้า ไม่ต้องรอ ResizeObserver
    return root;
  }
  return { build, starRow, right, glue };
})();
