/* คลังข้อสอบ O-NET ป.6 — ฝึกทำข้อสอบแบบเกมอย่างเดียว (นักเรียนเลือกชั้น/ชื่อก่อนเล่น แล้วบันทึกคะแนนลง Google Sheet) */
(() => {
  "use strict";

  const SUBJECTS = [
    { id: "thai", name: "ภาษาไทย", color: "#FF9500", glyph: "ก" },
    { id: "math", name: "คณิตศาสตร์", color: "#007AFF", glyph: "∑" },
    { id: "science", name: "วิทยาศาสตร์", color: "#34C759", glyph: "⚗" },
    { id: "technology", name: "เทคโนโลยี", color: "#5856D6", glyph: "</>" },
    { id: "english", name: "ภาษาอังกฤษ", color: "#FF2D55", glyph: "A" },
    // แบบทดสอบระดับชั้นอื่น
    { id: "nt_thai", exam: "nt", name: "ภาษาไทย", color: "#FF9F0A", glyph: "ก" },
    { id: "nt_math", exam: "nt", name: "คณิตศาสตร์", color: "#0A84FF", glyph: "∑" },
    { id: "rt", exam: "rt", name: "การอ่านรู้เรื่อง", color: "#30B0C7", glyph: "📖" },
  ];
  // หน้าตาการ์ดแต่ละวิชา: สีไล่ a→b, ขอบล่าง d, มอนสเตอร์ประจำวิชา
  const LOOK = {
    thai: ["#F0741D", "#C24A05", "#8F3403", "mon_gob"], math: ["#4B8CFF", "#1F56DB", "#153C9C", "mon_slime"],
    science: ["#25A95B", "#0B7A3E", "#07552B", "mon_mush"], technology: ["#8466FF", "#5638D0", "#3B2496", "mon_bat"],
    english: ["#EE4C86", "#BE1F5C", "#861340", "boss"], nt_thai: ["#E27A14", "#B25400", "#7E3B00", "mon_ghost"],
    nt_math: ["#2196E3", "#0B62AB", "#074578", "mon_golem"], rt: ["#14A0A6", "#0A6E75", "#064B50", "mon_imp"],
  };
  const lookOf = (id) => LOOK[id] || LOOK.math;
  const lookCss = (id) => { const [a, b, d] = lookOf(id); return `--a:${a};--b:${b};--d:${d}`; };
  const monImg = (id) => monPic(lookOf(id)[3], Object.keys(LOOK).indexOf(id) * 2);
  // ปีศาจประจำด่าน (เป็นบอสของด่านนั้นในเกมด้วย): เริ่มต่อจากตัวประจำวิชา วนไม่ซ้ำ · ด่านสุดท้ายเป็นมังกร
  const MON_ORDER = ["mon_slime", "mon_skel", "mon_mush", "mon_imp", "mon_bat", "mon_golem", "mon_gob", "mon_ghost", "boss"];
  const monOfSet = (id, k, n) => k === n - 1 ? "mon_dragon" : MON_ORDER[(MON_ORDER.indexOf(lookOf(id)[3]) + 1 + k) % MON_ORDER.length];
  const monPic = (f, phase, par) => {
    const box = h("span", { class: "st-mon", "aria-hidden": "true", "data-par": par }, h("img", { src: `img/ui/${f}.webp?v=2`, alt: "" }));
    return window.HERO_ART && HERO_ART.monLive ? HERO_ART.monLive(box, f.replace("mon_", ""), phase) : box; // แต่ละป้ายกะพริบตาไม่พร้อมกัน
  };
  // การสอบ: ชื่อที่แสดง + ชั้นที่เลือกชื่อนักเรียนได้
  const EXAMS = {
    onet: { label: "O-NET ป.6", tag: "O-NET", classes: ["ป.4", "ป.5", "ป.6"], sub: "ข้อสอบจริงย้อนหลัง จัดเป็นชุดตามตัวชี้วัด" },
    nt: { label: "NT ป.3", tag: "NT", classes: ["ป.3"], sub: "แบบทดสอบความสามารถพื้นฐานของผู้เรียนระดับชาติ ชั้น ป.3" },
    rt: { label: "RT ป.1", tag: "RT", classes: ["ป.1"], sub: "แบบประเมินความสามารถด้านการอ่าน ชั้น ป.1" },
  };
  const examOf = (subj) => EXAMS[((SUBJECTS.find((s) => s.id === subj) || {}).exam) || "onet"];
  const DATA_V = 9; // เปลี่ยนเลขเมื่ออัปเดตไฟล์ข้อมูล
  const API_URL = "https://script.google.com/macros/s/AKfycbzlcHQZup5f79wzBBp7Yh9XouyRyxKXojVz3WHmHW-c0NXsArUgZabDI0PtKUnKL24V/exec"; // ฐานข้อมูล Google Sheet
  const SCHOOL = {
    name: "โรงเรียนบ้านโนนสว่างท่ากระบือ",
    nameEn: "BAN NONSWANG THAKRABUE SCHOOL",
    org: "สพป.ขอนแก่น เขต 5 · สพฐ. กระทรวงศึกษาธิการ",
    orgFull: "สำนักงานเขตพื้นที่การศึกษาประถมศึกษาขอนแก่น เขต 5 (สพฐ. กระทรวงศึกษาธิการ)",
    address: "เลขที่ 88 หมู่ 1 ตำบลภูผาม่าน อำเภอภูผาม่าน จังหวัดขอนแก่น",
    district: "ภูผาม่าน ขอนแก่น",
    facebook: "https://www.facebook.com/n.tb.school",
  };
  const SCHOOL_ICON = '<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true"><path d="M24 8 4 18l20 10 20-10L24 8z" fill="#fff"/><path d="M11 22v9c0 3.5 6 7 13 7s13-3.5 13-7v-9l-13 6.5L11 22z" fill="#fff" opacity=".85"/><path d="M42 19v11" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/><circle cx="42" cy="32" r="2.4" fill="#FFD60A"/></svg>';

  const app = document.getElementById("app");
  const navbar = document.getElementById("navbar");
  const navBack = document.getElementById("navBack");
  const navBackLabel = document.getElementById("navBackLabel");
  const navTitle = document.getElementById("navTitle");
  const navRight = document.getElementById("navRight");

  let index = null;
  const subjectCache = {};

  // ---------- helpers ----------
  const h = (tag, attrs = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
    return el;
  };
  const chevron = () => h("span", { class: "chev", html: '<svg width="8" height="14" viewBox="0 0 8 14" aria-hidden="true"><path d="M1 1l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>' });
  const enc = encodeURIComponent;
  const render = (...nodes) => app.replaceChildren(...nodes.flat().filter((n) => n != null && n !== false && n !== 0));
  const go = (hash) => { location.hash = hash; };

  function setNav({ title = "", back = null, backLabel = "กลับ", right = "", always = false, compact = false }) {
    navTitle.textContent = title;
    navbar.classList.toggle("compact", compact);
    navRight.textContent = right;
    navbar.classList.toggle("always", always);
    navBack.hidden = !back;
    navBackLabel.textContent = backLabel;
    navBack.onclick = back ? () => go(back) : null;
    document.title = title ? `${title} · คลังข้อสอบ` : "คลังข้อสอบ O-NET · NT · RT · โรงเรียนบ้านโนนสว่างท่ากระบือ";
  }

  function toast(msg) {
    document.querySelectorAll(".toast").forEach((t) => t.remove());
    const t = h("div", { class: "toast", role: "status" }, msg);
    document.body.append(t);
    setTimeout(() => t.remove(), 2200);
  }

  // ข้อสอบมาจาก Google Sheet (ครูแก้ได้ที่หน้าครู) — ถ้าเชื่อมต่อไม่ได้ ใช้ไฟล์สำรองในเว็บ
  async function fromApi(params) {
    if (!API_URL) throw new Error("no api");
    const r = await fetch(`${API_URL}?${params}`);
    const d = await r.json();
    if (d.error) throw new Error(d.error);
    return d;
  }
  // รายการวิชา: แสดงของที่จำไว้ในเครื่อง (หรือไฟล์ที่มากับเว็บ) ทันที แล้วค่อยถาม Google Sheet ตามหลัง ถ้าเปลี่ยนจึงวาดใหม่
  const INDEX_KEY = "onet_index";
  let indexAt = 0, indexP = null;
  function refreshIndex() {
    if (indexP) return indexP;
    if (Date.now() - indexAt < 300000) return Promise.resolve();
    indexP = fromApi("action=index").then((d) => {
      if (!Array.isArray(d.subjects)) return;
      indexAt = Date.now();
      const s = JSON.stringify(d), changed = s !== JSON.stringify(index);
      index = d;
      try { localStorage.setItem(INDEX_KEY, s); } catch { /* ที่เก็บเต็ม/ปิดไว้ */ }
      if (changed && onListPage() && !document.querySelector(".pin-overlay")) { const y = window.scrollY; route().then(() => window.scrollTo(0, y)); }
    }).catch(() => { /* ต่อไม่ได้: ใช้ของเดิม */ }).finally(() => { indexP = null; });
    return indexP;
  }
  async function loadIndex() {
    const fresh = refreshIndex();
    if (!index) {
      try { const d = JSON.parse(localStorage.getItem(INDEX_KEY)); if (d && Array.isArray(d.subjects)) index = d; } catch { /* ไม่มี/เสีย */ }
    }
    if (!index) {
      const d = await fetch(`data/index.json?v=${DATA_V}`).then((r) => r.json()).catch(() => null);
      if (!index) { if (d) index = d; else await fresh; }
      if (!index) throw new Error("no index");
    }
    return index;
  }
  const setCache = {};
  async function loadSet(id) {
    if (!setCache[id]) setCache[id] = fromApi(`action=set&id=${enc(id)}`).catch((e) => { delete setCache[id]; throw e; });
    return setCache[id];
  }
  const isSet = (code) => String(code).startsWith("set:");
  let yearRange = "2563–2568";
  // ตัวชี้วัด หรือ ชุดข้อสอบ ที่ครูจัด (code ขึ้นต้นด้วย set:)
  async function getGroup(subj, code) {
    if (isSet(code)) { try { return (await loadSet(code.slice(4))).indicator; } catch { return null; } }
    const data = await loadSubject(subj);
    return data.indicators.find((i) => i.code === code) || null;
  }
  /* ชุดที่ครูตั้งชื่อเป็นรหัส "มาตรฐาน ค …" → แสดงชื่อเรื่องให้นักเรียนแทน (ชื่อในหน้าครูไม่เปลี่ยน)
     ถ้าครูแก้ชื่อชุดเป็นอย่างอื่น จะใช้ชื่อของครู · ชุดใหม่ที่ไม่อยู่ในรายการ ใช้คำอธิบายชุดแทน */
  const TOPIC = {
    "set-28b428c0": "บวก ลบ คูณ หารระคน", "set-94ccd3e8": "โจทย์ปัญหาทศนิยม", "set-f357bae9": "โจทย์ปัญหาอัตราส่วน",
    "set-69c94b87": "โจทย์ปัญหาร้อยละ", "set-0977b56c": "เปรียบเทียบและเรียงลำดับเศษส่วน", "set-78acbbb7": "แบบรูปของจำนวน",
    "set-ff5f40da": "โจทย์ปัญหาเรื่องเวลา", "set-bfabfeb8": "โจทย์ปัญหาความยาว", "set-4eed435c": "โจทย์ปัญหาน้ำหนัก",
    "set-7e62537f": "ปริมาตรทรงสี่เหลี่ยมมุมฉาก", "set-e33fa6b3": "ความยาวรอบรูปและพื้นที่รูปหลายเหลี่ยม", "set-37b5d671": "ความยาวรอบวงและพื้นที่วงกลม",
    "set-4aea7a9c": "ชนิดและสมบัติของรูปสี่เหลี่ยม", "set-9fb93f56": "การอ่านกราฟเส้น", "set-86994fba": "แผนภูมิรูปวงกลม",
  };
  const topicOf = (id, title, desc) => (/^\s*มาตรฐาน/.test(title) ? TOPIC[id] || String(desc || "").trim() || title : title);
  const groupLabel = (ind, code) => (ind && ind.isSet ? topicOf(code.slice(4), ind.text, ind.description) : code);
  async function loadSubject(id) {
    if (!subjectCache[id]) {
      try { subjectCache[id] = await fromApi(`action=subject&s=${enc(id)}`); }
      catch { subjectCache[id] = await (await fetch(`data/${id}.json?v=${DATA_V}`)).json(); }
    }
    return subjectCache[id];
  }
  const subjMeta = (id) => SUBJECTS.find((s) => s.id === id);

  const runId = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  // ---------- เลือกชั้น / เลือกชื่อ ก่อนเริ่มเล่นทุกครั้ง ----------
  let studentsP = null;
  function loadStudents() {
    if (!studentsP) studentsP = fromApi("action=students").catch((e) => { studentsP = null; throw e; });
    return studentsP;
  }
  const stuLabel = (st) => (st ? `${st.class} เลขที่ ${st.no} ${st.first}` : "");
  /** เลือกชื่อนักเรียน — subj กำหนดชั้นที่เลือกได้ (O-NET ป.4–6, NT ป.3, RT ป.1)
   *  ถ้าชั้นนั้นยังไม่มีรายชื่อ ให้ "ทดลองทำ" ได้ (คืน {guest:true} ไม่บันทึกคะแนน) */
  function pickStudent(subj) {
    const only = subj ? examOf(subj).classes : null;
    return new Promise((resolve) => {
      const body = h("div", { class: "sp-body" });
      const title = h("h3", {}, "เลือกชั้นเรียน");
      const sub = h("p", {}, "เลือกชั้นแล้วแตะชื่อของตัวเอง");
      const close = (v) => { overlay.remove(); document.removeEventListener("keydown", onKey); resolve(v); };
      const onKey = (e) => { if (e.key === "Escape") close(null); };
      document.addEventListener("keydown", onKey);
      const showClasses = (data) => {
        title.textContent = "เลือกชั้นเรียน"; sub.textContent = "เลือกชั้นแล้วแตะชื่อของตัวเอง";
        body.replaceChildren(h("div", { class: "sp-classes" }, data.classes.map((c) =>
          h("button", { class: "sp-class", onclick: () => showNames(data, c) }, h("b", {}, c.class), h("span", {}, `${c.students.length} คน`)))));
      };
      const showNames = (data, c) => {
        title.textContent = `นักเรียนชั้น ${c.class}`; sub.textContent = "แตะชื่อของตัวเอง";
        body.replaceChildren(
          h("div", { class: "sp-names" }, c.students.map((st) =>
            h("button", { class: "sp-name", onclick: () => close({ ...st, class: c.class }) }, h("span", { class: "sp-no" }, st.no), h("span", {}, st.first)))),
          h("button", { class: "sp-back", onclick: () => showClasses(data) }, "‹ เปลี่ยนชั้น"));
        body.scrollTop = 0;
      };
      const overlay = h("div", { class: "pin-overlay", onclick: (e) => { if (e.target === overlay) close(null); } },
        h("div", { class: "pin-card sp-card", role: "dialog", "aria-modal": "true", "aria-label": "เลือกชื่อนักเรียน" },
          title, sub, body,
          h("button", { class: "btn tinted sp-cancel", onclick: () => close(null) }, "ยกเลิก")));
      body.append(h("div", { class: "sp-wait" }, "กำลังโหลดรายชื่อ…"));
      document.body.append(overlay);
      loadStudents().then((d0) => {
        const d = only ? { classes: d0.classes.filter((c) => only.includes(c.class)) } : d0;
        if (!d.classes.length) {
          title.textContent = "ยังไม่มีรายชื่อนักเรียน"; sub.textContent = "";
          body.replaceChildren(h("div", { class: "sp-wait" }, `ยังไม่มีรายชื่อนักเรียนชั้น ${only ? only.join(", ") : ""} ให้ครูเพิ่มที่หน้าครู`),
            only ? h("button", { class: "btn sp-guest", onclick: () => close({ guest: true, id: "", class: only[0], no: 0, first: "ผู้ทดลอง" }) }, "ทดลองเล่น (ไม่บันทึกคะแนน)") : null);
        } else if (d.classes.length === 1) showNames(d, d.classes[0]);
        else showClasses(d);
      }).catch(() => body.replaceChildren(h("div", { class: "sp-wait" }, "โหลดรายชื่อไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่")));
    });
  }

  // ---------- บันทึกคะแนน ----------
  async function postScore(payload) {
    const r = await fetch(API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "score", payload }) });
    const d = await r.json();
    if (!d.ok) throw new Error(d.error);
    return d.data;
  }

  // ---------- เล่มข้อสอบ (ครูอัปโหลดในหน้าครู) ----------
  const fsize = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB");
  function bookRows(books, showSubject) {
    return h("div", { class: "group" }, books.map((b) => {
      const meta = subjMeta(b.subject) || { color: "#8E8E93", name: b.subject };
      return h("a", { class: "row book-row", href: b.url, target: "_blank", rel: "noopener", "aria-label": `ดาวน์โหลด ${b.title}` },
        h("span", { class: `book-ic ${b.ext === "pdf" ? "pdf" : "doc"}` }, b.ext === "pdf" ? "PDF" : "DOC"),
        h("span", { class: "row-body" }, h("div", { class: "row-title" }, b.title),
          h("div", { class: "row-sub" }, [showSubject ? meta.name : "", fsize(b.size)].filter(String).join(" · "))),
        h("span", { class: "book-dl", style: `color:${meta.color}`, html: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' }));
    }));
  }

  // ---------- screens ----------
  // ---------- ปุ่มเข้าหน้าครู (รหัสตรวจที่เซิร์ฟเวอร์ ไม่อยู่ในหน้าเว็บ) ----------
  const ADMIN_URL = "admin/";
  async function adminLogin(pin) {
    const r = await fetch(API_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "login", payload: { pin, name: localStorage.getItem("onet_name") || "" } }) });
    const d = await r.json();
    if (!d.ok) throw new Error(d.error);
    sessionStorage.setItem("onet_tok", d.data.token);
  }
  function adminButton() {
    return h("button", { class: "admin-btn", onclick: openAdminPin, "aria-label": "เข้าหน้าครู" },
      h("span", { html: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>' }),
      "Admin (ครู)");
  }
  function openAdminPin() {
    const input = h("input", { class: "pin-input", type: "password", inputmode: "numeric", maxlength: "6", autocomplete: "off", placeholder: "••••••", "aria-label": "รหัสครู 6 หลัก" });
    const msg = h("div", { class: "pin-msg", role: "alert" });
    const close = () => overlay.remove();
    const submit = async () => {
      const v = input.value.trim().replace(/[๐-๙]/g, (d) => "๐๑๒๓๔๕๖๗๘๙".indexOf(d));
      if (!v) return;
      msg.textContent = "กำลังตรวจรหัส…";
      try {
        await adminLogin(v);
        close();
        location.href = ADMIN_URL;
      } catch (err) {
        msg.textContent = err.message === "Failed to fetch" ? "เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง" : err.message;
        input.value = "";
        input.classList.remove("shake"); void input.offsetWidth; input.classList.add("shake");
        input.focus();
      }
    };
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); if (e.key === "Escape") close(); });
    const overlay = h("div", { class: "pin-overlay", onclick: (e) => { if (e.target === overlay) close(); } },
      h("div", { class: "pin-card", role: "dialog", "aria-modal": "true", "aria-label": "เข้าสู่หน้าครู" },
        h("div", { class: "pin-icon", html: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="#fff" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="#fff" stroke-width="2"/></svg>' }),
        h("h3", {}, "สำหรับครู"),
        h("p", {}, "ใส่รหัส 6 หลัก เพื่อเข้าไปจัดการข้อสอบ"),
        input, msg,
        h("div", { class: "pin-actions" },
          h("button", { class: "btn tinted", onclick: close }, "ยกเลิก"),
          h("button", { class: "btn", onclick: submit }, "เข้าสู่ระบบ")),
        h("p", { class: "pin-note" }, "รหัสตรวจที่เซิร์ฟเวอร์ ใช้ได้ 6 ชั่วโมงต่อการเข้าหนึ่งครั้ง")));
    document.body.append(overlay);
    setTimeout(() => input.focus(), 50);
  }

  // ---------- เกียรติบัตร (กติกาตรงกับ gas/api/Certs.js) ----------
  const CERT_PASS = 75;
  const openCert = (c) => (window.OnetCert ? OnetCert.open(c) : toast("โหลดระบบเกียรติบัตรไม่สำเร็จ ลองรีเฟรชหน้า"));
  const certName = (x) => { const m = subjMeta(x.subject); return m ? `${m.name}${m.exam ? ` ${EXAMS[m.exam].tag}` : ""}` : x.subject_th; };
  const certRow = (c) => h("button", { class: "row", onclick: () => openCert(c) },
    h("span", { class: "icon cert-ic" }, "🏅"),
    h("span", { class: "row-body" }, h("div", { class: "row-title" }, `วิชา${certName(c)}`),
      h("div", { class: "row-sub" }, `คะแนนรวม ${c.percent}% · ${c.indicator_text} · ${window.OnetCert ? OnetCert.thaiDate(c.time) : c.time}`)),
    chevron());

  /** ความคืบหน้าสู่เกียรติบัตรของวิชา (คะแนนรวมทุกด่าน ขีดที่ 75%) */
  const certProgress = (o) => h("div", { class: "cp" },
    h("div", { class: "cp-top" }, h("b", {}, `วิชา${certName(o)}`), h("span", { class: "cp-pct" }, `${o.percent}%`)),
    h("div", { class: "cp-bar", role: "img", "aria-label": `ได้ ${o.percent}% ต้องได้ ${CERT_PASS}%` }, h("i", { style: `width:${Math.min(100, o.percent)}%` }), h("em", { style: `left:${CERT_PASS}%` })),
    h("div", { class: "cp-sub" }, `ชนะบอสแล้ว ${o.won} จาก ${o.stages} ด่าน · ${o.percent >= CERT_PASS ? "ถึงเกณฑ์แล้ว เล่นอีก 1 รอบเพื่อรับเกียรติบัตร" : `อีก ${CERT_PASS - o.percent}% ได้เกียรติบัตร`}`));

  /** กล่องเกียรติบัตร / ความคืบหน้า ที่แสดงในหน้าจบเกม */
  function certBox(d, student) {
    const c = d && d.certs && d.certs[0];
    if (!c) return d && d.progress ? h("div", { class: "cert-win soft" }, h("div", { class: "cp-head" }, "🏅 เส้นทางสู่เกียรติบัตร"), certProgress(d.progress)) : null;
    return h("div", { class: "cert-win" },
      h("div", { class: "cw-head" }, h("span", { class: "cc-medal", "aria-hidden": "true" }, "🏅"),
        h("div", {}, h("b", {}, c.isNew ? "ยินดีด้วย! ได้รับเกียรติบัตร" : "วิชานี้ได้เกียรติบัตรแล้ว"),
          h("span", {}, c.isNew ? `${student.first} ได้คะแนนรวมวิชา${certName(c)} ถึง ${CERT_PASS}% แล้ว` : "เปิดดู บันทึกรูป หรือพิมพ์ซ้ำได้"))),
      h("button", { class: "cw-item", onclick: () => openCert(c) },
        h("span", { class: "cw-code" }, `วิชา${certName(c)}`), h("span", { class: "cw-pct" }, `${c.percent}%`), h("span", { class: "cw-go" }, "ดูเกียรติบัตร ›")));
  }

  async function screenCerts() {
    setNav({ title: "เกียรติบัตรของฉัน", back: "#/", backLabel: "หน้าแรก" });
    const box = h("div");
    const how = h("p", { class: "section-footer" }, `วิธีได้รับ: วิชาละ 1 ใบ เมื่อคะแนนรวมทั้งวิชาถึง ${CERT_PASS}% คิดจากรอบที่ดีที่สุดของทุกด่าน ด่านที่ยังไม่ชนะบอสนับเป็น 0 เล่นซ้ำเพื่อเพิ่มคะแนนได้`);
    const show = async (st) => {
      if (!st) return go("#/");
      box.replaceChildren(h("div", { class: "sp-wait" }, "กำลังโหลดเกียรติบัตร…"));
      try {
        const d = await fromApi(`action=certs&student=${encodeURIComponent(st.id)}`);
        if (d.error) throw new Error(d.error);
        const list = d.certs || [], got = list.map((c) => c.subject);
        const todo = (d.progress || []).filter((o) => !got.includes(o.subject) && subjMeta(o.subject) && examOf(o.subject).classes.includes(st.class));
        box.replaceChildren(...[
          h("div", { class: "cert-who" }, h("span", {}, stuLabel(st)), h("button", { class: "linkbtn", onclick: async () => show(await pickStudent()) }, "เปลี่ยนชื่อ")),
          list.length ? [h("div", { class: "section-header" }, `ได้รับแล้ว ${list.length} ใบ`), h("div", { class: "group" }, list.map(certRow)),
            h("p", { class: "section-footer" }, "แตะเพื่อดู บันทึกรูป หรือพิมพ์เกียรติบัตร")] : null,
          todo.length ? [h("div", { class: "section-header" }, list.length ? "วิชาที่กำลังสะสม" : "ยังไม่มีเกียรติบัตร สะสมคะแนนได้เลย"),
            h("div", { class: "cp-list" }, todo.map((o) => h("button", { class: "cp-card", style: lookCss(o.subject), onclick: () => go(`#/s/${o.subject}`) }, certProgress(o))))] : null,
          !list.length && !todo.length ? h("div", { class: "q-card empty-cert" }, h("div", { class: "cc-medal big" }, "🏅"), h("h3", {}, "ยังไม่มีเกียรติบัตร"),
            h("button", { class: "btn", onclick: () => go("#/") }, "ไปเลือกวิชา")) : null,
          how].flat().filter(Boolean));
      } catch (err) {
        box.replaceChildren(h("p", { class: "subtitle" }, "โหลดเกียรติบัตรไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่"), h("button", { class: "btn", onclick: () => show(st) }, "ลองใหม่"));
      }
    };
    render(h("h1", { class: "large-title" }, "เกียรติบัตรของฉัน"), box, footer());
    show(await pickStudent()); // เครื่องใช้ร่วมกัน: เลือกชื่อทุกครั้ง
  }

  const titleArt = (img) => (window.OnetLobby ? OnetLobby.art(img) : img);
  async function screenHome() {
    setNav({});
    navRight.replaceChildren(adminButton());
    const idx = await loadIndex();
    const enabled = Object.fromEntries(idx.subjects.map((s) => [s.subject, s]));
    const ready = idx.subjects.reduce((a, s) => a + s.indicators.reduce((b, i) => b + i.count, 0), 0);
    const yrs = [...new Set(idx.subjects.flatMap((s) => s.indicators.flatMap((i) => i.years || [])).map(Number).filter((y) => y > 2500))].sort();
    if (yrs.length) yearRange = yrs[0] === yrs[yrs.length - 1] ? String(yrs[0]) : `${yrs[0]}–${yrs[yrs.length - 1]}`;
    const svg = (d) => h("span", { class: "ic", html: `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">${d}</svg>` });
    const infoRow = (icon, color, title, sub, href) => h(href ? "a" : "div",
      { class: "row info", href, target: href ? "_blank" : null, rel: href ? "noopener" : null },
      h("span", { class: "icon", style: `background:${color}` }, icon),
      h("span", { class: "row-body" }, h("div", { class: "row-sub" }, title), h("div", { class: "row-title small" }, sub)),
      href ? chevron() : null);

    render(
      h("section", { class: "lobby" },
        h("h1", {}, titleArt(h("img", { src: "img/title.webp", srcset: "img/title_m.webp 900w, img/title.webp 1536w", sizes: "(max-width: 600px) 115vw, 900px", width: 1536, height: 1024, alt: "ผจญภัยคลังข้อสอบ", fetchpriority: "high" }))),
        h("div", { class: "lobby-bar" },
          h("div", { class: "lobby-school" }, SCHOOL.name),
          h("div", { class: "lobby-chips" },
            h("span", {}, h("b", {}, ready), " ข้อ"),
            h("span", {}, h("b", {}, "O-NET · NT · RT"))))),
      ["onet", "nt", "rt"].map((ex) => [
        h("div", { class: "section-header exam-h" }, h("b", {}, EXAMS[ex].label), h("span", {}, EXAMS[ex].sub)),
        h("div", { class: "subject-grid" }, SUBJECTS.filter((s) => (s.exam || "onet") === ex).map((s) => {
          const on = enabled[s.id];
          const n = on && on.sets ? on.sets.reduce((a, t) => a + t.count, 0) : 0;
          const ns = on && on.sets ? on.sets.length : 0;
          return h("button", { class: `subject-tile${on && ns ? "" : " off"}`, disabled: !(on && ns), style: lookCss(s.id), onclick: () => go(`#/s/${s.id}`) },
            monImg(s.id),
            h("span", { class: "st-name" }, s.name),
            h("span", { class: "st-sub" }, on && ns ? `${ns} ด่าน · ${n} ข้อ` : "ยังไม่เปิด"),
            h("span", { class: "st-play" }, on && ns ? "เล่น" : "เร็ว ๆ นี้"));
        }))]).flat(),
      h("button", { class: "cert-cta", onclick: () => go("#/c") },
        h("span", { class: "cc-medal", "aria-hidden": "true" }, "🏅"),
        h("span", { class: "cc-body" }, h("b", {}, "เกียรติบัตรของฉัน"), h("span", {}, `สะสมคะแนนรวมทั้งวิชาให้ถึง ${CERT_PASS}% รับเกียรติบัตรวิชาละ 1 ใบ`)),
        chevron()),
      bookButton(),
      (idx.books || []).length ? [h("div", { class: "section-header" }, "ดาวน์โหลดเล่มข้อสอบ"), bookRows(idx.books, true),
        h("p", { class: "section-footer" }, "แตะเพื่อดาวน์โหลดไปอ่านหรือพิมพ์ฝึกทำ")] : null,
      h("div", { class: "section-header" }, "วิธีเล่น"),
      h("div", { class: "steps" },
        [["1", "เลือกวิชาและด่าน"], ["2", "เลือกชั้น ชื่อ และตัวละคร"], ["3", "ตอบถูกเพื่อฟันสัตว์ประหลาด ชนะบอสใหญ่"]]
          .map(([n, t]) => h("div", { class: "step" }, h("span", { class: "step-n" }, n), h("span", {}, t)))),
      h("p", { class: "section-footer" }, "ก่อนเริ่มเล่น เลือกชั้นและชื่อของตัวเอง ระบบจะบันทึกคะแนนให้ครูดู"),
      h("div", { class: "section-header" }, "ข้อมูลโรงเรียน"),
      h("div", { class: "group" },
        infoRow(svg('<path d="M3 10 12 4l9 6M5 10v9h14v-9M10 19v-5h4v5" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>'), "#5856D6", "สังกัด", SCHOOL.orgFull),
        infoRow(svg('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="9.5" r="2.5" fill="#fff"/>'), "#FF3B30", "ที่อยู่", SCHOOL.address,
          "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(SCHOOL.name + " " + SCHOOL.district)),
        infoRow(svg('<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v7h4v-7h3l1-4h-4V8z" fill="#fff"/>'), "#1877F2", "Facebook", "n.tb.school", SCHOOL.facebook)),
      footer(),
    );
  }

  /** เลือกชื่อทุกครั้งก่อนเล่น (เครื่องใช้ร่วมกัน) */
  async function playSet(subj, code) {
    if (isSet(code)) loadSet(code.slice(4)).catch(() => {}); // โหลดข้อสอบรอไว้ระหว่างเลือกชื่อ
    const student = await pickStudent(subj);
    if (!student) return;
    sessionStorage.setItem("onet_game_stu", JSON.stringify(student));
    go(`#/g/${subj}/${enc(code)}`);
  }

  async function screenSubject(subj) {
    const meta = subjMeta(subj);
    let idx = await loadIndex();
    if (!idx.subjects.some((x) => x.subject === subj)) { await refreshIndex(); idx = await loadIndex(); } // วิชาที่เพิ่งเปิดใหม่
    const s = idx.subjects.find((x) => x.subject === subj);
    loadStudents().catch(() => {}); // โหลดรายชื่อรอไว้
    if (!s) return go("#/");
    setNav({ title: meta.name, back: "#/", backLabel: "วิชา" });
    const sets = (s.sets || []).map((t) => { const name = topicOf(t.id, t.title, t.description); return name === t.title ? t : { ...t, title: name, code: t.title }; }), here = location.hash;
    // ธงและดาวของนักเรียนที่เลือกชื่อไว้ล่าสุดในแท็บนี้
    let st = null;
    try { st = JSON.parse(sessionStorage.getItem("onet_game_stu")); } catch { /* ไม่มี */ }
    if (st && (st.guest || !examOf(subj).classes.includes(st.class))) st = null;
    const fresh = sessionStorage.getItem("onet_fresh"); sessionStorage.removeItem("onet_fresh");
    const mapBox = h("div"), prog = h("p"), bar = h("i"), who = h("button", { class: "wm-who", onclick: async () => {
      const x = await pickStudent(subj); if (!x || x.guest) return;
      sessionStorage.setItem("onet_game_stu", JSON.stringify(x)); st = x; show(); } });
    const draw = (marks) => {
      const won = sets.filter((t) => marks[t.id]).length;
      prog.textContent = st ? `พิชิตแล้ว ${won} จาก ${sets.length} เกาะ` : (sets.length > 1 ? `${sets.length} เกาะ เลือกเกาะไหนก่อนก็ได้` : "แตะที่เกาะเพื่อเริ่มเล่น");
      bar.style.width = won / sets.length * 100 + "%"; bar.parentNode.hidden = !st;
      who.textContent = st ? `แผนที่ของ ${stuLabel(st)} · เปลี่ยนชื่อ` : "เลือกชื่อ เพื่อดูดาวของฉัน";
      const map = OnetMap.build({ sets, theme: subj, marks, fresh,
        mon: (k) => monPic(monOfSet(subj, k, sets.length), k * 2, "xMidYMax"), onPick: (k) => stageCard(subj, sets, k, marks[sets[k].id]) });
      map.style.cssText += ";" + lookCss(subj);
      mapBox.replaceChildren(map); map.place();
      return map;
    };
    const show = () => {
      const local = starsOf(st), me = st;
      draw(local);
      if (st) fromApi(`action=certs&student=${enc(st.id)}`).then((d) => { // ดาวจากคะแนนที่บันทึกไว้ เล่นจากเครื่องไหนก็เห็น
        if (location.hash !== here || st !== me) return;
        const far = ((d.progress || []).find((o) => o.subject === subj) || {}).marks || {}, all = { ...local };
        Object.keys(far).forEach((id) => { all[id] = better(all[id], far[id]); });
        if (JSON.stringify(all) !== JSON.stringify(local)) { saveStars(st, all); draw(all); }
      }).catch(() => {});
    };
    if (sets.length) setTimeout(() => { // กลับมาจากเกมที่เพิ่งชนะ: เลื่อนไปที่เกาะนั้น
      const n = mapBox.querySelector(".wm-node.fresh");
      if (st && n && location.hash === here && n.getBoundingClientRect().bottom > innerHeight) n.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }, 350);
    render(
      h("section", { class: "world", style: lookCss(subj) },
        h("span", { class: "w-exam" }, examOf(subj).label),
        h("h1", { class: "large-title" }, meta.name),
        sets.length ? [prog, h("div", { class: "wm-bar" }, bar), who] : h("p", {}, "ยังไม่มีด่านที่เปิดให้เล่น"),
        monImg(subj)),
      sets.length ? mapBox : null,
      (idx.books || []).filter((b) => b.subject === subj).length ? [h("div", { class: "section-header" }, "ดาวน์โหลดเล่มข้อสอบ"), bookRows(idx.books.filter((b) => b.subject === subj), false)] : null,
      sets.length ? bookButton() : null,
      footer(),
    );
    if (sets.length) show();
  }

  // ดาวของนักเรียนแต่ละคน (จำไว้ในเครื่องด้วย แผนที่จะได้ขึ้นทันทีไม่ต้องรอเน็ต)
  const starsOf = (st) => { try { return (st && JSON.parse(localStorage.getItem("onet_marks_" + st.id))) || {}; } catch { return {}; } };
  const better = (a, b) => (!a || OnetMap.right(b) > OnetMap.right(a) ? b : a); // เก็บรอบที่ถูกมากที่สุด
  const saveStars = (st, all) => { try { localStorage.setItem("onet_marks_" + st.id, JSON.stringify(all)); } catch { /* เต็ม/ปิดไว้ */ } };

  /** แตะด่านบนแผนที่ → การ์ดรายละเอียดด่าน แล้วค่อยเริ่มเล่น */
  function stageCard(subj, sets, k, mark) {
    const t = sets[k], from = document.activeElement;
    const close = () => { ov.remove(); document.removeEventListener("keydown", onKey); if (from) from.focus({ preventScroll: true }); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    const play = h("button", { class: "btn gold", onclick: () => { close(); playSet(subj, "set:" + t.id); } }, mark ? "เล่นอีกครั้ง" : "เริ่มเล่น");
    const ov = h("div", { class: "pin-overlay", onclick: (e) => { if (e.target === ov) close(); } },
      h("div", { class: "pin-card wm-card", role: "dialog", "aria-modal": "true", "aria-label": t.title, style: lookCss(subj) },
        monPic(monOfSet(subj, k, sets.length), 0, "xMidYMax"),
        h("span", { class: "wm-lv" }, `${t.count} ข้อ`),
        h("h3", {}, OnetMap.glue(t.title)), t.description && t.description !== t.title ? h("p", {}, t.description) : null, t.code ? h("p", { class: "wm-code" }, OnetMap.glue(t.code)) : null,
        mark ? [h("div", { html: OnetMap.starRow(t.count, mark) }), h("div", { class: "wm-ok" }, `ตอบถูก ${OnetMap.right(mark)} จาก ${t.count} ข้อ`)] : null,
        play, h("button", { class: "btn tinted", onclick: close }, "ดูแผนที่ต่อ")));
    document.addEventListener("keydown", onKey); document.body.append(ov); play.focus();
  }

  const footer = () => h("p", { class: "footer-note" }, h("b", {}, SCHOOL.name), h("br"), `ข้อสอบ O-NET ป.6 ปีการศึกษา ${yearRange} จากสถาบันทดสอบทางการศึกษาแห่งชาติ (สทศ.)`, h("br"), "คำอธิบายเฉลยและตัวชี้วัดจัดทำเพื่อการฝึกในโรงเรียน");

  // ---------- โหมดเกม ----------
  /** ชนะบอส: ปักธงบนแผนที่ · ดาว 1 ดวงต่อ 1 ข้อ ข้อที่เคยตอบผิดในรอบนั้นเป็นดาวเทา เก็บรอบที่ดีที่สุด */
  function keepStars(st, id, r, qs) {
    const all = starsOf(st); all[id] = better(all[id], qs.map((q) => (r.wrong.includes(q.id) ? 0 : 1)).join("")); saveStars(st, all);

    sessionStorage.setItem("onet_fresh", id);
  }
  // ---------- สมุดสะสมปีศาจ ----------
  /* การ์ดนับจากด่านที่เคยชนะ (ฐานข้อมูลครู เล่นจากเครื่องไหนก็เห็น): บอสของด่าน = การ์ดทอง, ลูกน้องประจำด่าน = การ์ดธรรมดา
     + ตัวที่ปราบได้ในรอบที่แพ้ จำไว้ในเครื่องนี้ (onet_mons_<รหัส>) */
  const monsOf = (st) => { try { return JSON.parse(localStorage.getItem("onet_mons_" + st.id)) || {}; } catch { return {}; } };
  async function pullMarks(st) {
    const d = await fromApi(`action=certs&student=${enc(st.id)}`); if (d.error) throw new Error(d.error);
    const all = starsOf(st);
    (d.progress || []).forEach((o) => Object.entries(o.marks || {}).forEach(([id, m]) => { all[id] = better(all[id], m); }));
    saveStars(st, all);
  }
  /** { slime: 0 ยังไม่เจอ | 1 ปราบแล้ว | 2 การ์ดทอง } */
  function cardRanks(st, idx) {
    const r = Object.fromEntries(OnetX.KEYS.map((k) => [k, 0])), up = (k, v) => { if (k in r) r[k] = Math.max(r[k], v); }, marks = starsOf(st);
    Object.entries(monsOf(st)).forEach(([k, v]) => up(k, v));
    idx.subjects.forEach((s) => (s.sets || []).forEach((t, i, a) => { if (!marks[t.id]) return;
      const b = monOfSet(s.subject, i, a.length).replace("mon_", ""); up(b, 2); OnetX.minions(t.id, b, OnetX.plan(t.count).normal).forEach((k) => up(k, 1)); }));
    return r;
  }
  /** จบรอบ: เก็บตัวที่ปราบได้ คืนเฉพาะการ์ดที่เพิ่งได้ใหม่หรือเพิ่งเป็นทอง */
  function keepCards(st, idx, list) {
    const had = cardRanks(st, idx), mine = monsOf(st), out = [];
    list.forEach(([key, boss]) => { const rank = boss ? 2 : 1; mine[key] = Math.max(mine[key] || 0, rank); if (rank > (had[key] || 0)) out.push({ key, rank }); });
    try { localStorage.setItem("onet_mons_" + st.id, JSON.stringify(mine)); } catch { /* เต็ม/ปิดไว้ */ }
    return out;
  }
  const bookButton = () => window.OnetX ? h("button", { class: "cert-cta book", onclick: () => go("#/m") },
    h("span", { class: "cc-medal", "aria-hidden": "true" }, h("img", { src: "img/ui/mon_dragon.webp?v=2", alt: "" })),
    h("span", { class: "cc-body" }, h("b", {}, "สมุดสะสมปีศาจ"), h("span", {}, "ปราบตัวไหนได้การ์ดตัวนั้น สะสมให้ครบทุกใบ")), chevron()) : null;
  function monCard(key, rank, where, seen) {
    const M = OnetX.MONS[key], A = window.HERO_ART, from = document.activeElement;
    const close = () => { ov.remove(); document.removeEventListener("keydown", onKey); removeEventListener("hashchange", close); if (from && from.isConnected) from.focus({ preventScroll: true }); };
    const onKey = (e) => { if (e.key === "Escape") close(); };
    const btn = h("button", { class: "btn gold", onclick: close }, "ปิด");
    const ov = h("div", { class: "pin-overlay", onclick: (e) => { if (e.target === ov) close(); } },
      h("div", { class: `pin-card mc-big r${rank}`, role: "dialog", "aria-modal": "true", "aria-label": rank ? M.n : "ปีศาจที่ยังไม่เจอ", style: OnetX.tint(key) },
        h("div", { class: "mb-pic", html: A ? A.monSVG(key) : "" }),
        h("h3", {}, rank ? M.n : "???"), h("div", { class: "mb-t" }, rank ? M.t : "ยังไม่เจอปีศาจตัวนี้"),
        h("p", {}, rank ? M.d : "", rank ? h("br") : "", rank === 2 ? "คุณมีการ์ดทองของตัวนี้แล้ว" : where ? `ชนะบอสด่าน “${where}” เพื่อรับการ์ดทอง` : rank ? "ปราบแล้ว" : seen ? `พบได้ในด่าน “${seen}”` : "ตัวนี้อยู่ในด่านของชั้นอื่น"),
        btn));
    document.addEventListener("keydown", onKey); addEventListener("hashchange", close); document.body.append(ov); btn.focus();
  }
  async function screenAlbum() {
    setNav({ title: "สมุดสะสมปีศาจ", back: "#/", backLabel: "หน้าแรก" });
    const idx = await loadIndex(), box = h("div"), here = location.hash;
    let st = null;
    try { st = JSON.parse(sessionStorage.getItem("onet_game_stu")); } catch { /* ไม่มี */ }
    if (st && st.guest) st = null;
    const draw = (note) => {
      const r = cardRanks(st, idx), subs = idx.subjects.filter((s) => examOf(s.subject).classes.includes(st.class)), gold = {}, near = {}; // near = ตัวที่เป็นลูกน้องในด่านไหน (ชั้นที่มีชุดข้อสอบน้อยเจอปีศาจไม่ครบทุกตัว) · gold = บอสที่ชั้นนี้เจอได้ → ด่านที่ควรไปเล่น
      const marks = starsOf(st);
      subs.forEach((s) => (s.sets || []).forEach((t, i, a) => { const b = monOfSet(s.subject, i, a.length).replace("mon_", ""); const at = { id: t.id, name: `${subjMeta(s.subject).name}: ${topicOf(t.id, t.title, t.description)}` };
        if (!gold[b] || (!marks[t.id] && marks[gold[b].id])) gold[b] = at; OnetX.minions(t.id, b, OnetX.plan(t.count).normal).forEach((k) => { near[k] = near[k] || at; }); }));
      const can = OnetX.KEYS.filter((k) => gold[k] || near[k] || r[k]);
      const got = OnetX.KEYS.filter((k) => r[k]).length, gk = Object.keys(gold), gg = gk.filter((k) => r[k] === 2).length;
      const bar = (label, a, b, k) => h("div", {}, label, " ", h("b", {}, a), ` / ${b}`, h("i", { style: `--w:${b ? a / b * 100 : 0}%;--k:${k}` }));
      box.replaceChildren(h("section", { class: "album" },
        h("div", { class: "al-top" }, h("span", {}, `สมุดของ ${stuLabel(st)}`), h("button", { class: "linkbtn", onclick: pick }, "เปลี่ยนชื่อ")),
        h("div", { class: "al-sum" }, bar("การ์ดที่มี", got, can.length, "#2F6BEA"), bar("การ์ดทอง", gg, gk.length, "#F5B400")),
        h("div", { class: "al-grid" }, OnetX.KEYS.map((k) => { const c = OnetX.card(k, r[k], { tag: "button", hint: can.includes(k) ? "" : "ด่านชั้นอื่น" }); c.type = "button"; c.onclick = () => monCard(k, r[k], gold[k] && gold[k].name, near[k] && near[k].name); return c; })),
        h("p", { class: "al-how" }, note ? [note, h("br")] : null, "ปราบปีศาจตัวไหนในเกม ได้การ์ดตัวนั้น ", h("b", {}, "ชนะตอนที่มันเป็นบอส ได้การ์ดทอง"), " แตะการ์ดเพื่อดูว่าต้องไปด่านไหน")));
    };
    const show = () => { const me = st; draw(); pullMarks(st).then(() => { if (location.hash === here && st === me) draw(); }, () => { if (location.hash === here && st === me) draw("ยังโหลดคะแนนล่าสุดไม่ได้ แสดงเท่าที่จำไว้ในเครื่องนี้"); }); };
    const ask = () => box.replaceChildren(h("div", { class: "q-card empty-cert" }, h("h3", {}, "เลือกชื่อเพื่อเปิดสมุดของตัวเอง"), h("button", { class: "btn", onclick: pick }, "เลือกชื่อ")));
    async function pick() { const x = await pickStudent(); if (location.hash !== here) return; if (!x || x.guest) { if (!st) ask(); return; } st = x; sessionStorage.setItem("onet_game_stu", JSON.stringify(x)); show(); }
    render(h("h1", { class: "large-title" }, "สมุดสะสมปีศาจ"), box, footer());
    if (st) show(); else ask();
  }
  let saving = 0; // กำลังส่งคะแนนอยู่กี่รายการ (ห้ามโหลดหน้าใหม่ระหว่างนี้)
  async function screenGame(subj, code) {
    const ind = await getGroup(subj, code);
    if (!ind) return go(`#/s/${subj}`);
    setNav({ title: "โหมดเกม", back: `#/s/${subj}`, backLabel: "ออก", always: true, compact: true });
    const box = h("div");
    render(box);
    let student = null;
    try { student = JSON.parse(sessionStorage.getItem("onet_game_stu")); } catch { /* ไม่มี */ }
    if (!student) { student = await pickStudent(subj); if (!student) return go(`#/s/${subj}`); sessionStorage.setItem("onet_game_stu", JSON.stringify(student)); }
    const idx0 = await loadIndex(); if (!student.guest) pullMarks(student).catch(() => {}); // รู้ว่าเคยได้การ์ดใบไหนแล้วบ้าง
    const sets = (idx0.subjects.find((x) => x.subject === subj) || {}).sets || [], k = sets.findIndex((t) => "set:" + t.id === code);
    const title = ind.isSet ? groupLabel(ind, code) : `${code} ${ind.text}`;
    window.OnetGame.start(box, { questions: ind.questions, title, bg: { math: "math", nt_math: "math", science: "science", technology: "tech" }[subj] || "lang", boss: k < 0 ? "" : monOfSet(subj, k, sets.length).replace("mon_", ""), setId: k < 0 ? "" : code.slice(4), onCards: (list) => (student.guest ? [] : keepCards(student, idx0, list)), student: student.guest ? "ทดลองเล่น (ไม่บันทึกคะแนน)" : stuLabel(student), onExit: () => go(`#/s/${subj}`),
      onFinish: (r) => (r.win && !student.guest && ind.isSet && keepStars(student, code.slice(4), r, ind.questions), student.guest) ? Promise.resolve({ saved: false }) : (saving++, postScore({ run_id: runId(), student_id: student.id, subject: subj, group: code, group_title: title, mode: "game",
        score: r.correct, total: Math.max(1, r.answered), wrong: r.wrong, qids: r.asked, win: r.win, seconds: r.seconds })
        .then((d) => ({ saved: true, node: certBox(d, student) }))).finally(() => { saving--; }) });
  }

  // ---------- router ----------
  if (window.OnetSpeak) OnetSpeak.setApi(API_URL);

  const onListPage = () => /^(#\/?|#\/s\/.*)?$/.test(location.hash); // หน้าแรก/หน้าเลือกด่าน
  async function route() {
    if (window.OnetSpeak) OnetSpeak.stop();
    const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
    try {
      if (parts[0] === "s") await screenSubject(parts[1]);
      else if (["i", "q", "r"].includes(parts[0]) && subjMeta(parts[1])) location.replace(`#/s/${parts[1]}`); // ลิงก์เก่าของโหมดทำข้อสอบธรรมดา
      else if (parts[0] === "g") await screenGame(parts[1], parts[2]);
      else if (parts[0] === "c") await screenCerts();
      else if (parts[0] === "m") await screenAlbum();
      else await screenHome();
    } catch (err) {
      console.error(err);
      render(h("h1", { class: "large-title" }, "โหลดไม่สำเร็จ"), h("p", { class: "subtitle" }, "ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง"),
        h("button", { class: "btn", onclick: route }, "ลองใหม่"));
    }
    window.scrollTo(0, 0);
    onScroll();
  }
  const onScroll = () => navbar.classList.toggle("scrolled", window.scrollY > 24);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("hashchange", route);
  route();

  // ---------- เว็บมีรุ่นใหม่ → โหลดให้เอง ----------
  // เทียบเลขรุ่นไฟล์ (?v=) ในหน้าที่เปิดอยู่กับหน้าล่าสุดบนเว็บ · โหลดใหม่เฉพาะหน้าแรก/หน้าเลือกด่าน ไม่แทรกตอนเล่น ตอนเลือกชื่อ หรือตอนส่งคะแนน
  const verOf = (doc) => [...doc.querySelectorAll('script[src*="?v="], link[rel="stylesheet"][href*="?v="]')].map((e) => e.getAttribute("src") || e.getAttribute("href")).join("|");
  const myVer = verOf(document);
  const canReload = () => onListPage() && !saving && !document.querySelector(".pin-overlay");
  let lastCheck = 0;
  async function checkVersion() {
    if (!canReload() || Date.now() - lastCheck < 60000) return;
    lastCheck = Date.now();
    try {
      const r = await fetch(location.pathname, { cache: "reload" });
      if (!r.ok) return;
      const v = verOf(new DOMParser().parseFromString(await r.text(), "text/html"));
      if (!v || v === myVer) return;
      if (sessionStorage.getItem("onet_ver") === v) return; // เคยโหลดเพื่อรุ่นนี้แล้ว ไม่วนซ้ำ
      if (!canReload()) { lastCheck = 0; return; } // เพิ่งกดเข้าเกมพอดี ไว้เช็กใหม่ตอนออกมา
      sessionStorage.setItem("onet_ver", v);
      location.reload();
    } catch { /* ออฟไลน์: ใช้หน้าเดิมต่อ */ }
  }
  checkVersion();
  window.addEventListener("hashchange", checkVersion);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) checkVersion(); });
})();
