/* one tone drives everything: the number on the floor, the sand on the plate, the dial and, only after a press, the sound */
(function () {
'use strict';
var CAM = {"d":{"m":[4.72222,0.0,0.0,4.06111,0.0,3.14804,7.79167,-5.30774,0.0,1.002,0.0,15.6645,0.0,1.0,0.0,15.833],"z":0.37,"f":2.3611,"b":[0.475,0.445,0.785,0.7],"g":0.0024,"pile":0.016},"m":{"m":[8.33333,0.0,0.0,0.0,0.0,2.21546,4.16667,-1.66667,0.0,1.002,0.0,12.36276,0.0,1.0,0.0,12.53786],"z":0.37,"f":4.1667,"b":[0.155,0.4,0.845,0.61],"g":0.003,"pile":0.016}}, F0 = 118,F1=3350,FS=1795, $ = function (s) { return document.querySelector(s); }, scene = $('#scene'), live = $('#live'), cv = live.firstElementChild, dial = $('#hz'), tone = $('#tone');
var tall = matchMedia('(max-aspect-ratio:1/1)'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, LN = Math.log(F1 / F0);
var hz = FS, want = FS, shown = FS, touched = false, cam = CAM[tall.matches ? 'm' : 'd'];
var toF = function (k) { return F0 * Math.exp(LN * k / 1000); }, toK = function (f) { return Math.log(f / F0) / LN * 1000; }, clamp = function (f) { return f < F0 ? F0 : f > F1 ? F1 : f; };

/* ---------------------------------------------------------------- the sand, drawn over the photographed plate */
var gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: true, powerPreference: 'high-performance' }), S = null, P = {}, n = 0, k = 0, ready = false;
var HEAD = '#version 300 es\nprecision highp float;precision highp int;uniform mat4 m;uniform float zt,g,px,pile;uniform highp sampler2D den;const vec3 L=vec3(-.775,.125,.62);' +
  'float hh(vec2 q){float l=textureLod(den,q*.5+.5,0.).r*255./28.;return pile*(1.-exp(-max(0.,l-.5)*g*.9/pile));}';
var GRV = HEAD + 'in vec3 p;in vec4 r;out vec3 c;out float s;uniform float pass;' +
  'void main(){float h=hh(p.xy),up=p.z>0.?1.:0.,z=mix(pow(r.w,.6)*h,h*.5*r.w+p.z,up);vec3 w=vec3(p.xy,zt+g*.7+z);float d=g*(.6+.8*r.x)*2.1;' +
  'if(pass<.5){float t=z+g*.8;w=vec3(p.xy-L.xy/L.z*t,zt+.0006);gl_Position=m*vec4(w,1.);gl_PointSize=max(1.,d*1.25*px/gl_Position.w);c=vec3(up>0.?.30:.62);s=0.;return;}' +
  'float e=.0125;vec2 gr=vec2(hh(p.xy+vec2(e,0.))-hh(p.xy-vec2(e,0.)),hh(p.xy+vec2(0.,e))-hh(p.xy-vec2(0.,e)))/(2.*e);vec3 nn=normalize(vec3(-gr*1.25,1.));float li=max(0.,dot(nn,L));' +
  'float hid=mix(1.,.42+.58*smoothstep(.0,.9,r.w),smoothstep(0.,.006,h)*(1.-up));vec3 a=r.y<.42?vec3(.90,.865,.80):r.y<.68?vec3(.86,.815,.74):r.y<.86?vec3(.95,.93,.89):r.y<.96?vec3(.79,.725,.64):vec3(.62,.56,.50);' +
  'c=a*(.50+1.02*li)*hid*(.86+.28*r.z);gl_Position=m*vec4(w,1.);s=d*px/gl_Position.w;gl_PointSize=max(1.,s);}';
var GRF = '#version 300 es\nprecision highp float;in vec3 c;in float s;uniform float pass;out vec4 o;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(pass<.5){o=vec4(0.,0.,0.,c.r*(1.-smoothstep(.2,1.,d)));return;}if(d>1.&&s>1.6)discard;float t=s>2.2?.80+.34*dot(q,vec2(-.72,-.62)):1.;o=vec4(c*t,1.);}';
function prog(v, f) { var p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function (a) { var s = gl.createShader(a[0]); gl.shaderSource(s, a[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s); gl.attachShader(p, s); }); gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 1, 'r'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw gl.getProgramInfoLog(p); return p; }
function matrix() {                                               /* the camera of the render, cut to the canvas */
  var a = cam.m, b = cam.b, sx = b[2] - b[0], sy = b[3] - b[1], cx = b[0] + b[2] - 1, cy = 1 - b[1] - b[3], o = new Float32Array(16), i; for (i = 0; i < 4; i++) { o[i * 4] = (a[i] - cx * a[12 + i]) / sx; o[i * 4 + 1] = (a[4 + i] - cy * a[12 + i]) / sy; o[i * 4 + 2] = a[8 + i]; o[i * 4 + 3] = a[12 + i]; } return o;
}
function start() {
  if (!gl) { document.querySelector('.dial').hidden = true; return; } var mob = Math.min(innerWidth, innerHeight) < 700, cores = navigator.hardwareConcurrency || 4; n = mob ? cores > 4 ? 40000 : 30000 : cores > 4 ? 80000 : 50000;
  try { P.pr = prog(GRV, GRF); } catch (e) { if (window.console) console.error(e); gl = null; document.querySelector('.dial').hidden = true; return; }
  S = new Sand(n, 7); S.settle(hz); var r = new Uint8Array(n * 4), i; for (i = 0; i < n * 4; i++) r[i] = S.rand() * 256;
  P.p = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, P.p); gl.bufferData(gl.ARRAY_BUFFER, S.p, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  P.r = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, P.r); gl.bufferData(gl.ARRAY_BUFFER, r, gl.STATIC_DRAW); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0);
  P.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, P.t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, Sand.D, Sand.D, 0, gl.RED, gl.UNSIGNED_BYTE, S.den); [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, f, gl.LINEAR); }); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.useProgram(P.pr); ['m', 'zt', 'g', 'px', 'pile', 'pass'].forEach(function (u) { P[u] = gl.getUniformLocation(P.pr, u); }); ready = true; size();
  var im = new Image(); im.onload = function () { live.classList.add('is-on'); }; im.src = getComputedStyle(live).backgroundImage.slice(5, -2);
}
function size() {
  cam = CAM[tall.matches ? 'm' : 'd']; if (!ready) return; var b = live.getBoundingClientRect(), d = Math.min(3, Math.max(2, window.devicePixelRatio || 1)); if (b.width * d > 2000) d = 2000 / b.width; cv.width = Math.round(b.width * d); cv.height = Math.round(b.height * d); gl.viewport(0, 0, cv.width, cv.height);
  gl.uniformMatrix4fv(P.m, false, matrix()); gl.uniform1f(P.zt, cam.z); var g = cam.g * Math.sqrt((cam === CAM.m ? 60000 : 80000) / n); gl.uniform1f(P.g, g); gl.uniform1f(P.pile, cam.pile); gl.uniform1f(P.px, cam.f * scene.clientWidth * d); S.grain(g); S.pile(); den(); draw();
}
function den() { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, Sand.D, Sand.D, gl.RED, gl.UNSIGNED_BYTE, S.den); }
function draw() {
  gl.bindBuffer(gl.ARRAY_BUFFER, P.p); gl.bufferSubData(gl.ARRAY_BUFFER, 0, S.p); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.uniform1f(P.pass, 0); gl.drawArrays(gl.POINTS, 0, n);
  gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.uniform1f(P.pass, 1); gl.drawArrays(gl.POINTS, 0, n);
}

