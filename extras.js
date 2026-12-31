/* ลูกเล่นรอบเกม: บอสเปิดตัว · หน้าชนะแบบเปิดหีบสมบัติ · การ์ดสะสมปีศาจ (สไตล์ใน extras.css)
   ใช้ภาพปีศาจ/ตัวละครจาก HERO_ART ไม่มีไฟล์ภาพเพิ่ม หีบวาดด้วย SVG */
window.OnetX = (() => {
  "use strict";
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  // ชื่อและคำแนะนำตัวของปีศาจทั้ง 10 · c = สีประจำตัว
  const MONS = {
    slime: { n: "สไลม์เขียว", t: "ก้อนเมือกจอมหนึบ", d: "ตัวนุ่มแต่เด้งแรง ชอบแอบอยู่ตามพื้นหญ้า", c: "#43C61A" },
    skel: { n: "โครงกระดูกนักสำรวจ", t: "ผู้หลงทางร้อยปี", d: "ถือกระดูกเป็นอาวุธ ยังหาทางกลับบ้านไม่เจอ", c: "#1FA3A0" },
    mush: { n: "เห็ดหมวกฟ้า", t: "เจ้าป่าสปอร์พิษ", d: "โกรธง่ายเวลามีใครมาทักว่าน่ากิน", c: "#2C7BEA" },
    imp: { n: "ปีศาจสามง่าม", t: "ตัวป่วนแห่งเงามืด", d: "ชอบแกล้งคนที่ตอบโดยไม่อ่านโจทย์ให้จบ", c: "#9A4BE0" },
    bat: { n: "ค้างคาวตาเดียว", t: "สายลับแห่งราตรี", d: "ตาข้างเดียวแต่มองเห็นทุกคำตอบที่ผิด", c: "#E0243F" },
    golem: { n: "โกเลมหิน", t: "กำแพงมีชีวิต", d: "หัวใจเป็นแร่เรืองแสง บนหัวมีต้นอ่อนที่รักมาก", c: "#5F708C" },
    gob: { n: "อสูรส้มเขี้ยวโต", t: "นักเลงประจำถ้ำ", d: "เสียงดังที่สุดในหมู่ปีศาจ แต่กลัวคนขยัน", c: "#F0741D" },
    ghost: { n: "ผีพ่อมด", t: "จอมคาถาลอยลม", d: "เสกคาถาหลอกให้เลือกข้อที่ดูคล้ายกัน", c: "#2FA8D8" },
    boss: { n: "ราชาอสูรม่วง", t: "เจ้าแห่งปราสาทมืด", d: "สวมมงกุฎทอง สั่งการปีศาจทุกตัว", c: "#7B3FD0" },
    dragon: { n: "มังกรไฟ", t: "ผู้พิทักษ์ด่านสุดท้าย", d: "หางเป็นเปลวไฟ เฝ้าสมบัติของแต่ละวิชา", c: "#E2401B" },
  };
  const KEYS = Object.keys(MONS);
  // สีเข้ม/อ่อนของแต่ละตัว คำนวณเอง (color-mix ใช้ไม่ได้ในมือถือรุ่นเก่า)
  const mix = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * k + parseInt(b.slice(i, i + 2), 16) * (1 - k)).toString(16).padStart(2, "0")).join("");
  const tint = (key) => { const c = MONS[key].c; return `--c:${c};--cd:${mix(c, "#000000", .72)};--cl:${mix(c, "#ffffff", .47)};--cn:${mix(c, "#1a0a1e", .62)};--cf:${mix(c, "#ff7a2a", .55)}`; };
  /** ลูกน้องประจำด่าน: ชุดเดิมทุกครั้งตามรหัสชุดข้อสอบ (ชนะด่านนี้แล้วรู้ได้ว่าเคยปราบตัวไหน เล่นจากเครื่องไหนก็ตรงกัน) */
  function minions(setId, boss, n) {
    const l = KEYS.filter((k) => k !== boss && k !== "boss" && k !== "dragon"); let s = 7;
    for (const ch of String(setId)) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    for (let i = l.length - 1; i > 0; i--) { s = (s * 1103515245 + 12345) >>> 0; const j = (s >>> 8) % (i + 1); [l[i], l[j]] = [l[j], l[i]]; }
    return l.slice(0, Math.max(1, n));
  }
  /** จำนวนด่านย่อยตามจำนวนข้อ (กติกาเดียวกับ game.js) */
  const plan = (q) => { const bossHp = q >= 6 ? 3 : q >= 4 ? 2 : 1; return { bossHp, normal: Math.min(q - bossHp, 12) }; };

  /* ---------- เสียง (สังเคราะห์) ---------- */
  function noise(ac, t, dur, f0, f1, vol, type = "lowpass", q = 1) {
    const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .12); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f).connect(g).connect(ac.destination); s.start(t); return s;
  }
  function osc(ac, t, dur, f0, f1, vol, type = "sawtooth") {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.05, dur * .2)); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .02); return o;
  }
  const snd = (ac, fn) => { if (!ac) return; try { if (ac.state === "suspended") ac.resume(); fn(ac.currentTime + .02); } catch { /* ไม่มีเสียงก็เล่นต่อได้ */ } };

  /* ---------- บอสเปิดตัว (ราว 2.3 วินาที แตะเพื่อข้าม) ---------- */
  function bossIntro({ key, title, ac, hp }) {
    const M = MONS[key], A = window.HERO_ART;
    if (!M || !A || !A.MON[key]) return Promise.resolve(false);
    return new Promise((done) => {
      const Z = A.MON[key], ov = el("div", "bx" + (calm() ? " calm" : ""), `
        <div class="bx-rays"></div><div class="bx-fog"></div>
        <div class="bx-mon" style="aspect-ratio:${Z.w}/${Z.h}">${A.monSVG(key)}</div>
        <div class="bx-bar top"></div><div class="bx-bar bot"></div>
        <div class="bx-text"><span class="bx-tag">⚠️ บอสใหญ่ปรากฏตัว</span><b>${M.n}</b><span class="bx-sub">${M.t}</span></div>
        <div class="bx-flash"></div>`);
      ov.style.cssText = tint(key); ov.setAttribute("role", "status");
      if (!calm()) for (let i = 0; i < 22; i++) { const e = el("i", "bx-ember"); e.style.cssText = `left:${Math.random() * 100}%;animation-delay:${(-Math.random() * 2).toFixed(2)}s;animation-duration:${(1.3 + Math.random()).toFixed(2)}s;--x:${(Math.random() * 80 - 40).toFixed()}px;scale:${(.5 + Math.random()).toFixed(2)}`; ov.append(e); }
      const pose = (p) => ov.querySelectorAll(".mpose").forEach((g) => { g.style.display = g.classList.contains("mp-" + p) ? "" : "none"; });
      const live = []; let over = false;
      const end = () => { if (over) return; over = true; clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); removeEventListener("hashchange", end); document.removeEventListener("keydown", end); live.forEach((x) => { try { x.stop(); } catch { /* จบแล้ว */ } });
        ov.classList.add("out"); setTimeout(() => ov.remove(), 260); done(true); };
      const t1 = setTimeout(() => { if (over) return; pose("bite"); ov.classList.add("roar"); try { navigator.vibrate && navigator.vibrate([80, 40, 160]); } catch { /* */ } }, 620);
      const t2 = setTimeout(() => pose("idle"), 1650), t3 = setTimeout(end, 2300);
      ov.onclick = end; document.addEventListener("keydown", end); addEventListener("hashchange", end);
      document.body.append(ov);
      snd(ac, (t) => {
        live.push(osc(ac, t, .55, 46, 92, .16, "sine"), noise(ac, t, .5, 200, 900, .05)); // เสียงครืนก่อนโผล่
        const r = t + .6; live.push(osc(ac, r, 1.0, key === "bat" || key === "imp" || key === "ghost" ? 210 : 120, 48, .13), osc(ac, r, 1.05, key === "ghost" ? 170 : 88, 38, .11, "square"), noise(ac, r, 1.1, 1500, 180, .2, "bandpass", .8), osc(ac, r, .3, 150, 34, .3, "sine"));
      });
    });
  }

  /* ---------- หีบสมบัติ ---------- */
  const gem = (x, y, c, s) => `<path d="M${x} ${y - s}l${s} ${s * .8}-${s} ${s * 1.2}-${s}-${s * 1.2}z" fill="${c}" stroke="#2A1A12" stroke-width="3" stroke-linejoin="round"/><path d="M${x} ${y - s}l${s * .4} ${s * .8}-${s * .4} ${s * 1.2}z" fill="#fff" opacity=".45"/>`;
  const coin = (x, y, r = 15) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .82}" fill="#FFC928" stroke="#7A4300" stroke-width="3"/><ellipse cx="${x - 1}" cy="${y - 1.5}" rx="${r * .58}" ry="${r * .46}" fill="#FFE98A" stroke="#D98E00" stroke-width="2"/>`;
  const CHEST = `<svg viewBox="0 0 260 250" aria-hidden="true"><defs>
    <linearGradient id="cxw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B8652F"/><stop offset="1" stop-color="#7A3A17"/></linearGradient>
    <linearGradient id="cxg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE57A"/><stop offset=".5" stop-color="#FFBE1F"/><stop offset="1" stop-color="#D98300"/></linearGradient>
    <radialGradient id="cxl" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#FFF7C8"/><stop offset=".5" stop-color="#FFC93C"/><stop offset="1" stop-color="#8A4A00"/></radialGradient></defs>
    <ellipse cx="130" cy="236" rx="112" ry="12" fill="rgba(60,30,0,.25)"/>
    <g class="cx-in"><path d="M30 122V62Q30 22 70 22H190Q230 22 230 62V122Z" fill="#4A210D" stroke="#2A1206" stroke-width="6"/><path d="M44 122V66Q44 36 74 36H186Q216 36 216 66V122Z" fill="url(#cxl)"/><path d="M30 62Q30 22 70 22H190Q230 22 230 62" fill="none" stroke="url(#cxg)" stroke-width="13"/><path d="M30 62Q30 22 70 22H190Q230 22 230 62" fill="none" stroke="#2A1206" stroke-width="2" opacity=".35"/></g>
    <g class="cx-gold">${[[62, 122], [92, 114], [124, 108], [158, 112], [192, 120], [76, 126], [108, 124], [140, 122], [174, 126], [206, 128], [50, 130]].map(([x, y]) => coin(x, y)).join("")}${gem(112, 96, "#38C4FF", 15)}${gem(168, 98, "#FF4B7B", 13)}${gem(78, 104, "#5BDD5B", 11)}</g>
    <g class="cx-box"><path d="M26 124H234V214Q234 228 220 228H40Q26 228 26 214Z" fill="url(#cxw)" stroke="#2A1206" stroke-width="6"/><path d="M34 158H226M34 192H226" stroke="#5A2810" stroke-width="4"/><path d="M34 132H226" stroke="#E29A5C" stroke-width="4" opacity=".6"/>
      <path d="M46 124H74V228H46ZM186 124H214V228H186Z" fill="url(#cxg)" stroke="#2A1206" stroke-width="4"/><path d="M22 118H238V138H22Z" fill="url(#cxg)" stroke="#2A1206" stroke-width="5"/><g fill="#8A5200"><circle cx="60" cy="158" r="4"/><circle cx="60" cy="206" r="4"/><circle cx="200" cy="158" r="4"/><circle cx="200" cy="206" r="4"/></g></g>
    <g class="cx-lid"><path d="M26 122V84Q26 34 76 34H184Q234 34 234 84V122Z" fill="url(#cxw)" stroke="#2A1206" stroke-width="6"/><path d="M34 92H226M40 64H220" stroke="#5A2810" stroke-width="4"/><path d="M50 46H210" stroke="#E29A5C" stroke-width="5" opacity=".6" stroke-linecap="round"/><path d="M46 122V72Q48 46 62 38L80 34Q74 52 74 74V122ZM214 122V72Q212 46 198 38L180 34Q186 52 186 74V122Z" fill="url(#cxg)" stroke="#2A1206" stroke-width="4"/><path d="M22 104H238V124H22Z" fill="url(#cxg)" stroke="#2A1206" stroke-width="5"/></g>
    <g class="cx-lock"><path d="M108 100H152V140Q152 156 130 162Q108 156 108 140Z" fill="url(#cxg)" stroke="#2A1206" stroke-width="5"/><circle cx="130" cy="124" r="8" fill="#2A1206"/><path d="M126 126H134L137 146H123Z" fill="#2A1206"/></g></svg>`;
  function loot(heroId) {
    const box = el("div", "cx", `<div class="cx-rays"></div><div class="cx-hero"></div><div class="cx-chest">${CHEST}</div><div class="cx-fx"></div>`);
    if (window.HERO_ART) HERO_ART.live(box.querySelector(".cx-hero"), heroId);
    return box;
  }
  function shower(box, n) {
    const fx = box.querySelector(".cx-fx"), W = box.offsetWidth, c = box.querySelector(".cx-chest"), x0 = c.offsetLeft + c.offsetWidth / 2, y0 = c.offsetTop + c.offsetHeight * .45;
    for (let i = 0; i < n; i++) {
      const p = el("i", ["cx-coin", "cx-coin", "cx-star", "cx-gem"][i % 4]); p.style.left = x0 + "px"; p.style.top = y0 + "px"; if (i % 4 === 3) p.style.setProperty("--h", (i * 67) % 360);
      fx.append(p); const dx = (Math.random() - .5) * Math.min(W * .9, 460), up = 90 + Math.random() * 90, dn = 70 + Math.random() * 60, r = Math.random() * 720 - 360;
      p.animate([{ transform: "translate(-50%,-50%) scale(.3)", opacity: 1 }, { transform: `translate(${dx * .5}px,${-up}px) rotate(${r * .5}deg) scale(1)`, opacity: 1, offset: .42, easing: "ease-in" }, { transform: `translate(${dx}px,${dn}px) rotate(${r}deg) scale(.9)`, opacity: 0 }],
        { duration: 1100 + Math.random() * 700, delay: Math.random() * 260, easing: "cubic-bezier(.2,.8,.4,1)", fill: "both" }).finished.then(() => p.remove(), () => {});
    }
  }
  /** เปิดหีบ → ดาวเด้งทีละดวง → คะแนนวิ่งขึ้น → การ์ด · box = .g-end ที่มี .cx .g-stars .g-score · แตะเพื่อข้าม */
  async function openLoot(box, ac) {
    const cx = box.querySelector(".cx"), stars = [...box.querySelectorAll(".g-stars span")], nums = [...box.querySelectorAll(".g-score b")].map((b) => { const m = b.textContent.match(/^(\d+)(.*)$/); return { b, v: +m[1], u: m[2] }; });
    const cards = [...box.querySelectorAll(".mc")], all = () => { cx.classList.add("open"); stars.forEach((s) => s.classList.add("in")); nums.forEach((o) => { o.b.textContent = o.v + o.u; }); cards.forEach((c) => c.classList.add("in")); box.classList.add("shown"); };
    if (calm()) return all();
    let skip = false; const on = () => box.isConnected && !skip, tap = (e) => { if (e.target.closest("button")) return; skip = true; all(); };
    box.addEventListener("click", tap); nums.forEach((o) => { o.b.textContent = "0" + o.u; });
    await wait(450); if (!on()) return; cx.classList.add("shake"); snd(ac, (t) => [0, .16, .32].forEach((d) => osc(ac, t + d, .08, 170, 90, .1, "square")));
    await wait(560); if (!on()) return; cx.classList.remove("shake"); cx.classList.add("open"); shower(cx, innerWidth < 560 ? 26 : 38);
    snd(ac, (t) => { noise(ac, t, .5, 900, 5200, .05, "bandpass"); [523, 659, 784, 1047, 1319].forEach((f, i) => osc(ac, t + .05 + i * .07, .32, f, f, .05, "triangle")); });
    await wait(620); const gap = Math.max(110, Math.min(260, 1500 / stars.length)); let k = 0;
    for (const s of stars) { if (!on()) return; s.classList.add("in"); if (s.classList.contains("on")) { const f = 660 * Math.pow(1.0595, Math.min(k++, 12) * 2); snd(ac, (t) => { osc(ac, t, .2, f, f * 1.01, .06, "triangle"); osc(ac, t, .12, f * 2, f * 2, .025, "sine"); }); } await wait(gap); }
    const t0 = performance.now(); let lastT = 0;
    await new Promise((r) => { const step = (now) => { if (!on()) return r(); const p = Math.min(1, Math.max(0, now - t0) / 800), e = 1 - Math.pow(1 - p, 3); nums.forEach((o) => { o.b.textContent = Math.round(o.v * e) + o.u; }); if (now - lastT > 70 && p < 1) { lastT = now; snd(ac, (t) => osc(ac, t, .03, 1200, 1200, .02, "square")); } p < 1 ? requestAnimationFrame(step) : r(); }; requestAnimationFrame(step); });
    if (!on()) return;
    for (const c of cards) { if (!on()) return; c.classList.add("in"); snd(ac, (t) => { noise(ac, t, .18, 700, 3000, .05, "bandpass"); osc(ac, t + .1, .25, 880, 1320, .04, "triangle"); }); await wait(200); }
    box.classList.add("shown"); box.removeEventListener("click", tap);
  }

  /* ---------- การ์ดปีศาจ ---------- */
  /** rank: 0 = ยังไม่เจอ (เงาดำ) · 1 = ปราบแล้ว · 2 = การ์ดทอง (ชนะตอนเป็นบอส) */
  function card(key, rank, { isNew, tag = "div", hint } = {}) {
    const M = MONS[key], c = el(tag, `mc r${rank}${isNew ? " new" : ""}`); c.style.cssText = tint(key);
    c.innerHTML = `<span class="mc-in"><span class="mc-no">${KEYS.indexOf(key) + 1}</span><span class="mc-pic"><img src="img/ui/${key === "boss" ? "boss" : "mon_" + key}.webp?v=2" alt="" loading="lazy"></span><b>${rank ? M.n : "???"}</b><small>${rank === 2 ? "การ์ดทอง" : rank ? "ปราบแล้ว" : hint || "ยังไม่เจอ"}</small></span>${isNew ? `<em>${rank === 2 ? "ทองใหม่!" : "ใหม่!"}</em>` : ""}`;
    c.setAttribute("aria-label", rank ? `${M.n} ${rank === 2 ? "การ์ดทอง" : "ปราบแล้ว"}` : `การ์ดหมายเลข ${KEYS.indexOf(key) + 1} ยังไม่เจอ`);
    return c;
  }
  return { MONS, KEYS, tint, minions, plan, bossIntro, loot, openLoot, card, el };
})();
