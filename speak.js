/* ปุ่มอ่านออกเสียงโจทย์และตัวเลือก
 * ใช้เสียงที่สร้างไว้ตอนครูบันทึกข้อสอบ (Gemini TTS) ถ้าข้อนั้นยังไม่มีเสียง ใช้เสียงอ่านภาษาไทยของเครื่องแทน
 * window.OnetSpeak.button(q, key, text) → ปุ่ม หรือ null    key: "q" = โจทย์, "c1".."c4" = ตัวเลือก
 */
(function () {
  const S = { api: "", cache: new Map(), loading: new Map(), slow: new Set(), cur: null };
  const player = new Audio();
  player.preload = "auto";
  const RATE = 1.25, GAP = 0.16; // ใช้กับเสียงรุ่นเก่าที่อ่านช้า (j.natural = รุ่นใหม่ เล่นตามจริง): อ่านเร็วขึ้น (เสียงไม่แหลม) และย่นช่วงเงียบระหว่างคำให้ไม่เกิน GAP วินาที
  const SILENT = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
  const synth = window.speechSynthesis || null;
  let thVoice = null;
  const pickVoice = () => { if (synth) thVoice = synth.getVoices().find((v) => /^th/i.test(v.lang)) || null; };
  if (synth) { pickVoice(); synth.onvoiceschanged = pickVoice; }

  const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M4 9h3.5L12 5v14l-4.5-4H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  function speakable(s) {
    const d = document.createElement("div");
    d.innerHTML = String(s || "").replace(/\[รูป\]/g, " ");
    return (d.textContent || "")
      .replace(/\(\s*25\d\d\s*\)/g, ' ')                                  // ปีของข้อสอบ ไม่ต้องอ่าน
      .replace(/\(\s*(ภาพ|ตาราง|ตารางข้อมูล)(อยู่)?ด้านล่าง\s*\)/g, ' ')
      .replace(/(\d),(?=\d{3}(?!\d))/g, '$1')                            // 1,250 → 1250
      .replace(/ด\.ญ\.\s*/g, 'เด็กหญิง').replace(/ด\.ช\.\s*/g, 'เด็กชาย')
      .replace(/(\d{1,2})[.:](\d{2})\s*น\.(?![ก-๙])/g, function (_, h, m) { return h + ' นาฬิกา' + (m === '00' ? '' : ' ' + Number(m) + ' นาที'); })
      .replace(/(\d+)\s+(\d+)\s*\/\s*(\d+)/g, '$1 เศษ $2 ส่วน $3')         // 2 1/6
      .replace(/(\d+)\s*\/\s*(\d+)/g, 'เศษ $1 ส่วน $2')
      .replace(/(\d)\s*:\s*(?=\d)/g, '$1 ต่อ ')                          // 10 : 3
      .replace(/%/g, ' เปอร์เซ็นต์').replace(/π/g, ' พาย ')
      .replace(/([\d)]|เมตร)\s*[xX]\s*(?=[\d(])/g, '$1 คูณ ')
      .replace(/−/g, ' ลบ ').replace(/([\d)])\s*[-–]\s*(?=[\d(])/g, '$1 ลบ ')
      .replace(/\s*\+\s*/g, " บวก ").replace(/\s*[×✕]\s*/g, " คูณ ").replace(/\s*÷\s*/g, " หาร ")
      .replace(/\s*=\s*\?/g, " เท่ากับเท่าไร").replace(/\s*=\s*/g, " เท่ากับ ").replace(/\s*\?\s*$/, "")
      .replace(/\s+/g, " ").trim();
  }

  /** ย่นช่วงเงียบใน WAV 16 บิต mono ถ้าเป็นรูปแบบอื่นคืนไฟล์เดิม */
  function tighten(u8) {
    try {
      const v = new DataView(u8.buffer), tag = (p) => String.fromCharCode(u8[p], u8[p + 1], u8[p + 2], u8[p + 3]);
      if (tag(0) !== "RIFF" || v.getUint16(20, true) !== 1 || v.getUint16(22, true) !== 1 || v.getUint16(34, true) !== 16) return u8;
      let p = 12;
      while (tag(p) !== "data") p += 8 + v.getUint32(p + 4, true);
      const a = new Int16Array(u8.slice(p + 8, p + 8 + ((Math.min(v.getUint32(p + 4, true), u8.length - p - 8)) & ~1)).buffer);
      const n = Math.round(v.getUint32(24, true) / 100), half = Math.round(GAP * 50); // ช่องละ 10 มิลลิวินาที
      const out = new Int16Array(a.length);
      let len = 0, quiet = 0;
      const put = (from, to) => { const c = a.subarray(from, Math.min(to, a.length)); out.set(c, len); len += c.length; };
      const flush = (end) => { // เก็บหัวและท้ายของช่วงเงียบไว้ ไม่ให้ปลายคำขาด
        if (quiet <= half * 2) return put((end - quiet) * n, end * n);
        put((end - quiet) * n, (end - quiet + half) * n); put((end - half) * n, end * n);
      };
      const total = Math.ceil(a.length / n);
      for (let i = 0; i < total; i++) {
        let loud = false;
        for (let j = i * n; j < (i + 1) * n && j < a.length; j++) if (a[j] > 500 || a[j] < -500) { loud = true; break; }
        if (!loud) { quiet++; continue; }
        flush(i); quiet = 0; put(i * n, (i + 1) * n);
      }
      flush(total);
      const w = new Uint8Array(p + 8 + len * 2), d = new DataView(w.buffer);
      w.set(u8.subarray(0, p + 8));
      w.set(new Uint8Array(out.buffer, 0, len * 2), p + 8);
      d.setUint32(4, w.length - 8, true); d.setUint32(p + 4, len * 2, true);
      return w;
    } catch (e) { return u8; }
  }

  function load(fileId) {
    if (S.cache.has(fileId)) return Promise.resolve(S.cache.get(fileId));
    if (S.loading.has(fileId)) return S.loading.get(fileId);
    const p = fetch(`${S.api}?action=audio&f=${encodeURIComponent(fileId)}`)
      .then((r) => r.json())
      .then((j) => {
        if (!j || !j.data) throw new Error(j && j.error || "no audio");
        const bin = atob(j.data), u8 = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
        const url = URL.createObjectURL(new Blob([j.natural ? u8 : tighten(u8)], { type: j.mime || "audio/wav" }));
        if (!j.natural) S.slow.add(url);
        S.cache.set(fileId, url);
        return url;
      })
      .finally(() => S.loading.delete(fileId));
    S.loading.set(fileId, p);
    return p;
  }

  function setState(btn, st) {
    if (!btn) return;
    btn.classList.toggle("loading", st === "loading");
    btn.classList.toggle("playing", st === "playing");
  }

  function stop() {
    player.pause();
    if (synth) synth.cancel();
    setState(S.cur, "");
    S.cur = null;
  }

  function sayWithDevice(btn, text) {
    if (!synth) return setState(btn, "");
    const u = new SpeechSynthesisUtterance(speakable(text));
    u.lang = "th-TH"; u.rate = 1.1;
    if (thVoice) u.voice = thVoice;
    u.onend = u.onerror = () => { if (S.cur === btn) { setState(btn, ""); S.cur = null; } };
    setState(btn, "playing");
    synth.speak(u);
  }

  function play(btn, fileId, text) {
    const again = S.cur === btn;
    stop();
    if (again) return; // กดซ้ำ = หยุด
    S.cur = btn;
    if (!fileId) return sayWithDevice(btn, text);
    const start = (url) => {
      if (S.cur !== btn) return;
      player.src = url;
      player.playbackRate = S.slow.has(url) ? RATE : 1;
      setState(btn, "playing");
      player.play().catch(() => sayWithDevice(btn, text));
    };
    if (S.cache.has(fileId)) return start(S.cache.get(fileId));
    // ปลดล็อกเสียงบน iPhone: เรียก play ภายในการกดทันที แล้วค่อยเปลี่ยนเป็นเสียงจริงเมื่อโหลดเสร็จ
    player.src = SILENT; player.play().catch(() => {});
    setState(btn, "loading");
    load(fileId).then(start).catch(() => { if (S.cur === btn) sayWithDevice(btn, text); });
  }
  player.onended = () => {
    if (player.src === SILENT) return; // เสียงเงียบที่ใช้ปลดล็อก ไม่ใช่เสียงจริง
    setState(S.cur, ""); S.cur = null;
  };

  function button(q, key, text) {
    const fileId = q && q.audio && q.audio[key];
    if (!fileId && !synth) return null;
    if (!fileId && !speakable(text)) return null;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "spk";
    b.innerHTML = ICON;
    b.setAttribute("aria-label", key === "q" ? "ฟังโจทย์" : `ฟังตัวเลือกที่ ${key.slice(1)}`);
    b.title = b.getAttribute("aria-label");
    b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); play(b, fileId, text); };
    return b;
  }

  /** โหลดเสียงโจทย์ไว้ก่อน (ไม่รอ) ให้กดแล้วดังทันที */
  function prefetch(q) { if (q && q.audio && q.audio.q) load(q.audio.q).catch(() => {}); }

  window.OnetSpeak = { button, prefetch, stop, setApi: (u) => { S.api = u; } };
})();