/* ---------------------------------------------------------------- one clock for everything that moves; it stops when the sand lies still */
var run = false, last = 0, hot = 0, half = 0, tour = null, moved = 0;
function kick() { if (!run) { run = true; last = performance.now(); requestAnimationFrame(tick); } }
function tick(t) {
  var dt = Math.min(.04, Math.max(.001, (t - last) / 1000)); last = t;
  if (tour) { var q = Math.min(1, (t - tour.t) / tour.d); q = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; if (t >= tour.t) want = tour.a * Math.pow(tour.b / tour.a, q); if (q === 1) tour = tour.next ? tour.next(t) : null; }
  var g = Math.log(want / hz); if (Math.abs(g) > .0004) hz *= Math.exp(g * (1 - Math.exp(-dt * 18))); else hz = want;
  if (shown !== hz) { shown = hz; paint(); moved = t; }
  if (ready) {
    if (S.f !== hz) { S.tune(hz); S.aim(half); S.late = 2; } else if (S.late) { S.aim(half); S.late--; } half ^= 1;
    var play = snd && snd.on, up; S.drive += ((!calm && (t - moved < 1500 || play) ? 1 : 0) - S.drive) * Math.min(1, dt * 9); if (S.drive < .02 && t - moved > 1500 && !play) S.drive = 0;
    up = S.step(dt); if (half) { S.pile(); den(); } draw(); if (up || S.drive || S.late || tour || play && !calm) { requestAnimationFrame(tick); return; } S.pile(); den(); draw();
  } else if (tour || hz !== want) { requestAnimationFrame(tick); return; }
  run = false;
}
function paint() { var f = Math.round(hz); window.num(f); if (document.activeElement !== dial || tour || hold) dial.value = toK(hz); dial.setAttribute('aria-valuetext', f + ' Hz'); if (snd) snd.tune(hz); }
function go(f) { if (!gl) return; tour = null; touched = true; want = clamp(f); if (calm) { hz = want; if (ready) { S.settle(hz); den(); } } kick(); }

