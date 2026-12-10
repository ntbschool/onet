/* คลังข้อสอบ O-NET ป.6 — หน้าฝึกทำข้อสอบ (นักเรียนเลือกชั้น/ชื่อก่อนสอบ แล้วบันทึกคะแนนลง Google Sheet) */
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
  // การสอบ: ชื่อที่แสดง + ชั้นที่เลือกชื่อนักเรียนได้
  const EXAMS = {
    onet: { label: "O-NET ป.6", tag: "O-NET", classes: ["ป.4", "ป.5", "ป.6"], sub: "ข้อสอบจริงย้อนหลัง จัดเป็นชุดตามตัวชี้วัด" },
    nt: { label: "NT ป.3", tag: "NT", classes: ["ป.3"], sub: "แบบทดสอบความสามารถพื้นฐานของผู้เรียนระดับชาติ ชั้น ป.3" },
    rt: { label: "RT ป.1", tag: "RT", classes: ["ป.1"], sub: "แบบประเมินความสามารถด้านการอ่าน ชั้น ป.1" },
  };
  const examOf = (subj) => EXAMS[((SUBJECTS.find((s) => s.id === subj) || {}).exam) || "onet"];
  const DATA_V = 3; // เปลี่ยนเลขเมื่ออัปเดตไฟล์ข้อมูล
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
  const TYPE_TH = { mc: "ปรนัย 4 ตัวเลือก", numeric: "ระบายตัวเลข", tf_multi: "ใช่/ไม่ใช่", order: "เรียงคำ", essay: "อัตนัย" };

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
  async function loadIndex() {
    if (!index) {
      try { index = await fromApi("action=index"); }
      catch { index = await (await fetch(`data/index.json?v=${DATA_V}`)).json(); }
    }
    return index;
  }
  const setCache = {};
  async function loadSet(id) {
    if (!setCache[id]) setCache[id] = await fromApi(`action=set&id=${enc(id)}`);
    return setCache[id];
  }
  const isSet = (code) => String(code).startsWith("set:");
  const srcLabel = (q, subj) => (q.year ? `${examOf(subj).tag} ${q.year}` + (String(q.id).startsWith("new-") || !q.no ? "" : ` · ข้อ ${q.no}`) : "ข้อสอบจากครู");
  let yearRange = "2561–2568";
  // ตัวชี้วัด หรือ ชุดข้อสอบ ที่ครูจัด (code ขึ้นต้นด้วย set:)
  async function getGroup(subj, code) {
    if (isSet(code)) { try { return (await loadSet(code.slice(4))).indicator; } catch { return null; } }
    const data = await loadSubject(subj);
    return data.indicators.find((i) => i.code === code) || null;
  }
  const groupLabel = (ind, code) => (ind && ind.isSet ? ind.text : code);
  async function loadSubject(id) {
    if (!subjectCache[id]) {
      try { subjectCache[id] = await fromApi(`action=subject&s=${enc(id)}`); }
      catch { subjectCache[id] = await (await fetch(`data/${id}.json?v=${DATA_V}`)).json(); }
    }
    return subjectCache[id];
  }
  const subjMeta = (id) => SUBJECTS.find((s) => s.id === id);

  // ---------- progress (เก็บในเครื่องเท่านั้น) ----------
  const key = (subj, code) => `onet:${subj}:${code}`;
  const loadRun = (subj, code) => { try { return JSON.parse(sessionStorage.getItem(key(subj, code))); } catch { return null; } };
  const saveRun = (subj, code, run) => sessionStorage.setItem(key(subj, code), JSON.stringify(run));

  const runId = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  function newRun(ind, { shuffle = false, only = null, student = null } = {}) {
    let order = ind.questions.map((q) => q.id);
    if (only) order = order.filter((id) => only.includes(id));
    if (shuffle) for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    return { order, answers: {}, shuffle, student, rid: runId(), started: Date.now() };
  }

  // ---------- เลือกชั้น / เลือกชื่อ ก่อนเริ่มสอบทุกครั้ง ----------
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
            only ? h("button", { class: "btn sp-guest", onclick: () => close({ guest: true, id: "", class: only[0], no: 0, first: "ผู้ทดลอง" }) }, "ทดลองทำ (ไม่บันทึกคะแนน)") : null);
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
  const CERT_PASS = 80, CERT_MIN = 3;
  const openCert = (c) => (window.OnetCert ? OnetCert.open(c) : toast("โหลดระบบเกียรติบัตรไม่สำเร็จ ลองรีเฟรชหน้า"));
  const certSub = (c) => `${c.subject_th} · ถูก ${c.correct}/${c.total} ข้อ (${c.percent}%) · ${window.OnetCert ? OnetCert.thaiDate(c.time) : c.time}`;
  const certRow = (c) => h("button", { class: "row", onclick: () => openCert(c) },
    h("span", { class: "icon cert-ic" }, "🏅"),
    h("span", { class: "row-body" }, h("div", { class: "row-title" }, `ตัวชี้วัด ${c.indicator}`), h("div", { class: "row-sub" }, certSub(c))),
    chevron());

  /** ผลรายตัวชี้วัดของรอบนี้ (นับเฉพาะเมื่อทำครบทั้งชุด) */
  function indicatorResults(ind, run) {
    const per = {};
    ind.questions.forEach((q) => {
      const k = q.indicator_main || ""; if (!k) return;
      const o = per[k] || (per[k] = { code: k, total: 0, correct: 0 });
      o.total++; if (run.answers[q.id] && run.answers[q.id].correct) o.correct++;
    });
    return Object.values(per).sort((a, b) => a.code.localeCompare(b.code, "th", { numeric: true }));
  }

  async function screenCerts() {
    setNav({ title: "เกียรติบัตรของฉัน", back: "#/", backLabel: "หน้าแรก" });
    const box = h("div");
    const how = h("p", { class: "section-footer" }, `วิธีได้รับ: ทำชุดข้อสอบให้ครบทั้งชุด ตัวชี้วัดที่มีอย่างน้อย ${CERT_MIN} ข้อในชุด และทำถูก ${CERT_PASS}% ขึ้นไป จะได้เกียรติบัตรของตัวชี้วัดนั้นทันที (โหมดเกมไม่นับ)`);
    const show = async (st) => {
      if (!st) return go("#/");
      box.replaceChildren(h("div", { class: "sp-wait" }, "กำลังโหลดเกียรติบัตร…"));
      try {
        const d = await fromApi(`action=certs&student=${encodeURIComponent(st.id)}`);
        if (d.error) throw new Error(d.error);
        const list = d.certs || [];
        box.replaceChildren(
          h("div", { class: "cert-who" }, h("span", {}, stuLabel(st)), h("button", { class: "linkbtn", onclick: async () => show(await pickStudent()) }, "เปลี่ยนชื่อ")),
          list.length
            ? [h("div", { class: "section-header" }, `ได้รับแล้ว ${list.length} ใบ`), h("div", { class: "group" }, list.map(certRow)),
              h("p", { class: "section-footer" }, "แตะเพื่อดู บันทึกรูป หรือพิมพ์เกียรติบัตร")]
            : h("div", { class: "q-card empty-cert" }, h("div", { class: "cc-medal big" }, "🏅"), h("h3", {}, "ยังไม่มีเกียรติบัตร"), h("p", {}, "ลองทำชุดข้อสอบให้ได้ 80% ขึ้นไป แล้วกลับมาดูที่นี่นะ"),
              h("button", { class: "btn", onclick: () => go("#/") }, "ไปเลือกวิชา")),
          how);
      } catch (err) {
        box.replaceChildren(h("p", { class: "subtitle" }, "โหลดเกียรติบัตรไม่สำเร็จ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่"), h("button", { class: "btn", onclick: () => show(st) }, "ลองใหม่"));
      }
    };
    render(h("h1", { class: "large-title" }, "เกียรติบัตรของฉัน"), box, footer());
    show(await pickStudent()); // เครื่องใช้ร่วมกัน: เลือกชื่อทุกครั้ง
  }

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
      h("section", { class: "school" },
        h("div", { class: "school-badge", html: SCHOOL_ICON }),
        h("div", { class: "school-name" }, SCHOOL.name),
        h("div", { class: "school-en" }, SCHOOL.nameEn),
        h("div", { class: "school-org" }, SCHOOL.org)),
      h("h1", { class: "large-title home-title" }, "คลังข้อสอบ O-NET · NT · RT"),
      h("p", { class: "subtitle" }, `ฝึกทำข้อสอบ O-NET ป.6 ย้อนหลัง ${yrs.length || ""} ปี และแนวข้อสอบ NT ป.3 · RT ป.1 จัดเป็นชุดตามตัวชี้วัด พร้อมเฉลยและคำอธิบายทุกข้อ`),
      h("div", { class: "stats-row" },
        h("div", { class: "stat-tile" }, h("b", {}, yrs.length || "-"), h("span", {}, "ปีการศึกษา", h("br"), yearRange)),
        h("div", { class: "stat-tile" }, h("b", {}, SUBJECTS.length), h("span", {}, "รายวิชา", h("br"), "O-NET · NT · RT")),
        h("div", { class: "stat-tile accent" }, h("b", {}, ready), h("span", {}, "ข้อ", h("br"), "พร้อมฝึกแล้ว"))),
      ["onet", "nt", "rt"].map((ex) => [
        h("div", { class: "section-header exam-h" }, h("b", {}, EXAMS[ex].label), " · ", EXAMS[ex].sub),
        h("div", { class: "subject-grid" }, SUBJECTS.filter((s) => (s.exam || "onet") === ex).map((s) => {
          const on = enabled[s.id];
          const n = on && on.sets ? on.sets.reduce((a, t) => a + t.count, 0) : 0;
          const ns = on && on.sets ? on.sets.length : 0;
          return h("button", { class: `subject-tile${on && ns ? "" : " off"}`, disabled: !(on && ns), style: `--c:${s.color}`, onclick: () => go(`#/s/${s.id}`) },
            h("span", { class: "icon big" }, s.glyph),
            h("span", { class: "st-name" }, s.name),
            h("span", { class: "st-sub" }, on && ns ? `${ns} ชุด · ${n} ข้อ` : "เร็ว ๆ นี้"));
        }))]).flat(),
      h("button", { class: "cert-cta", onclick: () => go("#/c") },
        h("span", { class: "cc-medal", "aria-hidden": "true" }, "🏅"),
        h("span", { class: "cc-body" }, h("b", {}, "เกียรติบัตรของฉัน"), h("span", {}, `ทำชุดข้อสอบให้ถูก ${CERT_PASS}% ขึ้นไปในตัวชี้วัดไหน รับเกียรติบัตรตัวชี้วัดนั้นทันที`)),
        chevron()),
      (idx.books || []).length ? [h("div", { class: "section-header" }, "ดาวน์โหลดเล่มข้อสอบ"), bookRows(idx.books, true),
        h("p", { class: "section-footer" }, "แตะเพื่อดาวน์โหลดไปอ่านหรือพิมพ์ฝึกทำ")] : null,
      h("div", { class: "section-header" }, "วิธีใช้"),
      h("div", { class: "steps" },
        [["1", "เลือกวิชาและชุดข้อสอบ"], ["2", "เลือกชั้นและชื่อ แล้วทำข้อสอบ"], ["3", "อ่านคำอธิบาย แล้วฝึกข้อที่ผิดซ้ำ"]]
          .map(([n, t]) => h("div", { class: "step" }, h("span", { class: "step-n" }, n), h("span", {}, t)))),
      h("p", { class: "section-footer" }, "ก่อนเริ่มสอบ เลือกชั้นและชื่อของตัวเอง ระบบจะบันทึกคะแนนให้ครูดู"),
      h("div", { class: "section-header" }, "ข้อมูลโรงเรียน"),
      h("div", { class: "group" },
        infoRow(svg('<path d="M3 10 12 4l9 6M5 10v9h14v-9M10 19v-5h4v5" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>'), "#5856D6", "สังกัด", SCHOOL.orgFull),
        infoRow(svg('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="9.5" r="2.5" fill="#fff"/>'), "#FF3B30", "ที่อยู่", SCHOOL.address,
          "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(SCHOOL.name + " " + SCHOOL.district)),
        infoRow(svg('<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v7h4v-7h3l1-4h-4V8z" fill="#fff"/>'), "#1877F2", "Facebook", "n.tb.school", SCHOOL.facebook)),
      footer(),
    );
  }

  async function screenSubject(subj) {
    const meta = subjMeta(subj);
    const idx = await loadIndex();
    const s = idx.subjects.find((x) => x.subject === subj);
    if (!s) return go("#/");
    setNav({ title: meta.name, back: "#/", backLabel: "วิชา" });
    render(
      h("h1", { class: "large-title" }, meta.name),
      h("p", { class: "subtitle" }, (s.sets || []).length ? `${s.sets.length} ชุดข้อสอบที่เปิดให้ฝึก` : "ยังไม่มีชุดข้อสอบที่เปิดให้ฝึก"),
      (s.sets || []).length ? h("div", { class: "ind-grid" }, s.sets.map((t) => {
        const code = "set:" + t.id;
        const run = loadRun(subj, code);
        const done = run ? Object.values(run.answers).filter((a) => a.checked).length : 0;
        return h("button", { class: "ind-tile set-tile", style: `--c:${meta.color}`, onclick: () => go(`#/i/${subj}/${enc(code)}`), "aria-label": `${t.title} ${t.count} ข้อ` },
          h("span", { class: "ind-top" }, h("span", { class: "icon big" }, t.count), done ? h("span", { class: "ind-done" }, `ทำแล้ว ${done}/${run.order.length}`) : null),
          h("span", { class: "ind-name" }, t.title),
          t.description ? h("span", { class: "ind-code" }, t.description) : null,
          h("span", { class: "ind-foot" }, h("span", { class: "ind-count" }, `${t.count} ข้อ`)));
      })) : null,
      (idx.books || []).filter((b) => b.subject === subj).length ? [h("div", { class: "section-header" }, "ดาวน์โหลดเล่มข้อสอบ"), bookRows(idx.books.filter((b) => b.subject === subj), false)] : null,
      footer(),
    );
  }

  async function screenIndicator(subj, code) {
    const meta = subjMeta(subj);
    const ind = await getGroup(subj, code);
    if (!ind) return go(`#/s/${subj}`);
    setNav({ title: groupLabel(ind, code), back: `#/s/${subj}`, backLabel: meta.name });
    const years = Object.entries(ind.count_by_year).filter(([y, c]) => c && y);
    let shuffle = false;
    const run = loadRun(subj, code);
    const checked = run ? Object.values(run.answers).filter((a) => a.checked).length : 0;

    const seg = h("div", { class: "segmented", role: "group", "aria-label": "ลำดับข้อ" });
    const segBtn = (label, val) => h("button", { "aria-pressed": String(shuffle === val), onclick: (e) => {
      shuffle = val; seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", "false")); e.currentTarget.setAttribute("aria-pressed", "true");
    } }, label);
    seg.append(segBtn(examOf(subj).tag === "O-NET" ? "เรียงตามปี" : "เรียงตามลำดับ", false), segBtn("สุ่มลำดับ", true));

    const start = async () => {
      const student = await pickStudent(subj);
      if (!student) return;
      saveRun(subj, code, newRun(ind, { shuffle, student: student.guest ? null : student }));
      go(`#/q/${subj}/${enc(code)}/0`);
    };
    const playGame = async () => {
      const student = await pickStudent(subj);
      if (!student) return;
      sessionStorage.setItem("onet_game_stu", JSON.stringify(student));
      go(`#/g/${subj}/${enc(code)}`);
    };
    const resume = async () => {
      if (!run.student) { const st = await pickStudent(subj); if (!st) return; run.student = st.guest ? null : st; saveRun(subj, code, run); }
      go(`#/q/${subj}/${enc(code)}/${firstUnchecked(run)}`);
    };
    render(
      h("div", { class: "hero" },
        h("div", { class: "code" }, ind.isSet ? "ชุดข้อสอบ · " + ind.questions.length + " ข้อ" : `ตัวชี้วัด ${code}`),
        h("h2", {}, ind.text),
        h("div", { class: "stats" },
          h("div", { class: "stat" }, h("b", {}, ind.questions.length), h("span", {}, "ข้อ")),
          years.length ? h("div", { class: "stat" }, h("b", {}, years.length), h("span", {}, "ปีที่ออกสอบ")) : h("div", { class: "stat" }, h("b", {}, examOf(subj).tag), h("span", {}, examOf(subj).label.split(" ")[1] || "")))),
      h("div", { class: "section-header" }, "ลำดับข้อ"),
      seg,
      h("div", { class: "btn-row" },
        h("button", { class: "btn", onclick: start }, checked ? "เริ่มใหม่" : "เริ่มทำข้อสอบ")),
      window.OnetGame && ind.questions.filter(window.OnetGame.SCORABLE).length >= 2
        ? h("div", { class: "btn-row" }, h("button", { class: "btn game-btn", onclick: playGame }, "⚔️ เล่นโหมดเกม"))
        : null,
      checked && checked < run.order.length
        ? h("div", { class: "btn-row" }, h("button", { class: "btn tinted", onclick: resume }, `ทำต่อ (${checked}/${run.order.length})${run.student ? " · " + run.student.first : ""}`))
        : null,
      checked === (run && run.order.length)
        ? h("div", { class: "btn-row" }, h("button", { class: "btn tinted", onclick: () => go(`#/r/${subj}/${enc(code)}`) }, "ดูผลครั้งล่าสุด"))
        : null,
      h("p", { class: "section-footer" }, examOf(subj).tag === "O-NET" ? "ข้อสอบและเฉลยจาก สทศ. · การจับคู่ตัวชี้วัดและคำอธิบายจัดทำโดยครู เพื่อใช้ฝึกในโรงเรียน" : `แนวข้อสอบ ${examOf(subj).label} · ข้อสอบ เฉลย และคำอธิบายจัดทำโดยครู เพื่อใช้ฝึกในโรงเรียน`),
      footer(),
    );
  }
  const firstUnchecked = (run) => Math.max(0, run.order.findIndex((id) => !(run.answers[id] && run.answers[id].checked)));

  async function screenQuestion(subj, code, i) {
    const ind = await getGroup(subj, code);
    if (!ind) return go(`#/s/${subj}`);
    let run = loadRun(subj, code);
    if (!run) { run = newRun(ind); saveRun(subj, code, run); }
    i = Math.min(Math.max(0, i), run.order.length - 1);
    const q = ind.questions.find((x) => x.id === run.order[i]);
    const n = run.order.length;
    const st = run.answers[q.id] || (run.answers[q.id] = { value: null, checked: false, correct: false });
    setNav({ title: `ข้อ ${i + 1}`, back: `#/i/${subj}/${enc(code)}`, backLabel: groupLabel(ind, code), right: `${i + 1}/${n}`, always: true });

    const isLast = i === n - 1;
    const nextBtn = h("button", { class: "btn" });
    const card = h("article", { class: "q-card" });
    const answerArea = h("div");
    const fbArea = h("div");

    function renderAnswerArea() {
      answerArea.replaceChildren();
      if (q.type === "mc") {
        const correct = Array.isArray(q.answer) ? q.answer : [q.answer];
        answerArea.append(h("div", { class: "choices", role: "radiogroup", "aria-label": "ตัวเลือก" }, q.choices.map((c, k) => {
          const no = k + 1;
          let cls = "choice";
          if (st.checked) { if (correct.includes(no)) cls += " correct"; else if (st.value === no) cls += " wrong"; }
          else if (st.value === no) cls += " selected";
          return h("div", { class: "choice-row" }, h("button", { class: cls, role: "radio", "aria-checked": String(st.value === no), disabled: st.checked,
            onclick: () => { st.value = no; saveRun(subj, code, run); renderAnswerArea(); updateButton(); } },
          h("span", { class: "num" }, no), h("span", { html: c })), spk(q, "c" + no, c));
        })));
      } else if (q.type === "numeric") {
        const input = h("input", { type: "text", inputmode: "decimal", autocomplete: "off", placeholder: "พิมพ์คำตอบ",
          "aria-label": "คำตอบเป็นตัวเลข", value: st.value ?? "", disabled: st.checked,
          class: st.checked ? (st.correct ? "correct" : "wrong") : "",
          oninput: (e) => { st.value = e.target.value; saveRun(subj, code, run); updateButton(); },
          onkeydown: (e) => { if (e.key === "Enter" && !st.checked && String(st.value || "").trim()) check(); } });
        answerArea.append(h("div", { class: "numeric" }, h("label", {}, "คำตอบ (ตัวเลข)"), input));
        if (!st.checked) setTimeout(() => window.matchMedia("(pointer:fine)").matches && input.focus(), 50);
      } else if (q.type === "tf_multi") {
        const vals = Array.isArray(st.value) ? st.value : (st.value = q.statements.map(() => null));
        answerArea.append(h("div", { class: "choices" }, q.statements.map((s, k) => {
          const seg = (label, v) => {
            let cls = "tfb";
            if (st.checked) { if (q.answer[k] === v) cls += " correct"; else if (vals[k] === v) cls += " wrong"; }
            else if (vals[k] === v) cls += " selected";
            return h("button", { class: cls, disabled: st.checked, "aria-pressed": String(vals[k] === v),
              onclick: () => { vals[k] = v; saveRun(subj, code, run); renderAnswerArea(); updateButton(); } }, label);
          };
          return h("div", { class: "tfrow" }, h("div", { class: "tftext", html: s }), h("div", { class: "tfseg" }, seg("ใช่", true), seg("ไม่ใช่", false)));
        })));
      } else {
        answerArea.append(h("p", { class: "row-sub" }, "ข้อนี้ไม่ตรวจอัตโนมัติ กด “ดูเฉลย” เพื่อดูแนวคำตอบ"));
      }
    }

    function answerLabel() {
      if (q.type === "mc") return Array.isArray(q.answer) ? (q.answer.length === 4 ? "ให้คะแนนทุกตัวเลือก" : `ข้อ ${q.answer.join(", ")}`) : `ข้อ ${q.answer}`;
      if (q.type === "numeric") return String(q.answer);
      if (q.type === "tf_multi") return q.answer.map((v, k) => `${k + 1}) ${v ? "ใช่" : "ไม่ใช่"}`).join("  ");
      return "";
    }
    const isScored = () => q.type === "mc" || q.type === "numeric" || q.type === "tf_multi";
    const isReady = () => q.type === "tf_multi" ? Array.isArray(st.value) && st.value.every((v) => v !== null) : String(st.value ?? "").trim() !== "";

    function renderFeedback() {
      fbArea.replaceChildren();
      if (!st.checked) return;
      const scored = isScored();
      const ok = st.correct;
      fbArea.append(h("div", { class: `feedback ${scored ? (ok ? "ok" : "no") : "ok"}` },
        scored ? h("div", { class: "head" }, ok ? "✓ ถูกต้อง" : "✕ ยังไม่ถูก") : null,
        scored && !ok ? h("div", { class: "answer" }, `คำตอบที่ถูก: ${answerLabel()}`) : null,
        q.answer_note ? h("div", { class: "answer" }, q.answer_note) : null,
        h("div", { class: "explain" }, h("h4", {}, q.type === "essay" ? "แนวคำตอบ" : "คำอธิบาย"), h("p", {}, q.explanation || "—"))));
    }

    function check() {
      if (q.type === "mc") {
        const correct = Array.isArray(q.answer) ? q.answer : [q.answer];
        st.correct = correct.includes(st.value);
      } else if (q.type === "numeric") {
        const raw = String(st.value || "").replace(/[๐-๙]/g, (d) => "๐๑๒๓๔๕๖๗๘๙".indexOf(d)).replace(/[^\d.\-]/g, "");
        const v = /^-?\d*\.?\d+$/.test(raw) ? parseFloat(raw) : NaN;
        st.correct = !Number.isNaN(v) && Math.abs(v - Number(q.answer)) < 1e-9;
      } else if (q.type === "tf_multi") {
        st.correct = q.answer.every((v, k) => st.value[k] === v);
      } else st.correct = false;
      st.checked = true;
      saveRun(subj, code, run);
      renderAnswerArea(); renderFeedback(); updateButton(); renderDots();
      fbArea.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function updateButton() {
      const scored = isScored();
      if (!st.checked) {
        nextBtn.textContent = scored ? "ตรวจคำตอบ" : "ดูเฉลย";
        nextBtn.className = "btn";
        nextBtn.disabled = scored && !isReady();
        nextBtn.onclick = check;
      } else {
        nextBtn.disabled = false;
        nextBtn.className = isLast ? "btn green" : "btn";
        nextBtn.textContent = isLast ? "ดูผลคะแนน" : "ข้อถัดไป";
        nextBtn.onclick = () => {
          if (!isLast) return go(`#/q/${subj}/${enc(code)}/${i + 1}`);
          const left = run.order.filter((id) => !(run.answers[id] && run.answers[id].checked)).length;
          if (left) { toast(`ยังเหลืออีก ${left} ข้อที่ยังไม่ได้ตรวจ`); return go(`#/q/${subj}/${enc(code)}/${firstUnchecked(run)}`); }
          go(`#/r/${subj}/${enc(code)}`);
        };
      }
    }

    const dots = h("nav", { class: "dots", "aria-label": "เลือกข้อ" });
    function renderDots() {
      dots.replaceChildren(...run.order.map((id, k) => {
        const a = run.answers[id];
        let cls = "dot";
        if (a && a.checked) cls += a.correct ? " ok" : " no";
        if (k === i) cls += " cur";
        return h("button", { class: cls, "aria-label": `ข้อ ${k + 1}`, "aria-current": k === i ? "true" : null, onclick: () => go(`#/q/${subj}/${enc(code)}/${k}`) }, k + 1);
      }));
    }

    const text = (q.text || "").replace(/\[รูป\]/g, "");
    card.append(...[
      h("div", { class: "q-meta" },
        h("span", { class: "tag year" }, srcLabel(q, subj)),
        h("span", { class: "tag ind" }, q.indicator_main),
        (q.indicator_other || []).map((c) => h("span", { class: "tag type" }, c)),
        h("span", { class: "tag type" }, TYPE_TH[q.type] || q.type)),
      h("div", { class: "q-num" }, `ข้อ ${i + 1} จาก ${n}`, run.student ? h("span", { class: "q-who" }, "👤 " + stuLabel(run.student)) : null),
      q.passage ? h("div", { class: "explain", style: "margin:0 0 12px" }, h("h4", {}, "อ่านข้อความต่อไปนี้"), h("p", { html: q.passage.replace(/\[รูป\]/g, "") })) : null,
      h("div", { class: "q-text-row" }, h("div", { class: "q-text", html: text }), spk(q, "q", text)),
      (q.figures || []).map((src) => h("img", { class: "q-fig", src, alt: "รูปประกอบโจทย์", loading: "lazy" })),
      answerArea,
      fbArea,
      h("div", { class: "btn-row" },
        i > 0 ? h("button", { class: "btn tinted btn-prev", onclick: () => go(`#/q/${subj}/${enc(code)}/${i - 1}`) }, "ก่อนหน้า") : null,
        nextBtn),
    ].flat().filter(Boolean));
    renderAnswerArea(); renderFeedback(); updateButton(); renderDots();
    window.OnetSpeak && OnetSpeak.prefetch(q);
    render(
      h("div", { class: "progress", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": n, "aria-valuenow": i + 1 }, h("i", { style: `width:${((i + 1) / n) * 100}%` })),
      card, dots,
    );
  }

  async function screenResult(subj, code) {
    const ind = await getGroup(subj, code);
    const run = loadRun(subj, code);
    if (!ind || !run) return go(`#/i/${subj}/${enc(code)}`);
    setNav({ title: "ผลคะแนน", back: `#/i/${subj}/${enc(code)}`, backLabel: groupLabel(ind, code), always: true });
    const n = run.order.length;
    const right = run.order.filter((id) => run.answers[id] && run.answers[id].correct).length;
    const pct = n ? right / n : 0;
    const wrongIds = run.order.filter((id) => !(run.answers[id] && run.answers[id].correct));
    const msg = pct === 1 ? "ยอดเยี่ยม! ถูกทุกข้อ" : pct >= .7 ? "เก่งมาก!" : pct >= .5 ? "ดีแล้ว ฝึกอีกนิด" : "ไม่เป็นไร ลองทบทวนคำอธิบายแล้วทำใหม่";
    const color = pct >= .7 ? "#34C759" : pct >= .5 ? "#FF9500" : "#FF3B30";
    const R = 70, C = 2 * Math.PI * R;
    const ring = h("div", { class: "ring", html:
      `<svg width="168" height="168" viewBox="0 0 168 168" aria-hidden="true"><circle cx="84" cy="84" r="${R}" fill="none" stroke="#E5E5EA" stroke-width="14"/><circle class="fg" cx="84" cy="84" r="${R}" fill="none" stroke="${color}" stroke-width="14" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>` },
    h("div", { class: "val" }, h("b", {}, `${right}/${n}`), h("span", {}, `${Math.round(pct * 100)}%`)));
    requestAnimationFrame(() => requestAnimationFrame(() => { ring.querySelector(".fg").style.strokeDashoffset = C * (1 - pct); }));

    const restart = (only) => { saveRun(subj, code, newRun(ind, { shuffle: run.shuffle, only, student: run.student })); go(`#/q/${subj}/${enc(code)}/0`); };
    const saveBox = h("div", { class: "save-box" });
    const doSave = async () => {
      if (!run.student) { saveBox.replaceChildren("รอบนี้ไม่ได้เลือกชื่อ จึงไม่ได้บันทึกคะแนน"); return; }
      if (run.saved) { saveBox.className = "save-box ok"; saveBox.replaceChildren(`✓ บันทึกคะแนนของ ${stuLabel(run.student)} แล้ว`); showCerts(); return; }
      saveBox.className = "save-box"; saveBox.replaceChildren(`กำลังบันทึกคะแนนของ ${stuLabel(run.student)}…`);
      try {
        await postScore({ run_id: run.rid || runId(), student_id: run.student.id, subject: subj, group: code, group_title: ind.isSet ? ind.text : `${code} ${ind.text || ""}`.trim(),
          mode: "normal", score: right, total: n, wrong: wrongIds, qids: run.order, seconds: run.started ? (Date.now() - run.started) / 1000 : 0 })
          .then((d) => { run.certs = (d && d.certs) || []; });
        run.saved = true; saveRun(subj, code, run); doSave();
      } catch (err) {
        saveBox.className = "save-box no";
        saveBox.replaceChildren(`บันทึกคะแนนไม่สำเร็จ (${err.message === "Failed to fetch" ? "เชื่อมต่อไม่ได้" : err.message}) `, h("button", { class: "linkbtn", onclick: doSave }, "ลองอีกครั้ง"));
      }
    };
    // เกียรติบัตรที่ได้ในรอบนี้ + ผลรายตัวชี้วัด (เฉพาะรอบที่ทำครบทั้งชุด)
    const certBox = h("div");
    const full = ind.isSet && ind.questions.every((q) => run.order.includes(q.id));
    function showCerts() {
      const cs = run.certs || [];
      if (!cs.length) { certBox.replaceChildren(); return; }
      const nNew = cs.filter((c) => c.isNew).length;
      certBox.replaceChildren(h("div", { class: "cert-win" },
        h("div", { class: "cw-head" }, h("span", { class: "cc-medal", "aria-hidden": "true" }, "🏅"),
          h("div", {}, h("b", {}, nNew ? `ยินดีด้วย! ได้รับเกียรติบัตร ${nNew} ใบ` : "ผ่านเกณฑ์อีกครั้ง!"),
            h("span", {}, nNew ? `${run.student.first} ทำได้ ${CERT_PASS}% ขึ้นไปในตัวชี้วัดต่อไปนี้` : "ตัวชี้วัดนี้ได้เกียรติบัตรไปแล้ว ดูซ้ำได้"))),
        cs.map((c) => h("button", { class: "cw-item", onclick: () => openCert(c) },
          h("span", { class: "cw-code" }, c.indicator), h("span", { class: "cw-pct" }, `${c.percent}%`), c.isNew ? h("span", { class: "cw-new" }, "ใหม่") : null, h("span", { class: "cw-go" }, "ดูเกียรติบัตร ›")))));
    }
    const indRes = full ? indicatorResults(ind, run) : [];
    doSave();
    render(
      h("div", { class: "q-card result" }, ring, h("h2", {}, msg), h("p", {}, ind.isSet ? ind.text : `ตัวชี้วัด ${code}`), saveBox,
        h("div", { class: "btn-row" },
          wrongIds.length && wrongIds.length < n ? h("button", { class: "btn tinted", onclick: () => restart(wrongIds) }, `ทำข้อที่ผิด (${wrongIds.length})`) : null,
          h("button", { class: "btn", onclick: () => restart(null) }, "ทำใหม่ทั้งหมด"))),
      certBox,
      indRes.length ? [h("div", { class: "section-header" }, "ผลรายตัวชี้วัด"),
        h("div", { class: "group" }, indRes.map((o) => {
          const p = Math.round(o.correct / o.total * 100), ok = o.total >= CERT_MIN && p >= CERT_PASS;
          return h("div", { class: "row ind-res" },
            h("span", { class: "icon", style: `background:${ok ? "#F5B82E" : p >= 50 ? "#FF9500" : "#8E8E93"}` }, ok ? "🏅" : `${p}`),
            h("span", { class: "row-body" }, h("div", { class: "row-title" }, o.code),
              h("div", { class: "row-sub" }, `ถูก ${o.correct}/${o.total} ข้อ (${p}%)` + (ok ? " · ผ่านเกณฑ์" : o.total < CERT_MIN ? ` · มีน้อยกว่า ${CERT_MIN} ข้อ ยังไม่ออกเกียรติบัตร` : ` · อีกนิด! ต้องได้ ${CERT_PASS}%`))),
            h("span", { class: "ir-bar" }, h("i", { style: `width:${p}%;background:${ok ? "#34C759" : "#FF9500"}` })));
        })),
        run.student ? null : h("p", { class: "section-footer" }, "รอบนี้ไม่ได้เลือกชื่อ จึงไม่ได้รับเกียรติบัตร")] : null,
      h("div", { class: "section-header" }, "ทบทวนรายข้อ"),
      h("div", { class: "group" }, run.order.map((id, k) => {
        const q = ind.questions.find((x) => x.id === id);
        const ok = run.answers[id] && run.answers[id].correct;
        return h("button", { class: "row", onclick: () => go(`#/q/${subj}/${enc(code)}/${k}`) },
          h("span", { class: "icon", style: `background:${ok ? "#34C759" : "#FF3B30"}` }, ok ? "✓" : "✕"),
          h("span", { class: "row-body" }, h("div", { class: "row-title" }, `ข้อ ${k + 1}`), h("div", { class: "row-sub" }, srcLabel(q, subj))),
          chevron());
      })),
      footer(),
    );
  }

  const footer = () => h("p", { class: "footer-note" }, h("b", {}, SCHOOL.name), h("br"), `ข้อสอบ O-NET ป.6 ปีการศึกษา ${yearRange} จากสถาบันทดสอบทางการศึกษาแห่งชาติ (สทศ.)`, h("br"), "คำอธิบายเฉลยและตัวชี้วัดจัดทำเพื่อการฝึกในโรงเรียน");

  // ---------- โหมดเกม ----------
  async function screenGame(subj, code) {
    const ind = await getGroup(subj, code);
    if (!ind) return go(`#/s/${subj}`);
    setNav({ title: "โหมดเกม", back: `#/i/${subj}/${enc(code)}`, backLabel: "ออก", always: true, compact: true });
    const box = h("div");
    render(box);
    let student = null;
    try { student = JSON.parse(sessionStorage.getItem("onet_game_stu")); } catch { /* ไม่มี */ }
    if (!student) { student = await pickStudent(subj); if (!student) return go(`#/i/${subj}/${enc(code)}`); sessionStorage.setItem("onet_game_stu", JSON.stringify(student)); }
    const title = ind.isSet ? ind.text : `${code} ${ind.text}`;
    window.OnetGame.start(box, { questions: ind.questions, title, student: student.guest ? "ทดลองเล่น (ไม่บันทึกคะแนน)" : stuLabel(student), onExit: () => go(`#/i/${subj}/${enc(code)}`),
      onFinish: (r) => student.guest ? Promise.resolve({ saved: false }) : postScore({ run_id: runId(), student_id: student.id, subject: subj, group: code, group_title: title, mode: "game",
        score: r.correct, total: Math.max(1, r.answered), wrong: r.wrong, seconds: r.seconds }) });
  }

  // ---------- router ----------
  const spk = (q, key, text) => (window.OnetSpeak ? OnetSpeak.button(q, key, text) : null);
  if (window.OnetSpeak) OnetSpeak.setApi(API_URL);

  async function route() {
    if (window.OnetSpeak) OnetSpeak.stop();
    const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
    try {
      if (parts[0] === "s") await screenSubject(parts[1]);
      else if (parts[0] === "i") await screenIndicator(parts[1], parts[2]);
      else if (parts[0] === "q") await screenQuestion(parts[1], parts[2], parseInt(parts[3], 10) || 0);
      else if (parts[0] === "r") await screenResult(parts[1], parts[2]);
      else if (parts[0] === "g") await screenGame(parts[1], parts[2]);
      else if (parts[0] === "c") await screenCerts();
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
})();
