/* ผิวน้ำทะเลเคลื่อนไหวของแผนที่หมู่เกาะ (WebGL) · คลื่น + แสงใต้น้ำ + ประกายแดด + น้ำตื้น/ฟองรอบเกาะ
   OnetSea.show(host, W, H, isles[{x,y,rx,ry}], colors) → true ถ้าใช้ได้ (ไม่ได้ = map.js ใช้ลายคลื่นวาดแทน)
   ใช้ canvas ตัวเดียวตลอด วาดความละเอียดลดลง 30 ภาพ/วินาที หยุดเองเมื่อพ้นจอ/สลับแท็บ/ออกจากหน้า และลดความละเอียดถ้าเครื่องช้า */
window.OnetSea = (() => {
  "use strict";
  const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const FS = `precision highp float;
uniform vec2 R,S;uniform float T;uniform sampler2D D;uniform vec3 deep,mid,shal;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7+p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
float wave(vec2 p){ // ความสูงผิวน้ำ: คลื่นใหญ่บิดตามสัญญาณรบกวน + ระลอกเล็กสวนทางกัน
 vec2 w=vec2(n(p*.55+T*.12),n(p*.55+9.-T*.1))*1.5;
 float s=sin(dot(p,vec2(.55,1.35))+w.x*2.6+T*.9)*.34+sin(dot(p,vec2(-.8,1.9))+w.y*2.8+T*1.15)*.22;
 return s+(n(p*2.1+vec2(T*.35,-T*.42)+w)-.5)*.62+(n(p*4.9-vec2(T*.5,T*.3))-.5)*.2;}
float caus(vec2 p){ // ลายแสงแดดที่พื้นน้ำตื้น
 vec2 q=mod(p*6.2832,6.2832)-250.,i=q;float c=1.,t=T*.55;
 for(int k=0;k<4;k++){float a=t*(1.-3.5/float(k+1));i=q+vec2(cos(a-i.x)+sin(a+i.y),sin(a-i.y)+cos(a+i.x));c+=1./length(vec2(q.x/(sin(i.x+a)/.005),q.y/(cos(i.y+a)/.005)));}
 c=1.17-pow(c/4.,1.4);return pow(abs(c),8.);}
void main(){
 vec2 px=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R*S;            // พิกัดหน้าเว็บ (พิกเซล)
 vec2 p=px/vec2(64.,36.);                                         // มุมเฉียงจากบน: คลื่นแบนตามแนวตั้ง
 float e=.13,a=wave(p),dx=wave(p+vec2(e,0.))-a,dy=wave(p+vec2(0.,e))-a;
 vec3 N=normalize(vec3(-dx,-dy,e*2.3));
 float d=texture2D(D,(px+N.xy*7.)/S).r;                           // 1 = ชิดเกาะ, 0 = ทะเลลึก
 float big=fb(px/230.+vec2(T*.012,0.));
 vec3 c=mix(deep,mid,smoothstep(.2,.7,big)*.62+.34-px.y/S.y*.16);
 float sh=smoothstep(.0,.8,d+(big-.45)*.22*step(.004,d));
 c=mix(c,shal,sh*.9); c=mix(c,vec3(.98,.93,.74),smoothstep(.62,.95,d)*.42);
 float cs=min(caus((px+N.xy*9.)/vec2(190.,128.)),1.4);
 c+=vec3(.75,1.,.92)*cs*(.035+.34*sh);
 float lit=dot(N,normalize(vec3(-.45,-.62,.64)));                 // แดดจากบนซ้าย
 c*=.86+.26*smoothstep(.25,.98,lit);
 c+=mix(vec3(.45,.72,.92),vec3(1.),.35)*pow(1.-N.z,1.6)*.6*smoothstep(-.1,.6,-N.y); // ท้องฟ้าสะท้อนบนหน้าคลื่น
 float sp=pow(max(dot(reflect(vec3(0.,0.,-1.),N),normalize(vec3(-.5,-.62,.60))),0.),70.);
 c+=vec3(1.,.98,.88)*sp*smoothstep(.45,.85,n(px/8.+T*1.1))*1.1;                  // ประกายแดด
 float crest=smoothstep(.62,.95,a+.25*n(p*7.))*smoothstep(.45,.72,n(px/60.+T*.07)); c=mix(c,vec3(1.),crest*.42*(1.-sh*.5));
 float fn=fb(px/vec2(17.,12.)+vec2(T*.16,-T*.1)),br=.5+.5*sin(T*.8+n(px/90.)*6.); // ฟองซัดฝั่งเข้า ๆ ออก ๆ
 float f1=smoothstep(.80-.05*br,.9-.03*br,d+(fn-.45)*.16);
 float f2=smoothstep(.045,.0,abs(d+(fn-.45)*.2-(.60+.12*br)))*smoothstep(.3,.62,fn)*(1.-br*.55);
 c=mix(c,vec3(.97,1.,1.),clamp(f1*(.62+.5*fn)+f2*.8,0.,.95));
 gl_FragColor=vec4(c,1.);}`;
  let cv, gl, U, tex, io, vis = true, cur = null, raf = 0, last = 0, q = 1, slow = 0, failed = false;
  function init() {
    if (cv || failed) return !failed;
    cv = document.createElement("canvas"); cv.className = "wm-water";
    const opt = { alpha: false, antialias: false, depth: false, powerPreference: "low-power", preserveDrawingBuffer: false };
    try {
      gl = cv.getContext("webgl", opt); if (!gl || gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision < 20) throw 0;
      const P = gl.createProgram();
      [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o); });
      gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); gl.useProgram(P);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const l = gl.getAttribLocation(P, "p"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      U = {}; ["R", "S", "T", "D", "deep", "mid", "shal"].forEach((k) => { U[k] = gl.getUniformLocation(P, k); });
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    } catch (e) { if (e) console.warn("sea", e); failed = true; return false; }
    cv.addEventListener("webglcontextlost", () => { failed = true; cancelAnimationFrame(raf); cur && cur.host.classList.remove("water"); cv.remove(); });
    io = new IntersectionObserver((es) => { vis = es[es.length - 1].isIntersecting; vis && wake(); }); io.observe(cv);
    document.addEventListener("visibilitychange", () => wake());
    return true;
  }
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  /** แผนที่ระยะจากฝั่ง: วงรีไล่เข้มรอบทุกเกาะ (ย่อ 1/4) */
  function shore(W, H, isles) {
    const k = .25, c = document.createElement("canvas"); c.width = Math.ceil(W * k); c.height = Math.ceil(H * k);
    const x = c.getContext("2d"); x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = "lighten";
    isles.forEach((o) => { const m = 2.05; x.save(); x.scale(k, k); x.translate(o.x, o.y); x.scale(o.rx * m, o.ry * m); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      [[0, 255], [.475, 255], [.53, 205], [.6, 150], [.7, 88], [.82, 38], [.92, 10], [1, 0]].forEach(([a, v]) => g.addColorStop(a, `rgb(${v},${v},${v})`)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); });
    return c;
  }
  function size() { const { W, H } = cur, s = Math.min(1, Math.sqrt(620000 / (W * H))) * q; cv.width = Math.round(W * s); cv.height = Math.round(H * s); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.R, cv.width, cv.height); }
  function draw(t) { gl.uniform1f(U.T, (t / 1000) % 3600 + 40); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function tick(t) {
    raf = 0; if (failed || !cv.isConnected || !vis || document.hidden) return;
    raf = requestAnimationFrame(tick);
    const gap = t - last; if (gap < 31) return; last = t;
    draw(t);
    if (gap < 400) { slow = slow * .94 + gap * .06; if (slow > 58 && q > .45) { q *= .75; slow = 34; size(); draw(t); } } // เครื่องช้า: ลดความละเอียด
  }
  function wake() { if (!raf && cur && !cur.still && !failed) { slow = 34; raf = requestAnimationFrame(tick); } }
  function show(host, W, H, isles, col) {
    if (!init()) return false;
    cur = { host, W, H, still: matchMedia("(prefers-reduced-motion: reduce)").matches };
    host.prepend(cv);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, shore(W, H, isles));
    gl.uniform2f(U.S, W, H); ["deep", "mid", "shal"].forEach((k, i) => gl.uniform3fv(U[k], rgb(col[i])));
    size(); draw(performance.now()); vis = true; wake();
    return true;
  }
  return { show, info: () => ({ q, w: cv && cv.width, h: cv && cv.height, slow, failed }) };
})();