/* ---------------------------------------------------------------- hand: anywhere on the picture, the dial, the keys */
var hold = null;
scene.addEventListener('pointerdown', function (e) { if (e.button || hold) return; hold = { id: e.pointerId, x: e.clientX, f: want, w: Math.max(320, Math.min(900, innerWidth)) }; scene.classList.add('is-held'); if (scene.setPointerCapture) scene.setPointerCapture(e.pointerId); });
scene.addEventListener('pointermove', function (e) { if (!hold || e.pointerId !== hold.id) return; go(hold.f * Math.exp(LN * (e.clientX - hold.x) / hold.w)); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (x) { scene.addEventListener(x, function (e) { if (hold && e.pointerId === hold.id) { hold = null; scene.classList.remove('is-held'); } }); });
scene.addEventListener('dragstart', function (e) { e.preventDefault(); });
dial.addEventListener('input', function () { go(toF(+dial.value)); });

/* ---------------------------------------------------------------- sound: a plain sine, only after a press, quiet, softly in and out */
var snd = null;
function Sound() {
  var A = window.AudioContext || window.webkitAudioContext, c = this.c = new A(), o = this.o = c.createOscillator(), v = this.v = c.createGain(), me = this; o.type = 'sine'; o.frequency.value = hz; v.gain.value = 0; o.connect(v); v.connect(c.destination); o.start(); this.on = false;
  this.level = function (f) { return .085 * Math.min(1, Math.pow(500 / f, .62)); };                                                    /* the ear is keenest at 2-4 kHz: there the tone is made softer */
  this.tune = function (f) { var t = c.currentTime; o.frequency.setTargetAtTime(f, t, .02); if (me.on) v.gain.setTargetAtTime(me.level(f), t, .06); };
}
function listen(on) {
  if (on) { try { snd = snd || new Sound(); } catch (e) { return; } snd.c.resume(); snd.on = true; snd.tune(hz); var t = snd.c.currentTime; snd.v.gain.cancelScheduledValues(t); snd.v.gain.setValueAtTime(snd.v.gain.value, t); snd.v.gain.setTargetAtTime(snd.level(hz), t, .22); }
  else if (snd && snd.on) { snd.on = false; var s = snd, q = s.c.currentTime; s.v.gain.cancelScheduledValues(q); s.v.gain.setValueAtTime(s.v.gain.value, q); s.v.gain.setTargetAtTime(0, q, .05); setTimeout(function () { if (!s.on) s.c.suspend(); }, 500); }
  tone.classList.toggle('is-on', !!on); tone.lastElementChild.textContent = on ? tone.dataset.off : tone.dataset.on; touched = true; moved = performance.now(); kick();
}
if (!(window.AudioContext || window.webkitAudioContext)) tone.style.display = 'none';
tone.addEventListener('click', function () { listen(!(snd && snd.on)); });
document.addEventListener('visibilitychange', function () { if (document.hidden) listenOff(); else if (ready) draw(); }); addEventListener('pagehide', listenOff);
function listenOff() { if (snd && snd.on) listen(false); }

/* ---------------------------------------------------------------- start */
function first() { start(); if (calm || !ready) return; setTimeout(function () { if (!touched) window.num(FS + 1); setTimeout(function () { window.num(Math.round(hz)); }, 60); }, 80);   /* the first redraw of the number is the costly one: it is done before anything moves */ setTimeout(function () { if (touched || document.hidden) return; tour = { t: performance.now(), d: 2600, a: hz, b: 2860 }; kick(); }, 1100); }
if (document.readyState === 'complete') first(); else addEventListener('load', first);
var rs = 0; addEventListener('resize', function () { cancelAnimationFrame(rs); rs = requestAnimationFrame(function () { window.num(Math.round(hz)); size(); }); });
cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); ready = false; live.classList.remove('is-on'); hz = want = FS; window.num(FS); });
cv.addEventListener('webglcontextrestored', function () { live.classList.remove('is-on'); start(); });
window.vi7 = { get hz() { return hz; }, get sand() { return S; }, go: go, get tour() { return tour; }, get run() { return run; }, get snd() { return snd; } };
})();
