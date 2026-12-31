/* ป้ายหน้าแรกมีชีวิต: เมฆลอย น้ำตกไหล หมอกเลื่อน หญ้าไหว แสงวิ่งบนตัวหนังสือ (WebGL2 ขยับภาพ title.webp ตามหน้ากาก img/title_mask.webp
   จาก tools/lobby/live_mask.py) + นกบินและประกายดาว (CSS ใน extras.css) · เครื่องที่ไม่รองรับหรือช้าเห็นภาพนิ่งเดิม
   OnetLobby.art(img) → กล่องภาพ ใส่ใน .lobby h1 */
window.OnetLobby = (() => {
  "use strict";
  const VS = "#version 300 es\nin vec2 p;out vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0,1);}";
  const FS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D A,M;uniform float T;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
vec3 t(vec2 u){return texture(A,u).rgb;}
// ไหลต่อเนื่องโดยผสมภาพเลื่อนสองจังหวะสลับกัน
vec3 flow(vec2 d,float s){float a=fract(T*s),b=fract(T*s+.5);return mix(t(v-d*(a-.5)),t(v-d*(b-.5)),abs(a*2.-1.));}
void main(){
  vec3 m=texture(M,vec2(v.x*.5,v.y)).rgb;vec2 g=texture(M,vec2(.5+max(v.x,.002)*.5,v.y)).rg;vec3 c;
  if(g.y>.02){float w=sin(T*1.7+v.x*22.)+.5*sin(T*2.9+v.x*41.+v.y*9.);c=t(v+vec2(w*.0016*g.y,0));}
  else c=t(v);
  if(m.g>.01){c=mix(c,flow(vec2(.034*m.g,-.002),.055),smoothstep(0.,.35,m.g));}
  if(m.r>.02){float k=smoothstep(.05,.6,m.r);vec3 w=flow(vec2(0,.055*m.r),.8);
    float s=n(vec2(v.x*260.,v.y*20.-T*3.4))*.6+n(vec2(v.x*520.,v.y*34.-T*5.2))*.4;w+=(s-.5)*.42;c=mix(c,w,k);}
  if(g.x>.01){float f=fb(vec2(v.x*5.-T*.09,v.y*8.+T*.02));c=mix(c,vec3(.93,.97,1.),g.x*smoothstep(.42,.8,f)*.62);}
  // น้ำตกกระเซ็นเป็นละอองด้านล่าง
  vec2 q=(v-vec2(.85,.435))*vec2(1.5,1.);float sp=exp(-dot(q,q)*420.)*(.35+.5*fb(vec2(v.x*30.,v.y*24.+T*.5)));c=mix(c,vec3(.95,.985,1.),sp*step(m.b,.2));
  // แสงอาทิตย์หายใจ + ลำแสงหมุนช้า
  vec2 r=(v-vec2(.463,.178))*vec2(1.5,1.);float d=length(r),an=atan(r.y,r.x);
  float ray=pow(.5+.5*sin(an*13.+T*.22),3.)*.6+pow(.5+.5*sin(an*21.-T*.16),4.)*.4;
  c+=vec3(1.,.86,.5)*m.g*ray*exp(-d*4.2)*.34;c+=vec3(1.,.85,.5)*exp(-d*d*150.)*(.16+.1*sin(T*1.1))*(1.-m.b);
  // แสงวิ่งผ่านตัวหนังสือทุก 5 วินาที
  float x=v.x+(v.y-.5)*.42,ph=mod(T,5.)/1.5*1.5-.25,b=exp(-pow((x-ph)/.035,2.))+.45*exp(-pow((x-ph+.085)/.014,2.));
  c+=vec3(1.,.96,.8)*b*m.b*.62;
  o=vec4(c,1);}`;
  let cur = null, stat = { frames: 0, ms: 0, on: false };
  function run(box, img) {
    const cv = document.createElement("canvas"), gl = cv.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) return;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error("link"); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(P, "p"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    const mask = new Image(); mask.src = "img/title_mask.webp?v=3";
    let raf = 0, vis = true, last = 0, scale = 1, slow = 0, dead = false;
    const uT = gl.getUniformLocation(P, "T");
    const tex = (u, name, im, mip) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(gl.getUniformLocation(P, name), u); };
    const size = () => { const w = Math.round(Math.min(box.offsetWidth * Math.min(devicePixelRatio || 1, 2), 1400) * scale); if (w && w !== cv.width) { cv.width = w; cv.height = Math.round(w / 1.5); gl.viewport(0, 0, cv.width, cv.height); } };
    const stop = () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener("visibilitychange", wake); stat.on = false; };
    const frame = (now) => {
      raf = 0; if (dead) return;
      if (!box.isConnected) { stop(); const x = gl.getExtension("WEBGL_lose_context"); x && x.loseContext(); return; }
      if (!vis || document.hidden) return;
      raf = requestAnimationFrame(frame);
      const gapMs = now - last; if (gapMs < 30) return; // ราว 30 ภาพต่อวินาที พอสำหรับเมฆกับน้ำ
      if (last && gapMs < 400) { slow = slow * .92 + gapMs * .08; if (stat.frames > 30 && slow > 62) { if (scale > .55) { scale -= .2; slow = 34; } else if (slow > 110) { cv.remove(); stop(); return; } } }
      last = now; size(); gl.uniform1f(uT, now / 1000 % 3600); gl.drawArrays(gl.TRIANGLES, 0, 3); stat.frames++;
      if (!cv.isConnected) { img.after(cv); stat.on = true; } // ใส่ทับภาพนิ่งหลังวาดเฟรมแรกเสร็จ
    };
    const wake = () => { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(frame); } };
    const io = new IntersectionObserver((es) => { vis = es[es.length - 1].isIntersecting; vis && wake(); });
    cv.addEventListener("webglcontextlost", () => { cv.remove(); stop(); });
    Promise.all([img.decode(), mask.decode()]).then(() => { tex(0, "A", img, true); tex(1, "M", mask, false); io.observe(box); document.addEventListener("visibilitychange", wake); wake(); }).catch(() => {});
  }
  const BIRD = '<svg viewBox="0 0 40 20"><path class="w1" d="M20 12Q12 1 1 4Q11 6 20 14Z"/><path class="w2" d="M20 12Q28 1 39 4Q29 6 20 14Z"/><ellipse cx="20" cy="13" rx="4.5" ry="2"/></svg>';
  function art(img) {
    const box = document.createElement("div"); box.className = "lb-art"; box.append(img);
    const live = document.createElement("div"); live.className = "lb-live"; live.setAttribute("aria-hidden", "true");
    const star = [[27, 34], [46, 36], [70, 31], [20, 56], [41, 53], [60, 57], [83, 55], [50, 25], [50, 76]]; // จุดประกายบนตัวหนังสือและเพชร (%)
    live.innerHTML = [[3, 26, 0, 13], [2.1, 26, -1.6, 17], [2.5, 26, -2.4, 10], [1.8, 34, -19, 7], [2.2, 34, -20.5, 9]].map(([w, t, dl, y]) => `<i class="lb-bird" style="width:${w}%;top:${y}%;animation-duration:${t}s;animation-delay:${dl}s">${BIRD}</i>`).join("")
      + star.map(([x, y], i) => `<i class="lb-star" style="left:${x}%;top:${y}%;animation-delay:${(i * 1.37) % 5}s"></i>`).join("");
    box.append(live);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) try { run(box, img); } catch (e) { console.warn("lobby", e); }
    return cur = box;
  }
  return { art, stat };
})();
