/* โหมดเกม: ตอบถูก = ฟันสัตว์ประหลาด · ตอบผิด = โดนกัด · หัวใจ 3 ดวง · ด่านสุดท้ายเป็นบอส
   ตัวละครและฉากวาดเป็น SVG ในไฟล์นี้ทั้งหมด (ไม่ใช้รูปจากภายนอก) */
(() => {
  "use strict";

  /* ---------------- ตัวละคร ---------------- */
  const HEROES = [
    { id: "knight", name: "อัศวินฟ้า", tag: "ใจกล้า ไม่กลัวโจทย์ยาก",
      c: { body: "#3A6FD8", sleeve: "#2F5BB7", pants: "#34495E", boot: "#22313F", skin: "#FFD3B0",
        hat: '<path d="M31 40a21 21 0 0 1 42 0z" fill="#C7CCD6"/><rect x="30" y="35" width="44" height="6" rx="3" fill="#A7AEBB"/><path class="plume" d="M50 20q-8-14 6-16q-3 8 5 13z" fill="#FF3B30"/>',
        chest: '<path d="M51 66v30M42 78h18" stroke="#FFD60A" stroke-width="3" stroke-linecap="round"/>' } },
    { id: "ninja", name: "นินจาเงา", tag: "ว่องไว คิดเร็ว",
      c: { body: "#2C2C3A", sleeve: "#23232F", pants: "#23232F", boot: "#111116", skin: "#FFD3B0",
        back: '<path class="tail" d="M33 32q-14 0-22 8M33 35q-12 6-17 15" stroke="#FF3B30" stroke-width="4" fill="none" stroke-linecap="round"/>',
        hat: '<path d="M30 42a22 22 0 0 1 44 0z" fill="#2C2C3A"/><rect x="30" y="29" width="44" height="6" rx="3" fill="#FF3B30"/>',
        front: '<path d="M33 46h40v4a20 20 0 0 1-40 0z" fill="#2C2C3A"/>',
        chest: '<path d="M35 72l32 12" stroke="#FF3B30" stroke-width="4"/>' } },
    { id: "lady", name: "นักดาบดอกไม้", tag: "แม่นยำ ตั้งใจ",
      c: { body: "#AF52DE", sleeve: "#9A3FC9", pants: "#5E3A87", boot: "#3D2560", skin: "#FFDCC2",
        back: '<path class="tail" d="M34 34q-20 4-17 28q8-13 19-17z" fill="#5A3825"/>',
        hat: '<path d="M31 41a21 21 0 0 1 42-3q-10-7-23-4q-9 2-19 7z" fill="#5A3825"/><path d="M33 33q19-10 39 0" stroke="#FF2D55" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="36" cy="32" r="4" fill="#FFD60A"/>',
        chest: '<circle cx="51" cy="74" r="4" fill="#FFD60A"/>' } },
    { id: "thai", name: "นักรบไทยน้อย", tag: "กล้าหาญ ใจสู้", c: null },
    { id: "astro", name: "นักบินอวกาศน้อย", tag: "ช่างสงสัย ชอบค้นหา", c: null },
  ];

  function heroSVG(h) {
    const art = window.HERO_ART && window.HERO_ART.svg(h.id);
    if (art) return art;
    const c = h.c, st = c.stroke ? ` stroke="${c.stroke}" stroke-width="1.5"` : "";
    return `<svg class="hero-svg" viewBox="0 0 100 130" aria-hidden="true">
<ellipse cx="50" cy="126" rx="26" ry="4" fill="rgba(0,0,0,.22)"/>
<g class="bob">
 <g class="leg leg-b"><rect x="40" y="94" width="10" height="27" rx="4" fill="${c.pants}"/><rect x="37" y="117" width="15" height="8" rx="3" fill="${c.boot}"/></g>
 <g class="leg leg-f"><rect x="52" y="94" width="10" height="27" rx="4" fill="${c.pants}"/><rect x="51" y="117" width="15" height="8" rx="3" fill="${c.boot}"/></g>
 <g class="torso"><rect x="33" y="62" width="36" height="38" rx="11" fill="${c.body}"${st}/>${c.chest || ""}</g>
 <g class="head">${c.back || ""}<circle cx="52" cy="40" r="21" fill="${c.skin}"/>${c.hat}
  <g class="eyes"><ellipse cx="58" cy="42" rx="2.8" ry="3.6" fill="#1C1C1E"/><ellipse cx="66" cy="42" rx="2.6" ry="3.4" fill="#1C1C1E"/></g>
  <circle cx="68" cy="49" r="3" fill="#FF8A80" opacity=".5"/>
  <path d="M58 51q5 3 9 0" stroke="#1C1C1E" stroke-width="2" fill="none" stroke-linecap="round"/>${c.front || ""}</g>
 <g class="arm">
  <g class="sword"><path d="M59 86V36l2.5-6 2.5 6v50z" fill="#EEF1F5" stroke="#8E8E93" stroke-width="1"/><path d="M61.5 34v50" stroke="#fff" stroke-width="1"/><rect x="52" y="84" width="19" height="5" rx="2.5" fill="#C69214"/><rect x="59.5" y="88" width="4" height="9" rx="1.5" fill="#6B4423"/></g>
  <rect x="56" y="66" width="10" height="24" rx="5" fill="${c.sleeve}"${st}/><circle cx="61" cy="91" r="5.5" fill="${c.skin}"/></g>
</g></svg>`;
  }

  /* ---------------- สัตว์ประหลาด ---------------- */
  const M_COLORS = ["#34C759", "#FF9500", "#5AC8FA", "#FF2D55", "#AF52DE", "#FFCC00", "#30B0C7", "#FF6B35"];
  const eye = (x, y, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x - r * .35}" cy="${y + 1}" r="${r * .5}" fill="#1C1C1E"/><circle cx="${x - r * .5}" cy="${y - r * .2}" r="${r * .18}" fill="#fff"/>`;
  const jaw = (x, y, w) => `<g class="m-jaw" style="transform-origin:${x + w / 2}px ${y}px"><path d="M${x} ${y}q${w / 2} ${w * .55} ${w} 0z" fill="#5C1A1A"/><path d="M${x + w * .12} ${y + .5}l${w * .08} ${w * .14} ${w * .08}-${w * .14}M${x + w * .55} ${y + .5}l${w * .08} ${w * .14} ${w * .08}-${w * .14}" fill="#fff"/><path d="M${x + w * .3} ${y + w * .32}q${w * .2}-${w * .1} ${w * .4} 0" fill="#FF6B81"/></g>`;
  const MONSTERS = [
    (c) => `<svg viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="116" rx="40" ry="4" fill="rgba(0,0,0,.22)"/><g class="m-body">
      <path d="M14 114q-6-52 46-64q52 12 46 64z" fill="${c}"/><path d="M30 70q10-12 24-14" stroke="#fff" stroke-width="5" opacity=".45" fill="none" stroke-linecap="round"/>
      <g class="m-eyes">${eye(42, 80)}${eye(66, 80)}</g><path d="M33 68l14 4M75 68l-14 4" stroke="#1C1C1E" stroke-width="3" stroke-linecap="round"/>${jaw(38, 96, 30)}</g></svg>`,
    (c) => `<svg viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="116" rx="26" ry="4" fill="rgba(0,0,0,.2)"/><g class="m-body m-fly">
      <path class="m-wing wl" d="M36 56q-30-22-34 6q12-6 18 4q6-10 16-4z" fill="${c}" opacity=".85"/><path class="m-wing wr" d="M84 56q30-22 34 6q-12-6-18 4q-6-10-16-4z" fill="${c}" opacity=".85"/>
      <circle cx="60" cy="60" r="30" fill="${c}"/><path d="M42 34l-6-14 14 8M78 34l6-14-14 8" fill="${c}"/>
      <g class="m-eyes">${eye(56, 54, 14)}</g>${jaw(46, 74, 26)}</g></svg>`,
    (c) => `<svg viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="116" rx="34" ry="4" fill="rgba(0,0,0,.22)"/><g class="m-body">
      <path d="M34 68h52v38a10 10 0 0 1-10 10H44a10 10 0 0 1-10-10z" fill="#F5E6C8"/>
      <path d="M10 70q4-48 50-50q46 2 50 50z" fill="${c}"/><circle cx="36" cy="46" r="7" fill="#fff" opacity=".9"/><circle cx="66" cy="34" r="9" fill="#fff" opacity=".9"/><circle cx="90" cy="56" r="6" fill="#fff" opacity=".9"/>
      <g class="m-eyes">${eye(48, 84, 6)}${eye(68, 84, 6)}</g>${jaw(46, 98, 26)}</g></svg>`,
    (c) => `<svg viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="116" rx="34" ry="4" fill="rgba(0,0,0,.22)"/><g class="m-body">
      <rect x="36" y="100" width="12" height="16" rx="4" fill="${c}"/><rect x="72" y="100" width="12" height="16" rx="4" fill="${c}"/>
      <rect x="22" y="36" width="76" height="70" rx="30" fill="${c}"/><path d="M34 42l-8-24 20 14M86 42l8-24-20 14" fill="#FFF4D6"/>
      <rect x="14" y="66" width="14" height="26" rx="7" fill="${c}"/><g class="m-eyes">${eye(46, 64, 8)}${eye(72, 64, 8)}</g>${jaw(40, 82, 36)}</g></svg>`,
  ];
  const BOSS = `<svg viewBox="0 0 160 160" aria-hidden="true"><ellipse cx="80" cy="155" rx="62" ry="6" fill="rgba(0,0,0,.3)"/><g class="m-body">
    <path d="M20 96q-14 30 6 40l14-30z" fill="#4A1D6B"/>
    <rect x="44" y="128" width="20" height="26" rx="6" fill="#4A1D6B"/><rect x="96" y="128" width="20" height="26" rx="6" fill="#4A1D6B"/>
    <path d="M24 140q-6-96 56-104q62 8 56 104z" fill="#6B2D9C"/><path d="M52 110q28 22 56 0v24H52z" fill="#8E4FC2" opacity=".7"/>
    <path d="M44 52l-22-36 34 22M116 52l22-36-34 22" fill="#F2E6C9" stroke="#C9B48A" stroke-width="2"/>
    <path d="M58 30l8-16 8 12 6-14 6 14 8-12 8 16z" fill="#FFD60A" stroke="#C69214" stroke-width="2"/>
    <g class="m-eyes"><circle cx="62" cy="70" r="11" fill="#FFE066"/><circle cx="58" cy="71" r="5" fill="#C1121F"/><circle cx="94" cy="70" r="11" fill="#FFE066"/><circle cx="90" cy="71" r="5" fill="#C1121F"/></g>
    <path d="M46 56l26 8M114 56l-26 8" stroke="#2A0E3D" stroke-width="5" stroke-linecap="round"/>
    <rect x="10" y="86" width="22" height="36" rx="11" fill="#6B2D9C"/><path d="M8 120l4 8 4-6 4 6 4-6 4 6 2-8" fill="#F2E6C9"/>
    ${jaw(54, 96, 52)}</g></svg>`;

  /* ---------------- เสียง (สังเคราะห์ ไม่ใช้ไฟล์) ---------------- */
  let actx = null;
  const muted = () => localStorage.getItem("onet_game_mute") === "1";
  function tone(freq, dur, type = "square", vol = .08, slide = 0, delay = 0) {
    if (muted()) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur);
    } catch { /* เบราว์เซอร์ไม่รองรับเสียง */ }
  }
  const SFX = {
    slash: () => { tone(900, .12, "sawtooth", .06, -700); tone(1400, .08, "triangle", .05, -900, .05); },
    hit: () => tone(180, .15, "square", .09, -120),
    die: () => { tone(500, .1, "square", .06); tone(700, .1, "square", .06, 0, .09); tone(1000, .16, "square", .06, 0, .18); },
    bite: () => { tone(120, .2, "sawtooth", .1, -60); tone(90, .2, "square", .08, -40, .08); },
    step: () => tone(260, .04, "triangle", .03),
    win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, "square", .06, 0, i * .13)),
    lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .28, "triangle", .08, 0, i * .18)),
    boss: () => { tone(80, .6, "sawtooth", .1, 40); tone(60, .6, "square", .08, 20, .2); },
  };
  const buzz = (p) => { try { navigator.vibrate && navigator.vibrate(p); } catch { /* */ } };

  /* ---------------- เครื่องมือ ---------------- */
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const anim = (node, frames, opts) => node.animate(frames, typeof opts === "number" ? { duration: opts, easing: "ease-in-out", fill: "forwards" } : { fill: "forwards", ...opts }).finished;
  const HEART = '<svg viewBox="0 0 24 22"><path d="M12 21S1 14 1 7a5.5 5.5 0 0 1 11-1.5A5.5 5.5 0 0 1 23 7c0 7-11 14-11 14z"/></svg>';
  const WALK_CYCLE = ["idle", "walk1", "walk2"]; // ท่า 1 → 2 → 3 วนไปเรื่อย ๆ ตอนเดิน
  const SCORABLE = (q) => (q.type === "mc" && Array.isArray(q.choices)) || q.type === "numeric" || (q.type === "tf_multi" && Array.isArray(q.statements));

  /** เปิดรูปโจทย์เต็มจอ (แตะรูปอีกครั้งเพื่อขยายเท่าขนาดจริงและเลื่อนดู) */
  function zoomFig(src) {
    const ov = el("div", "g-lightbox"), box = el("div", "g-lb-scroll"), im = el("img"), x = el("button", "g-lb-close", "✕ ปิด");
    im.src = src; im.alt = "รูปประกอบโจทย์ขนาดใหญ่"; x.type = "button";
    ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "รูปประกอบโจทย์");
    const from = document.activeElement;
    const close = () => { ov.remove(); document.removeEventListener("keydown", key); window.removeEventListener("hashchange", close); if (from && from.isConnected) from.focus({ preventScroll: true }); };
    const key = (e) => { if (e.key === "Escape") close(); };
    x.onclick = close; im.onclick = (e) => { e.stopPropagation(); box.classList.toggle("big"); };
    ov.onclick = (e) => { if (e.target === ov || e.target === box) close(); };
    document.addEventListener("keydown", key); window.addEventListener("hashchange", close);
    box.append(im); ov.append(box, x); document.body.append(ov); x.focus();
  }

  /* ---------------- เกม ---------------- */
  function start(root, opts) {
    const questions = (opts.questions || []).filter(SCORABLE);
    root.classList.add("game");
    if (questions.length < 2) {
      root.innerHTML = '<div class="g-empty">ชุดนี้มีข้อสอบที่เล่นในโหมดเกมได้ไม่ถึง 2 ข้อ</div>';
      return;
    }
    const alive = () => root.isConnected;
    const scn = opts.bg ? ` scn bg-${opts.bg}` : ""; // ฉากตามวิชา (game.css .bg-*)
    let heroId = localStorage.getItem("onet_game_hero") || HEROES[0].id;
    if (!HEROES.some((x) => x.id === heroId)) heroId = HEROES[0].id;

    /* ---------- หน้าเลือกตัวละคร ---------- */
    function screenSelect() {
      const bossHp = questions.length >= 6 ? 3 : questions.length >= 4 ? 2 : 1;
      const normal = Math.min(questions.length - bossHp, 12);
      root.innerHTML = "";
      const wrap = el("div", "g-select");
      wrap.append(el("h2", "g-h2", "เลือกตัวละครของคุณ"), el("p", "g-sub", [opts.student ? `👤 ${opts.student}` : "", opts.title ? `ด่าน: ${opts.title}` : ""].filter(String).join(" · ")));
      const show = el("div", "g-show idle" + scn);
      const paintShow = () => { const x = HEROES.find((y) => y.id === heroId); show.innerHTML = `<div class="g-show-name"><b>${x.name}</b><span>${x.tag}</span></div><div class="g-show-pic">${heroSVG(x)}</div>`; };
      paintShow();
      const grid = el("div", "g-heroes");
      HEROES.forEach((h, i) => {
        const b = el("button", "g-hero-card" + (h.id === heroId ? " on" : ""), `<div class="g-hero-pic">${window.HERO_ART ? "" : heroSVG(h)}</div>`);
        if (window.HERO_ART) HERO_ART.live(b.firstElementChild, h.id, i * 2);
        b.setAttribute("aria-label", h.name);
        b.setAttribute("aria-pressed", String(h.id === heroId));
        b.onclick = () => { heroId = h.id; paintShow(); grid.querySelectorAll(".g-hero-card").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); }); tone(660, .08, "triangle", .05); };
        grid.append(b);
      });
      const rules = el("ul", "g-rules", `
        <li><span>⚔️</span>ตอบถูก ฟันสัตว์ประหลาด</li>
        <li><span>🦷</span>ตอบผิด เสียหัวใจ 1 ดวง</li>
        <li><span>❤️</span>มีหัวใจ 3 ดวง หมดแล้วจบเกม</li>
        <li><span>👑</span>ผ่าน ${normal} ด่าน เจอบอส ฟัน ${bossHp} ครั้ง</li>`);
      const go = el("button", "g-btn big", "เริ่มผจญภัย ⚔️");
      go.onclick = () => { localStorage.setItem("onet_game_hero", heroId); play(normal, bossHp); };
      wrap.append(show, grid, go, rules);
      root.append(wrap);
    }

    /* ---------- หน้าเล่น ---------- */
    function play(normalCount, bossHp) {
      const hero = HEROES.find((x) => x.id === heroId);
      const S = { hearts: 3, stage: 0, total: normalCount + 1, hp: 1, maxHp: 1, correct: 0, answered: 0, wrongIds: [], asked: [], t0: Date.now(),
        pool: shuffle(questions), missed: [], offset: 0, busy: false };
      root.innerHTML = "";
      const stage = el("div", "g-stage idle" + scn);
      const layers = ["sky", "clouds", "far", "mid", "ground", "motes"].map((k) => { const d = el("div", "g-layer g-" + k); stage.append(d); return d; });
      const [, lClouds, lFar, lMid, lGround] = layers;
      const heroEl = el("div", "g-hero", heroSVG(hero));
      const think = el("div", "g-think", "<i></i><i></i><i></i>");
      heroEl.append(think);
      const posed = !!heroEl.querySelector(".posed");
      if (posed) heroEl.classList.add("posed");
      const setPose = (p) => { if (posed) heroEl.querySelectorAll(".pose").forEach((i) => { i.style.display = i.classList.contains("p-" + p) ? "" : "none"; }); };
      const monEl = el("div", "g-mon");
      const hud = el("div", "g-hud");
      const hearts = el("div", "g-hearts", HEART.repeat(3));
      const label = el("div", "g-label");
      const mute = el("button", "g-mute");
      const setMute = () => { mute.textContent = muted() ? "🔇" : "🔊"; mute.setAttribute("aria-label", muted() ? "เปิดเสียง" : "ปิดเสียง"); };
      mute.onclick = () => { localStorage.setItem("onet_game_mute", muted() ? "0" : "1"); setMute(); };
      setMute();
      hud.append(hearts, label, mute);
      const hpBar = el("div", "g-hp", "<i></i>");
      const fx = el("div", "g-fx");
      stage.append(heroEl, monEl, hpBar, hud, fx);
      const panel = el("div", "g-panel");
      root.append(stage, panel);

      const isBoss = () => S.stage === S.total - 1;
      function renderHud() {
        label.innerHTML = isBoss() ? '<b class="boss">👑 บอสใหญ่</b>' : `ด่าน <b>${S.stage + 1}</b> / ${S.total - 1}`;
        [...hearts.children].forEach((hh, i) => hh.classList.toggle("lost", i >= S.hearts));
        hpBar.style.display = S.maxHp > 1 ? "" : "none";
        hpBar.firstChild.style.width = (S.hp / S.maxHp) * 100 + "%";
      }
      const ART = window.HERO_ART && window.HERO_ART.monSVG ? window.HERO_ART : null;
      const setMonPose = (p) => monEl.querySelectorAll(".mpose").forEach((i) => { i.style.display = i.classList.contains("mp-" + p) ? "" : "none"; });
      // บอส = ปีศาจประจำด่าน (ตัวเดียวกับบนป้ายด่าน) · ลูกน้องสุ่มลำดับใหม่ทุกเกม ไม่ซ้ำจนครบทุกตัว และไม่ใช่ตัวเดียวกับบอส
      const bossKey = ART && (ART.MON[opts.boss] ? opts.boss : ART.bossKeys[Math.random() < .75 ? 0 : 1]);
      const minions = !ART ? [] : window.OnetX && opts.setId ? OnetX.minions(opts.setId, bossKey, normalCount) : ART.monKeys.filter((k) => k !== bossKey); // ชุดลูกน้องประจำด่าน สลับลำดับทุกเกม
      const beaten = []; // ปีศาจที่ปราบได้ในรอบนี้ [ชื่อ, เป็นบอสไหม]
      for (let i = minions.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [minions[i], minions[j]] = [minions[j], minions[i]]; }
      const monKey = (i) => i === S.total - 1 ? bossKey : minions[i % minions.length];
      if (ART) ART.monPreload(bossKey);
      function spawnMonster() {
        const boss = isBoss();
        S.maxHp = S.hp = boss ? bossHp : 1;
        monEl.getAnimations().forEach((a) => a.cancel());
        monEl.className = "g-mon" + (boss ? " boss" : "") + (ART ? " art" : "");
        if (ART) {
          const key = monKey(S.stage);
          S.mon = ART.MON[key]; if (S.stage + 1 < S.total) ART.monPreload(monKey(S.stage + 1));
          monEl.innerHTML = ART.monSVG(key);
          monEl.style.aspectRatio = ART.MON[key].w + " / " + ART.MON[key].h;
        } else monEl.innerHTML = boss ? BOSS : MONSTERS[S.stage % MONSTERS.length](M_COLORS[(S.stage * 3) % M_COLORS.length]);
        stage.classList.toggle("boss", boss);
        if (boss && canUlt()) ULT.prepare(bossKey, heroId);
        renderHud();
      }
      function scroll(px) {
        lClouds.style.backgroundPositionX = -px * .08 + "px";
        lFar.style.backgroundPositionX = -px * .2 + "px";
        lMid.style.backgroundPositionX = scn ? `calc(var(--px) - ${px * .3}px)` : -px * .5 + "px"; // ฉากรายวิชาเริ่มที่กลางภาพ
        lGround.style.backgroundPositionX = -px + "px";
      }
      function popText(text, cls, target) {
        const r = target.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        const t = el("div", "g-pop " + (cls || ""), text);
        t.style.left = r.left - sr.left + r.width / 2 + "px"; t.style.top = r.top - sr.top + "px";
        fx.append(t); setTimeout(() => t.remove(), 1300);
      }
      function burst(target, n = 10) {
        const r = target.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        const cx = r.left - sr.left + r.width / 2, cy = r.top - sr.top + r.height * .6;
        for (let i = 0; i < n; i++) {
          const p = el("div", "g-spark" + (i % 3 ? "" : " star"));
          p.style.left = cx + "px"; p.style.top = cy + "px"; fx.append(p);
          const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 60;
          p.animate([{ transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(.2)`, opacity: 0 }], { duration: 600 + Math.random() * 300, easing: "cubic-bezier(.2,.8,.3,1)", fill: "forwards" }).finished.then(() => p.remove());
        }
      }
      const gap = () => monEl.getBoundingClientRect().left - heroEl.getBoundingClientRect().right;

      // ท่าไม้ตายตอนฟันบอสครั้งสุดท้าย · เครื่องที่ตั้งลดการเคลื่อนไหว หรือโหลดไม่ทัน ใช้ท่าฟันปกติ
      const canUlt = () => window.ULT && ART && ULT.ids.includes(heroId) && !matchMedia("(prefers-reduced-motion: reduce)").matches;
      const audio = () => { if (muted()) return null; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); } catch { /* */ } return actx; };
      async function ultimate() {
        if (!isBoss() || S.hp !== 1 || !canUlt()) return false;
        if (!await Promise.race([ULT.prepare(bossKey, heroId), wait(2500)])) return false;
        await wait(450);
        if (!alive()) return true;
        stage.classList.remove("idle");
        const show = ULT.play(audio());
        S.hp = 0; S.ult = true; renderHud(); monEl.style.visibility = "hidden";
        await show;
        return true;
      }

      async function attack() {
        if (await ultimate()) return true;
        stage.classList.remove("idle");
        const lunge = heroEl.querySelector("svg").dataset.lunge; // ตัวที่ดาบยื่นยาวกว่ากรอบ กำหนดระยะหยุดเอง
        const dx = gap() + (lunge == null ? .35 : +lunge) * heroEl.offsetWidth;
        setPose("windup");
        SFX.step();
        await anim(heroEl, [{ transform: "translate(0,0)" }, { transform: `translate(${dx * .55}px,-55%)`, offset: .55 }, { transform: `translate(${dx}px,-8%)` }], { duration: 420, easing: "ease-out" });
        const arm = heroEl.querySelector(".arm");
        SFX.slash();
        const slash = el("div", "g-slash"); monEl.append(slash); setTimeout(() => slash.remove(), 400);
        if (arm) await anim(arm, [{ transform: "rotate(-30deg)" }, { transform: "rotate(115deg)" }], { duration: 160, easing: "ease-in" });
        else { setPose("slash"); await wait(110); }
        SFX.hit(); buzz(30);
        S.hp--; renderHud();
        monEl.classList.add("hurt"); setMonPose("hurt");
        popText(S.hp > 0 ? "โดนแล้ว!" : "ฉับ!", "hit", monEl);
        anim(monEl, [{ transform: "translateX(0)" }, { transform: "translateX(18px)" }, { transform: "translateX(0)" }], 260);
        await wait(200);
        if (arm) anim(arm, [{ transform: "rotate(115deg)" }, { transform: "rotate(0deg)" }], 220);
        await anim(heroEl, [{ transform: `translate(${dx}px,-8%)` }, { transform: `translate(${dx * .5}px,-40%)`, offset: .5 }, { transform: "translate(0,0)" }], { duration: 400, easing: "ease-in-out" });
        monEl.classList.remove("hurt"); if (S.hp > 0) setMonPose("idle");
        heroEl.getAnimations().forEach((a) => a.cancel()); if (arm) arm.getAnimations().forEach((a) => a.cancel());
        setPose("idle");
        if (S.hp <= 0) {
          SFX.die(); burst(monEl, isBoss() ? 26 : 14);
          await anim(monEl, [{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: "translate(30px,10%) rotate(25deg) scale(.6)", opacity: 0 }], { duration: 500, easing: "ease-in" });
          return true;
        }
        return false;
      }

      async function bite() {
        stage.classList.remove("idle");
        // ตัวที่อาวุธหรือไฟยื่นเลยตัวไป (tip) หยุดให้ปลายถึงตัวละครพอดี
        const tip = S.mon && S.mon.tip, dx = -Math.max(0, gap() + (tip ? heroEl.offsetWidth * .3 - tip * monEl.offsetWidth : monEl.offsetWidth * .3));
        monEl.classList.add("biting"); setMonPose("bite");
        await anim(monEl, [{ transform: "translate(0,0)" }, { transform: `translate(${dx * .5}px,-25%)`, offset: .5 }, { transform: `translate(${dx}px,0)` }], { duration: 380, easing: "ease-in" });
        SFX.bite(); buzz([60, 40, 90]);
        stage.classList.add("shake"); heroEl.classList.add("ouch"); setPose("hurt");
        S.hearts--; renderHud();
        const lost = hearts.children[S.hearts]; if (lost) lost.classList.add("breaking");
        popText("โอ๊ย!", "ouch", heroEl);
        await wait(380);
        stage.classList.remove("shake");
        await anim(monEl, [{ transform: `translate(${dx}px,0)` }, { transform: "translate(0,0)" }], { duration: 380, easing: "ease-out" });
        monEl.classList.remove("biting"); heroEl.classList.remove("ouch"); setPose("idle"); setMonPose("idle");
        monEl.getAnimations().forEach((a) => a.cancel());
      }

      async function walkNext() {
        spawnMonster();
        const dist = stage.offsetWidth * .75, dur = 1500, from = S.offset;
        monEl.style.transform = `translateX(${dist}px)`; monEl.style.opacity = "1";
        heroEl.classList.add("walking");
        const cycle = heroEl.querySelector(".p-walk0") ? ["walk0", "walk1", "walk2"] : WALK_CYCLE; // ตัวที่มีท่าเคลื่อนไหวใหม่ใช้ท่ายืนเดิมตอนเดิน
        let lastStep = 0;
        await new Promise((done) => {
          const t0 = performance.now();
          const tick = (now) => {
            if (!alive()) return done();
            const k = Math.min(1, (now - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            S.offset = from + dist * e; scroll(S.offset);
            monEl.style.transform = `translateX(${dist * (1 - e)}px)`;
            if (now - lastStep > 260) { SFX.step(); lastStep = now; }
            setPose(cycle[Math.floor(Math.max(0, now - t0) / 140) % cycle.length]);
            k < 1 ? requestAnimationFrame(tick) : done();
          };
          requestAnimationFrame(tick);
        });
        heroEl.classList.remove("walking"); setPose("idle");
        monEl.style.transform = "";
        if (isBoss()) {
          if (window.OnetX && ART && await OnetX.bossIntro({ key: bossKey, ac: audio() })) return;
          SFX.boss(); buzz([100, 60, 100]);
          const w = el("div", "g-banner", "⚠️ บอสใหญ่ปรากฏตัว!"); stage.append(w);
          stage.classList.add("shake"); await wait(500); stage.classList.remove("shake");
          await wait(900); w.remove();
        }
      }

      /* ----- คำถาม ----- */
      function nextQuestion() {
        if (!S.pool.length) S.pool = S.missed.length ? shuffle(S.missed.splice(0)) : shuffle(questions);
        return S.pool.shift();
      }
      function answerLabel(q) {
        if (q.type === "mc") { const a = Array.isArray(q.answer) ? q.answer : [q.answer]; return a.length === 4 ? "ทุกตัวเลือกถูก" : a.map((n) => `ข้อ ${n}. ${q.choices[n - 1]}`).join(" / "); }
        if (q.type === "numeric") return String(q.answer);
        return q.answer.map((v, k) => `${k + 1}) ${v ? "ใช่" : "ไม่ใช่"}`).join("  ");
      }
      function ask() {
        if (!alive()) return;
        const q = nextQuestion();
        root._q = q;
        stage.classList.add("idle");
        panel.innerHTML = "";
        const card = el("div", "g-q");
        const text = (q.text || "").replace(/\[รูป\]/g, "");
        if (q.passage) card.append(el("div", "g-passage", q.passage.replace(/\[รูป\]/g, "")));
        const qrow = el("div", "g-qrow");
        qrow.append(el("div", "g-qtext", text));
        const SP = window.OnetSpeak;
        if (SP) { const sb = SP.button(q, "q", text); if (sb) qrow.append(sb); SP.stop(); SP.prefetch(q); }
        card.append(qrow);
        if ((q.figures || []).length) {
          const figs = el("div", "g-figs");
          q.figures.forEach((src) => {
            const b = el("button", "g-figbtn"); b.type = "button"; b.setAttribute("aria-label", "แตะเพื่อขยายรูป");
            const im = el("img", "g-fig"); im.src = src; im.alt = "รูปประกอบโจทย์"; b.append(im, el("span", "g-zoom", "🔍 ขยาย")); b.onclick = () => zoomFig(src); figs.append(b);
          });
          card.append(figs);
        }
        const area = el("div", "g-answers");
        const submit = (ok, btn) => {
          if (S.busy) return;
          S.busy = true;
          area.querySelectorAll("button:not(.spk),input").forEach((b) => { b.disabled = true; });
          if (btn) btn.classList.add(ok ? "ok" : "no");
          if (!ok && q.type === "mc") { const c = Array.isArray(q.answer) ? q.answer : [q.answer]; area.querySelectorAll(".g-choice").forEach((b, k) => c.includes(k + 1) && b.classList.add("ok")); }
          resolve(q, ok, card);
        };
        if (q.type === "mc") {
          const correct = Array.isArray(q.answer) ? q.answer : [q.answer];
          q.choices.forEach((c, k) => {
            const b = el("button", "g-choice", `<span class="n">${k + 1}</span><span>${c}</span>`);
            b.onclick = () => submit(correct.includes(k + 1), b);
            const row = el("div", "g-crow"); row.append(b);
            const sb = window.OnetSpeak && OnetSpeak.button(q, "c" + (k + 1), c);
            if (sb) row.append(sb);
            area.append(row);
          });
        } else if (q.type === "numeric") {
          const row = el("div", "g-num");
          const inp = el("input"); inp.type = "text"; inp.inputMode = "decimal"; inp.placeholder = "พิมพ์คำตอบ (ตัวเลข)"; inp.autocomplete = "off";
          const b = el("button", "g-btn", "ฟัน! ⚔️");
          const go = () => {
            const raw = inp.value.replace(/[๐-๙]/g, (d) => "๐๑๒๓๔๕๖๗๘๙".indexOf(d)).replace(/[^\d.\-]/g, "");
            if (!raw) return inp.focus();
            submit(/^-?\d*\.?\d+$/.test(raw) && Math.abs(parseFloat(raw) - Number(q.answer)) < 1e-9, b);
          };
          b.onclick = go; inp.onkeydown = (e) => { if (e.key === "Enter") go(); };
          row.append(inp, b); area.append(row);
        } else {
          const vals = q.statements.map(() => null);
          const b = el("button", "g-btn", "ฟัน! ⚔️"); b.disabled = true;
          q.statements.forEach((s, k) => {
            const row = el("div", "g-tf", `<div>${s}</div>`);
            const seg = el("div", "g-tfseg");
            [["ใช่", true], ["ไม่ใช่", false]].forEach(([lb, v]) => {
              const x = el("button", "", lb);
              x.onclick = () => { vals[k] = v; seg.querySelectorAll("button").forEach((y) => y.classList.toggle("on", y === x)); b.disabled = vals.some((z) => z === null); };
              seg.append(x);
            });
            row.append(seg); area.append(row);
          });
          b.onclick = () => submit(q.answer.every((v, k) => vals[k] === v), b);
          area.append(b);
        }
        card.append(area);
        panel.append(card);
        panel.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], 250);
        if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: "smooth" });
      }

      async function resolve(q, ok, card) {
        S.answered++;
        if (!S.asked.includes(q.id)) S.asked.push(q.id);
        if (ok) {
          S.correct++;
          popText("ถูกต้อง! ✨", "good", heroEl);
          const dead = await attack();
          if (!alive()) return;
          if (dead) {
            if (ART && !beaten.some((x) => x[0] === monKey(S.stage))) { beaten.push([monKey(S.stage), isBoss()]); }
            S.stage++;
            if (S.stage >= S.total) return end(true);
            await walkNext();
          }
          S.busy = false; ask();
        } else {
          S.missed.push(q);
          if (!S.wrongIds.includes(q.id)) S.wrongIds.push(q.id);
          await bite();
          if (!alive()) return;
          const fb = el("div", "g-fb", `<b>โดนโจมตี! 💥</b><div class="g-ans">คำตอบที่ถูก: ${answerLabel(q)}</div>${q.answer_note ? `<div class="g-ans">${q.answer_note}</div>` : ""}<p>${(q.explanation || "").replace(/\n/g, "<br>")}</p>`);
          const b = el("button", "g-btn big", S.hearts > 0 ? "สู้ต่อ! ⚔️" : "ดูผล");
          b.onclick = () => { S.busy = false; S.hearts > 0 ? ask() : end(false); };
          fb.append(b); card.append(fb);
          fb.scrollIntoView({ behavior: "smooth", block: "nearest" });
          stage.classList.add("idle");
        }
      }

      function end(win) {
        stage.classList.remove("idle");
        const cards = opts.onCards ? opts.onCards(beaten, win) : [], loot = win && window.OnetX;
        if (!S.ult && !loot) (win ? SFX.win : SFX.lose)();
        if (win) burst(heroEl, 24);
        else { setPose("hurt"); heroEl.classList.add("down"); }
        if (win) setPose("windup");
        const saveNote = el("div", "g-save", opts.onFinish && S.answered ? "กำลังบันทึกคะแนน…" : "");
        if (opts.onFinish && S.answered) Promise.resolve(opts.onFinish({ win, correct: S.correct, answered: S.answered, wrong: S.wrongIds, asked: S.asked, seconds: (Date.now() - S.t0) / 1000 }))
          .then((r) => {
            saveNote.textContent = r && r.saved === false ? "ทดลองเล่น ไม่ได้บันทึกคะแนน" : `✓ บันทึกคะแนนของ ${opts.student || "นักเรียน"} แล้ว`;
            if (r && r.node) saveNote.after(r.node);
          }, () => { saveNote.textContent = "บันทึกคะแนนไม่สำเร็จ (เชื่อมต่อไม่ได้)"; });
        panel.innerHTML = "";
        const box = el("div", "g-end " + (win ? "win" : "lose"), `
          ${loot ? "" : `<div class="g-end-icon">${win ? "🏆" : "💫"}</div>`}
          <h2>${win ? "ชนะบอสใหญ่แล้ว!" : "หัวใจหมดแล้ว"}</h2>
          ${win ? `<div class="g-stars${questions.length > 6 ? " many" : ""}" role="img" aria-label="ถูกตั้งแต่ครั้งแรก ${questions.length - S.wrongIds.length} จาก ${questions.length} ข้อ">${questions.map((q) => `<span class="${S.wrongIds.includes(q.id) ? "" : "on"}">★</span>`).join("")}</div>` : `<p>ผ่านไปได้ ${S.stage} ด่าน จาก ${S.total} ด่าน ลองใหม่อีกครั้งนะ!</p>`}
          <div class="g-score"><div><b>${S.correct}</b><span>ตอบถูก</span></div><div><b>${S.answered}</b><span>ตอบทั้งหมด</span></div><div><b>${S.answered ? Math.round(S.correct / S.answered * 100) : 0}%</b><span>ความแม่นยำ</span></div></div>`);
        const again = el("button", "g-btn big", "เล่นอีกครั้ง"); again.onclick = () => play(normalCount, bossHp);
        const change = el("button", "g-btn tinted", "เปลี่ยนตัวละคร"); change.onclick = screenSelect;
        const back = el("button", "g-btn plain", "กลับแผนที่"); back.onclick = () => opts.onExit && opts.onExit();
        if (loot) { stage.style.display = "none"; box.classList.add("loot"); // ฉากต่อสู้ปักอยู่บนจอ ซ่อนไว้ให้เห็นหีบเต็มตา
          box.prepend(OnetX.loot(heroId)); }
        if (cards.length) { const w = el("div", "mc-win", "<h3>ได้การ์ดปีศาจใหม่!</h3>"), row = el("div", "mc-row"); cards.forEach((c) => row.append(OnetX.card(c.key, c.rank, { isNew: true }))); w.append(row); box.append(w); }
        box.append(saveNote, again, change, back);
        panel.append(box);
        if (loot) { window.scrollTo(0, 0); OnetX.openLoot(box, audio()); return; }
        box.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }

      scroll(0); spawnMonster(); ask();
    }

    screenSelect();
  }

  window.OnetGame = { start, SCORABLE };
})();
