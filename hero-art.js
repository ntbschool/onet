/* ตัวละครจากภาพที่ครูสร้าง (ตัดเป็นชิ้นส่วนใน img/hero/) — ประกอบเป็น SVG ให้ขยับแยกส่วนได้
   พิกัดทุกตัวอยู่ใน viewBox 0 0 400 520 · พื้นอยู่ที่ y=510 · ตัวละครหันขวา
   p: [ชื่อไฟล์ชิ้นส่วน, x, y, กว้าง, สูง, กลับซ้ายขวา] · o: จุดหมุน [x, y] */
window.HERO_ART = (() => {
  const A = {
    knight: {
      legB: ["leg1", 116, 353, 103, 157], legF: ["leg2", 196, 353, 100, 157],
      torso: ["torso", 125, 241, 145, 154],
      armB: [["arm", 108, 271, 72, 138]],
      head: ["head", 35, 30, 245, 246],
      armF: [["swordarm", 218, 96, 125, 265]],
      backArmFront: true,
      o: { legB: [156, 358], legF: [236, 358], armB: [153, 283], armF: [243, 286], head: [200, 258], bob: [200, 510] },
    },
    lady: {
      legB: ["leg1", 122, 360, 113, 150], legF: ["leg2", 186, 361, 118, 149],
      armB: [["arm", 62, 222, 103, 133]],
      torso: ["torso", 130, 212, 132, 168],
      head: ["head", 70, 20, 246, 217],
      armF: [["arm", 226, 222, 103, 133, true], ["swordhand", 250, 158, 113, 242]],
      o: { legB: [180, 368], legF: [245, 368], armB: [145, 235], armF: [250, 235], head: [196, 225], bob: [200, 510] },
    },
    ninja: {
      legB: ["leg1", 118, 349, 124, 161], legF: ["leg2", 190, 351, 109, 159],
      armB: [["arm", 38, 207, 127, 148]],
      torso: ["torso", 118, 198, 152, 178],
      head: ["head", 60, 18, 264, 198],
      armF: [["arm", 226, 207, 127, 148, true], ["swordhand", 282, 135, 93, 245]],
      o: { legB: [180, 358], legF: [245, 358], armB: [140, 222], armF: [252, 222], head: [195, 212], bob: [200, 510] },
    },
  };
  const img = (id, [n, x, y, w, h, flip]) =>
    `<image href="img/hero/${id}_${n}.png?v=2" x="${x}" y="${y}" width="${w}" height="${h}"${flip ? ` transform="matrix(-1 0 0 1 ${2 * x + w} 0)"` : ""}/>`;
  const org = ([x, y]) => ` style="transform-origin:${x}px ${y}px"`;
  /* ตัวละครแบบรูปท่าทางทั้งตัว (สลับรูปตามจังหวะเกม) · ทุกท่าจัดเท้าและลำตัวตรงกันแล้ว */
  const POSES = {
    knight: { w: 240, h: 251, ax: 125, v: 3 },
    ninja: { w: 242, h: 248, ax: 131, v: 3 },
    lady: { w: 233, h: 250, ax: 120, v: 3 },
    thai: { w: 248, h: 253, ax: 125, v: 3 },
    astro: { w: 288, h: 300, ax: 144, v: 1 },
  };
  const POSE_NAMES = ["idle", "walk1", "walk2", "windup", "slash", "hurt"];
  /* ท่าเคลื่อนไหวแบบแถบภาพหลายเฟรม · พิกัดอยู่ในหน่วยเดียวกับ POSES · layers แต่ละชั้นแสดงเมื่อท่า (poses) ตรงกับจังหวะเกม
     knight (AutoSprite 2026-12-20): idle วนตลอด (ใช้ตอนโดนตีด้วย) · strike ตอน windup→slash · ขยาย 1.12 เท่าจากเท้า
       ท่าเดินยังใช้ภาพเดิม (oldWalk: walk0=ภาพยืนเดิม, walk1, walk2) ขนาด oldScale
     astro (ChatGPT 2026-12-20): ทุกท่าเป็นแถบภาพ ปรับขนาดหัวให้เท่ากันทุกเฟรม พื้น y=300 แกนกลาง x=144
     knight, ninja, lady (ภาพจาก ChatGPT 2026-12-27): tools/hero2d/ cut.py → heads.py → strips.py · lunge = ระยะพุ่งเข้าหามอนสเตอร์ตอนฟัน (เท่าของความกว้างตัว)
     thai (โมเดล 3D Blender 2026-12-27): tools/hero3d/thai3.py เรนเดอร์ → pack.py รวมเป็นตาราง (cols) และบอกพิกัด · still = ภาพนิ่งแยกไว้หน้าแรก · smooth = ไม่ใช้การขยับตัวจาก CSS ซ้อน */
  const ANIM = {
    knight: { v: 2, ext: "webp", still: true, smooth: true, lunge: 0, layers: {
      idle: { n: 6, cols: 3, fps: 5, loop: true, x: 2.4, y: -5.9, w: 218.82, h: 257.06, poses: ["idle"] },
      walk: { n: 8, cols: 4, fps: 11, loop: true, x: 6.5, y: -12.9, w: 205.88, h: 264.71, poses: ["walk0", "walk1", "walk2"] },
      strike: { n: 6, cols: 3, fps: 7, loop: false, x: -13.5, y: -12.4, w: 352.35, h: 263.53, poses: ["windup", "slash"] },
      hurt: { n: 4, cols: 4, fps: 6, loop: false, x: -51.8, y: -0.6, w: 253.53, h: 251.76, poses: ["hurt"] } } },
    lady: { v: 1, ext: "webp", still: true, smooth: true, lunge: 0, layers: {
      idle: { n: 6, cols: 3, fps: 5, loop: true, x: -1.8, y: 3.5, w: 220.59, h: 246.47, poses: ["idle"] },
      walk: { n: 8, cols: 4, fps: 11, loop: true, x: -2.9, y: -8.2, w: 212.35, h: 258.24, poses: ["walk0", "walk1", "walk2"] },
      strike: { n: 6, cols: 3, fps: 7, loop: false, x: -18.2, y: -15.3, w: 352.94, h: 265.29, poses: ["windup", "slash"] },
      hurt: { n: 4, cols: 4, fps: 6, loop: false, x: -63.5, y: 5.9, w: 268.24, h: 244.12, poses: ["hurt"] } } },
    astro: { v: 1, layers: {
      idle: { n: 6, fps: 5, loop: true, x: 54, y: -18, w: 174, h: 318, poses: ["idle"] },
      walk: { n: 8, fps: 10, loop: true, x: 39, y: -10, w: 189, h: 310, poses: ["walk0", "walk1", "walk2"] },
      strike: { n: 6, fps: 8, loop: false, x: 5, y: -13, w: 345, h: 313, poses: ["windup", "slash"] },
      hurt: { n: 1, fps: 1, loop: false, x: 27, y: 2, w: 234, h: 298, poses: ["hurt"] } } },
    ninja: { v: 1, ext: "webp", still: true, smooth: true, lunge: 0, layers: {
      idle: { n: 6, cols: 3, fps: 5, loop: true, x: 11.8, y: -5.3, w: 219.41, h: 253.53, poses: ["idle"] },
      walk: { n: 8, cols: 4, fps: 11, loop: true, x: 17.6, y: -15.3, w: 208.24, h: 263.53, poses: ["walk0", "walk1", "walk2"] },
      strike: { n: 6, cols: 3, fps: 7, loop: false, x: -21.2, y: -8.8, w: 361.18, h: 257.06, poses: ["windup", "slash"] },
      hurt: { n: 4, cols: 4, fps: 6, loop: false, x: -25.9, y: 0.6, w: 232.35, h: 247.65, poses: ["hurt"] } } },
    thai: { v: 1, ext: "webp", still: true, smooth: true, lunge: .18, layers: {
      idle: { n: 20, cols: 5, fps: 9, loop: true, x: 36.6, y: -25.5, w: 173.7, h: 280.6, poses: ["idle"] },
      walk: { n: 16, cols: 4, fps: 20, loop: true, x: 37.8, y: -33.9, w: 165.4, h: 290.7, poses: ["walk0", "walk1", "walk2"] },
      strike: { n: 22, cols: 6, fps: 20, loop: false, x: 28.9, y: -26.1, w: 257.3, h: 281.2, poses: ["windup", "slash"] },
      hurt: { n: 10, cols: 5, fps: 14, loop: false, x: 8.0, y: -20.1, w: 191.6, h: 274.0, poses: ["hurt"] } } },
  };
  const animPoses = (id) => ANIM[id] ? Object.values(ANIM[id].layers).flatMap((l) => l.poses) : [];
  let clipN = 0;
  function animLayer(id, name, A) {
    const c = `hc${++clipN}`;
    return `<g class="pose hero-anim ${A.poses.map((p) => "p-" + p).join(" ")}" data-n="${A.n}" data-fps="${A.fps}" data-loop="${A.loop ? 1 : 0}" data-x="${A.x}" data-w="${A.w}"${A.cols ? ` data-cols="${A.cols}" data-y="${A.y}" data-h="${A.h}"` : ""}${A.poses.includes("idle") ? "" : ' style="display:none"'}>
<clipPath id="${c}"><rect x="${A.x}" y="${A.y}" width="${A.w}" height="${A.h}"/></clipPath>
<image clip-path="url(#${c})" href="img/hero/${id}_a_${name}.${ANIM[id].ext || "png"}?v=${ANIM[id].v}" x="${A.x}" y="${A.y}" width="${A.w * (A.cols || A.n)}" height="${A.h * (A.cols ? Math.ceil(A.n / A.cols) : 1)}" preserveAspectRatio="none"/></g>`;
  }
  // ตัวเดินเฟรม: กลุ่มที่มองเห็นเริ่มนับเวลาเมื่อปรากฏ · ซ่อนแล้วรีเซ็ต
  function tick(now) {
    document.querySelectorAll(".hero-anim").forEach((g) => {
      if (g.style.display === "none") { g._t0 = 0; return; }
      if (!g._t0) g._t0 = now;
      const seq = g._seq || (g._seq = (g.dataset.seq || "").split(",").filter(Boolean).map(Number)); // ลำดับเฟรมเอง เช่น หายใจเข้าออกแล้วค่อยกระพริบตา
      const n = seq.length || +g.dataset.n, f = Math.floor((now - g._t0) / 1000 * +g.dataset.fps) + (+g.dataset.phase || 0);
      const i = g.dataset.loop === "1" ? f % n : Math.min(f, n - 1), k = seq.length ? seq[i] : i;
      if (g._k !== k) {
        g._k = k; const c = +g.dataset.cols, im = g.lastElementChild;
        im.setAttribute("x", +g.dataset.x - (c ? k % c : k) * +g.dataset.w);
        if (c) im.setAttribute("y", +g.dataset.y - Math.floor(k / c) * +g.dataset.h); // แถบภาพแบบตารางหลายแถว
      }
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  function posedSVG(id) {
    const P = POSES[id];
    return `<svg class="hero-svg posed${ANIM[id] && ANIM[id].smooth ? " smooth" : ""}" viewBox="0 0 ${P.w} ${P.h}"${ANIM[id] && ANIM[id].lunge != null ? ` data-lunge="${ANIM[id].lunge}"` : ""} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
<ellipse cx="${P.ax}" cy="${P.h - 4}" rx="${P.w * .26}" ry="6" fill="rgba(0,0,0,.22)"/>
<g class="bob" style="transform-origin:${P.ax}px ${P.h}px">${POSE_NAMES.filter((n) => !animPoses(id).includes(n))
  .map((n) => { const k = (ANIM[id] && ANIM[id].oldScale) || 1;
    return `<image class="pose p-${n}" href="img/hero/${id}_p_${n}.png?v=${P.v}" x="${P.ax - P.ax * k}" y="${P.h - P.h * k}" width="${P.w * k}" height="${P.h * k}"${n === "idle" ? "" : ' style="display:none"'}/>`; }).join("")}${
  ANIM[id] && ANIM[id].oldWalk ? (() => { const k = ANIM[id].oldScale || 1; // ท่ายืนเดิมไว้เป็นก้าวที่ 3 ตอนเดิน (walk0) ไม่ให้สลับลายเส้นระหว่างเดิน
    return `<image class="pose p-walk0" href="img/hero/${id}_p_idle.png?v=${P.v}" x="${P.ax - P.ax * k}" y="${P.h - P.h * k}" width="${P.w * k}" height="${P.h * k}" style="display:none"/>`; })() : ""}${
  ANIM[id] ? Object.entries(ANIM[id].layers).map(([name, A]) => animLayer(id, name, A)).join("") : ""}</g></svg>`;
  }
  function svg(id) {
    if (POSES[id]) return posedSVG(id);
    const a = A[id];
    if (!a) return null;
    const armB = `<g class="arm-b"${org(a.o.armB)}>${a.armB.map((p) => img(id, p)).join("")}</g>`;
    return `<svg class="hero-svg art" viewBox="0 0 400 520" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
<ellipse cx="200" cy="510" rx="95" ry="12" fill="rgba(0,0,0,.22)"/>
<g class="bob"${org(a.o.bob)}>
 <g class="leg leg-b"${org(a.o.legB)}>${img(id, a.legB)}</g>
 ${a.backArmFront ? "" : armB}
 <g class="leg leg-f"${org(a.o.legF)}>${img(id, a.legF)}</g>
 <g class="torso">${img(id, a.torso)}</g>
 ${a.backArmFront ? armB : ""}
 <g class="head"${org(a.o.head)}>${img(id, a.head)}</g>
 <g class="arm"${org(a.o.armF)}>${a.armF.map((p) => img(id, p)).join("")}</g>
</g></svg>`;
  }
  /* สัตว์ประหลาด 3 ท่า (หันซ้าย) */
  const MON = {
    slime: { w: 232, h: 165, ax: 110 }, bat: { w: 253, h: 164, ax: 127, fly: true },
    mush: { w: 211, h: 231, ax: 103 }, gob: { w: 225, h: 222, ax: 119 },
    boss: { w: 337, h: 331, ax: 159, file: "boss" },
  };
  const MON_POSES = ["idle", "bite", "hurt"];
  /* ปีศาจแบบเคลื่อนไหวหลายเฟรม (ภาพจาก ChatGPT 2026-12-28): tools/mon2d/ cut.py → strips.py บอกพิกัด · หันซ้าย
     tip = ปลายอาวุธ/ไฟเลยขอบซ้ายของตัวไปกี่เท่าของความกว้าง (ใช้คำนวณระยะเข้าหาตัวละคร) */
  const BREATH = "0,1,2,1,0,3", MV = 1;
  const MON_ANIM = {
    slime: { idle: { n: 4, cols: 2, fps: 5, x: -2, y: -62, w: 312, h: 283, seq: BREATH }, bite: { n: 4, cols: 2, fps: 5.5, x: -60, y: -35, w: 413, h: 256 }, hurt: { n: 4, cols: 2, fps: 4, x: -44, y: -77, w: 380, h: 298 } },
    bat: { idle: { n: 4, cols: 2, fps: 8, x: -2, y: 29, w: 372, h: 213, seq: "0,1,2,1,0,1,2,3" }, bite: { n: 4, cols: 2, fps: 5.5, x: 6, y: 22, w: 363, h: 237 }, hurt: { n: 4, cols: 2, fps: 4, x: 7, y: -19, w: 381, h: 261 } },
    mush: { idle: { n: 4, cols: 2, fps: 5, x: -6, y: -32, w: 298, h: 311, seq: BREATH }, bite: { n: 4, cols: 2, fps: 5.5, x: -5, y: -16, w: 320, h: 297 }, hurt: { n: 4, cols: 2, fps: 4, x: -33, y: -52, w: 341, h: 331 } },
    gob: { idle: { n: 4, cols: 2, fps: 5, x: -17, y: -30, w: 324, h: 312, seq: BREATH }, bite: { n: 4, cols: 2, fps: 5.5, x: -20, y: -12, w: 355, h: 336 }, hurt: { n: 4, cols: 2, fps: 4, x: -40, y: -64, w: 350, h: 346 } },
    boss: { idle: { n: 4, cols: 2, fps: 5, x: -20, y: -21, w: 357, h: 335, seq: BREATH }, bite: { n: 4, cols: 2, fps: 5.5, x: -59, y: -8, w: 392, h: 322 }, hurt: { n: 4, cols: 2, fps: 4, x: -32, y: 7, w: 359, h: 307 } },
    imp: { idle: { n: 4, cols: 2, fps: 5, x: -24, y: -13, w: 415, h: 311, seq: BREATH }, bite: { n: 4, cols: 2, fps: 5.5, x: -66, y: 3, w: 406, h: 295 }, hurt: { n: 4, cols: 2, fps: 4, x: -9, y: -16, w: 402, h: 314 } },
    skel: { idle: { n: 4, cols: 2, fps: 5, x: -20, y: -2, w: 343, h: 314, seq: BREATH }, bite: { n: 4, cols: 2, fps: 5.5, x: -123, y: 9, w: 429, h: 303 }, hurt: { n: 4, cols: 2, fps: 4, x: -18, y: -39, w: 367, h: 351 } },
    golem: { idle: { n: 4, cols: 2, fps: 4, x: -10, y: -31, w: 347, h: 325, seq: BREATH }, bite: { n: 4, cols: 2, fps: 5.5, x: -87, y: -9, w: 402, h: 303 }, hurt: { n: 4, cols: 2, fps: 4, x: -13, y: -27, w: 361, h: 321 } },
    ghost: { idle: { n: 4, cols: 2, fps: 5, x: -3, y: -14, w: 339, h: 326, seq: BREATH }, bite: { n: 4, cols: 2, fps: 5.5, x: -60, y: 2, w: 394, h: 308 }, hurt: { n: 4, cols: 2, fps: 4, x: 1, y: -24, w: 331, h: 351 } },
    dragon: { idle: { n: 6, cols: 3, fps: 5, x: -51, y: -33, w: 500, h: 460 }, bite: { n: 4, cols: 2, fps: 5.5, x: -175, y: -20, w: 621, h: 447 }, hurt: { n: 2, cols: 2, fps: 2.5, x: 10, y: -13, w: 447, h: 440 } },
  };
  Object.assign(MON, { slime: { w: 308, h: 219, ax: 154, tip: .19 }, bat: { w: 368, h: 239, ax: 184, tip: -.08, fly: true }, mush: { w: 271, h: 277, ax: 135, tip: -.05 }, gob: { w: 294, h: 280, ax: 146, tip: .06 }, boss: { w: 335, h: 312, ax: 167, tip: .17 },  imp: { w: 316, h: 296, ax: 158, tip: .2 }, skel: { w: 288, h: 310, ax: 144, tip: .42 }, golem: { w: 331, h: 292, ax: 165, tip: .26 },
    ghost: { w: 330, h: 308, ax: 164, tip: .18, fly: true }, dragon: { w: 433, h: 425, ax: 190, tip: .4 } });
  const monFile = (key, p) => MON_ANIM[key] ? `img/hero/mon_${key}_a_${p}.webp?v=${MV}` : `img/hero/${MON[key].file || "mon_" + key}_${p}.png?v=3`;
  function monFrames(key, p) {
    const A = MON_ANIM[key][p], c = `hc${++clipN}`;
    return `<g class="mpose mp-${p} hero-anim" data-n="${A.n}" data-fps="${A.fps}" data-loop="${p === "idle" ? 1 : 0}" data-x="${A.x}" data-y="${A.y}" data-w="${A.w}" data-h="${A.h}" data-cols="${A.cols}"${A.seq ? ` data-seq="${A.seq}"` : ""}${p === "idle" ? "" : ' style="display:none"'}>
<clipPath id="${c}"><rect x="${A.x}" y="${A.y}" width="${A.w}" height="${A.h}"/></clipPath>
<image clip-path="url(#${c})" href="${monFile(key, p)}" x="${A.x}" y="${A.y}" width="${A.w * A.cols}" height="${A.h * Math.ceil(A.n / A.cols)}" preserveAspectRatio="none"/></g>`;
  }
  /** โหลดภาพปีศาจตัวถัดไปไว้ก่อน จะได้ไม่กระพริบตอนเปลี่ยนท่า */
  const preloaded = [];
  const monPreload = (key) => MON_POSES.forEach((p) => { const src = monFile(key, p); if (preloaded.some((i) => i._s === src)) return; const i = new Image(); i._s = src; i.src = src; preloaded.push(i); });
  function monSVG(key) {
    const M = MON[key], f = M.file || "mon_" + key;
    return `<svg class="mon-svg" viewBox="0 0 ${M.w} ${M.h}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
<ellipse cx="${M.ax}" cy="${M.h - 3}" rx="${M.w * .3}" ry="${Math.max(4, M.h * .03)}" fill="rgba(0,0,0,.22)"/>
<g class="m-body${MON_ANIM[key] ? " m-smooth" : ""}${M.fly ? " m-fly" : ""}" style="transform-origin:${M.ax}px ${M.h}px">${MON_POSES.map((n) => MON_ANIM[key] ? monFrames(key, n) : `<image class="mpose mp-${n}" href="img/hero/${f}_${n}.png?v=3" width="${M.w}" height="${M.h}"${n === "idle" ? "" : ' style="display:none"'}/>`).join("")}</g></svg>`;
  }
  function stillSVG(id) {
    const P = POSES[id], A = ANIM[id].layers.idle;
    return `<svg class="hero-svg posed" viewBox="0 0 ${P.w} ${P.h}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
<ellipse cx="${P.ax}" cy="${P.h - 4}" rx="${P.w * .26}" ry="6" fill="rgba(0,0,0,.22)"/>
<g class="bob" style="transform-origin:${P.ax}px ${P.h}px"><image href="img/hero/${id}_a_still.webp?v=${ANIM[id].v}" x="${A.x}" y="${A.y}" width="${A.w}" height="${A.h}" preserveAspectRatio="none"/></g></svg>`;
  }
  /** ท่ายืนอย่างเดียว: ตัดท่าที่ซ่อนอยู่ออก เบราว์เซอร์จะได้ไม่โหลดภาพที่ไม่ใช้ */
  const idleOnly = (id) => (svg(id) || "").replace(/<image[^>]*display:none"\/>/g, "").replace(/<g class="pose[^>]*display:none">[\s\S]*?<\/g>/g, "");
  const still = (id) => ANIM[id] && ANIM[id].still ? stillSVG(id) : idleOnly(id);
  /** ท่ายืนแบบขยับ (หายใจ กะพริบตา) · phase = เริ่มที่เฟรมไหน ให้แต่ละตัวกะพริบตาไม่พร้อมกัน */
  const idle = (id, phase = 0) => idleOnly(id).replace('data-loop="1"', `data-loop="1" data-phase="${phase}"`);
  /** ใส่ภาพนิ่ง (เล็ก) ก่อน พอแถบภาพโหลดเสร็จค่อยเปลี่ยนเป็นแบบขยับ — เน็ตช้าก็เห็นตัวละครทันที */
  function live(box, id, phase = 0) {
    box.innerHTML = still(id);
    if (!(ANIM[id] && ANIM[id].still)) { box.innerHTML = idle(id, phase); return box; }
    const html = idle(id, phase), im = new Image();
    im.src = html.match(/href="([^"]+)"/)[1];
    im.decode().then(() => { box.innerHTML = html; }).catch(() => {});
    return box;
  }
  /** ปีศาจบนป้ายวิชา: box มีภาพนิ่งอยู่แล้ว พอแถบภาพท่ายืนโหลดเสร็จค่อยเปลี่ยนเป็นแบบขยับ (โหลดเฉพาะท่ายืน) */
  function monLive(box, key, phase = 0) {
    const M = MON[key], im = new Image();
    const load = () => { im.src = monFile(key, "idle"); return im.decode(); };
    // รอจนป้ายใกล้เข้าจอค่อยโหลด วิชาที่มีหลายด่านจะได้ไม่โหลดพร้อมกันหมด
    new Promise((ok) => {
      if (!window.IntersectionObserver) return ok();
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); ok(); } }, { rootMargin: "200px" });
      io.observe(box);
    }).then(load).then(() => {
      box.innerHTML = `<svg viewBox="0 0 ${M.w} ${M.h}" preserveAspectRatio="${box.dataset.par || "xMaxYMax"} meet" aria-hidden="true">${monFrames(key, "idle").replace('data-loop="1"', `data-loop="1" data-phase="${phase}"`)}</svg>`;
      if (M.fly) box.classList.add("fly");
    }).catch(() => {});
    return box;
  }
  return { svg, still, idle, live, monLive, ids: Object.keys(A), A, monSVG, monPreload, monKeys: ["imp", "slime", "skel", "bat", "golem", "mush", "ghost", "gob"], bossKeys: ["dragon", "boss"], MON, MON_ANIM, monFile, ANIM, POSES };
})();
