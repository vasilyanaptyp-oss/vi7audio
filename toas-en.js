/* The system in a room. 41 photographs from an arc around the armchair, each with a small map of distances. Between two photographs the page draws
   every point where it would be seen from there, so the room turns without steps. */
(function () {
'use strict';
var $ = function (s, p) { return (p || document).querySelector(s); }, box = $('#toas'); if (!box) return;
var CAM = {"d":[[-1.5,-1.12,1.63,30.7894,22.0],[-1.4815,-1.2682,1.6718,25.7532,23.14],[-1.4266,-1.4008,1.7092,21.3263,24.16],[-1.3365,-1.5178,1.7422,17.4085,25.06],[-1.2135,-1.6192,1.7708,13.9203,25.84],[-1.0607,-1.705,1.795,10.7997,26.5],[-0.8817,-1.7752,1.8148,8.0007,27.04],[-0.681,-1.8298,1.8302,5.494,27.46],[-0.4635,-1.8688,1.8412,3.2715,27.76],[-0.2347,-1.8922,1.8478,1.366,27.94],[0.0,-1.9,1.85,0.0,28.0],[0.1877,-1.8922,1.8478,-1.2367,27.94],[0.3708,-1.8688,1.8412,-2.9639,27.76],[0.5448,-1.8298,1.8302,-4.9833,27.46],[0.7053,-1.7752,1.8148,-7.2691,27.04],[0.8485,-1.705,1.795,-9.8327,26.5],[0.9708,-1.6192,1.7708,-12.7057,25.84],[1.0692,-1.5178,1.7422,-15.9359,25.06],[1.1413,-1.4008,1.7092,-19.5862,24.16],[1.1852,-1.2682,1.6718,-23.737,23.14],[1.2,-1.12,1.63,-28.4894,22.0]],"m":[[-1.5,-1.12,1.63,26.4274,29.0],[-1.4712,-1.3028,1.6816,21.1842,30.6406],[-1.3858,-1.4612,1.7263,16.6881,32.0625],[-1.2472,-1.5953,1.7641,12.7913,33.2656],[-1.0607,-1.705,1.795,9.3861,34.25],[-0.8334,-1.7903,1.8191,6.399,35.0156],[-0.574,-1.8513,1.8362,3.7912,35.5625],[-0.2926,-1.8878,1.8466,1.5783,35.8906],[0.0,-1.9,1.85,0.0,36.0],[0.2341,-1.8878,1.8466,-1.2661,35.8906],[0.4592,-1.8513,1.8362,-3.0487,35.5625],[0.6667,-1.7903,1.8191,-5.1665,35.0156],[0.8485,-1.705,1.795,-7.6202,34.25],[0.9978,-1.5953,1.7641,-10.4573,33.2656],[1.1087,-1.4612,1.7263,-13.7567,32.0625],[1.1769,-1.3028,1.6816,-17.6298,30.6406],[1.2,-1.12,1.63,-22.2274,29.0]],"eve":["d","m"]}, DIR = "../img/toas/", view = $('#view'), img = $('img', view), cv = $('canvas', view), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, tall = matchMedia('(max-aspect-ratio:1/1)').matches && !!CAM.m;
var V = tall ? 'm' : 'd', C = CAM[V], N = C.length, MID = (N - 1) / 2, AR = tall ? 1080 / 1350 : 1920 / 1200, DW = tall ? 160 : 240, DH = tall ? 200 : 150, SH = tall ? -.56 : -.36, slow = (navigator.connection || {}).saveData;
if (CAM.eve.indexOf(V) < 0) $('.pair', box).hidden = true;
var pos = MID, goal = MID, v = 0, hold = null, way = 1, eve = 0, wish = 'day', near = false, vis = false, run = false, last = 0, used = false, tour = 0, ok = false, dead = false, rest = null, tau = 140, LOW = .1;
function name(l, i) { return DIR + V + '-' + l + '-' + ('00' + i).slice(-3) + '.webp'; }
function mix(i) { var a = Math.max(0, Math.min(N - 1, Math.floor(i))), b = Math.min(N - 1, a + 1), t = i - a; return C[a].map(function (x, k) { return x + (C[b][k] - x) * t; }); }

/* ---------------------------------------------------------------- photographs: from the shown one outwards, first every eighth, then the gaps */
function Set(l) { this.l = l; this.blob = {}; this.tex = {}; this.age = {}; this.busy = {}; this.queue = null; this.live = 0; this.err = 0; }
Set.prototype.order = function () { var o = [], seen = {}, c = Math.max(0, Math.min(N - 1, Math.round(pos))); (slow ? [8] : [8, 4, 2, 1]).forEach(function (s) { for (var d = 0; d < N; d += s) [c - d, c + d].forEach(function (i) { if (!seen[i] && i >= 0 && i < N) { seen[i] = 1; o.push(i); } }); [0, N - 1].forEach(function (i) { if (!seen[i]) { seen[i] = 1; o.push(i); } }); }); return o; };
Set.prototype.pump = function () { if (!this.queue) this.queue = this.order(); var me = this; while (this.live < 4 && this.queue.length) (function (i) { me.live++; fetch(name(me.l, i)).then(function (r) { if (!r.ok) throw r.status; return r.blob(); }).then(function (b) { me.live--; me.blob[i] = b; me.err = 0; kick(); me.pump(); }, function () { me.live--; if (++me.err < 12) { me.queue.push(i); setTimeout(function () { me.pump(); }, 500 * me.err); } }); })(this.queue.shift()); };
/* unpacked pictures are heavy: a few around the shown one are kept, the farthest go first */
Set.prototype.need = function (i) {
  i = Math.max(0, Math.min(N - 1, i)); if (this.tex[i]) { this.age[i] = ++clock; return; } if (!this.blob[i] || this.busy[i] || flying > 1) return; var me = this; this.busy[i] = 1; flying++;
  createImageBitmap(this.blob[i]).then(function (m) { flying--; delete me.busy[i]; if (dead) return; var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); if (m.close) m.close(); flat(gl.LINEAR); me.tex[i] = t; me.age[i] = ++clock; me.trim(); kick(); }, function () { flying--; delete me.busy[i]; delete me.blob[i]; });
};
Set.prototype.trim = function () { var k = Object.keys(this.tex), max = tall ? 7 : 9, at = pos; if (k.length <= max) return; k.sort(function (a, b) { return Math.abs(b - at) - Math.abs(a - at); }).slice(0, k.length - max).forEach(function (i) { gl.deleteTexture(this.tex[i]); delete this.tex[i]; }, this); };
Set.prototype.pair = function (p) { var a = -1, b = -1; Object.keys(this.tex).forEach(function (k) { k = +k; if (k <= p + 1e-4 && k > a) a = k; if (k >= p - 1e-4 && (b < 0 || k < b)) b = k; }); if (a < 0) a = b; if (b < 0) b = a; return a < 0 ? null : [a, b, b > a ? (p - a) / (b - a) : 0]; };
var clock = 0, flying = 0, day = new Set('day'), dusk = new Set('eve');

/* ---------------------------------------------------------------- drawing */
var gl = null, P = {}, dep = null, grid = 0, W = 0, H = 0;
var CAMS = 'uniform vec3 sp,tp;uniform vec4 sc,tc;const float SH=' + SH.toFixed(3) + ';' +      /* c: sin yaw, cos yaw, tan of half the width, height / width */
  'vec3 ray(vec2 q,vec4 c){vec2 k=vec2(q.x*c.z,q.y*c.z*c.w+SH*c.z);return vec3(c.x+c.y*k.x,c.y-c.x*k.x,k.y);}' +
  'vec3 see(vec3 x,vec3 p,vec4 c){vec3 d=x-p;float w=d.x*c.x+d.y*c.y;return vec3((d.x*c.y-d.y*c.x)/(w*c.z),(d.z/w-SH*c.z)/(c.z*c.w),w);}' +
  'uniform sampler2D dep;uniform vec4 tile;float far(vec2 q){vec2 u=clamp(vec2(q.x,-q.y)*.5+.5,vec2(.5)/vec2(DW,DH),1.-vec2(.5)/vec2(DW,DH));return 1./(textureLod(dep,tile.xy+u*tile.zw,0.).r*1.6+.15);}';
function program(a, b) { var p = gl.createProgram(); [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, '#version 300 es\nprecision highp float;precision highp int;\n#define DW ' + DW + '.\n#define DH ' + DH + '.\n' + x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s); gl.attachShader(p, s); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw gl.getProgramInfoLog(p); var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var q = gl.getActiveUniform(p, i).name; u[q] = gl.getUniformLocation(p, q); } return { p: p, u: u }; }
function flat(f) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
function open(m) {
  gl = cv.getContext('webgl2', { alpha: true, antialias: false, depth: true }); if (!gl) throw 'no webgl2';
  P.warp = program('in vec2 g;uniform vec3 crop;out vec2 uv;' + CAMS + 'void main(){vec2 q=g*2.-1.;uv=vec2(g.x,1.-g.y);float d=far(q),m=d;for(int i=0;i<9;i++)m=min(m,far(q+vec2(float(i%3-1)/DW,float(i/3-1)/DH)*2.));if(1./m-1./d>.022)d=m;vec2 e=q*(1.+.06*step(.9999,max(abs(q.x),abs(q.y))));vec3 s=see(sp+ray(e,sc)*d,tp,tc);float w=max(s.z,.05);gl_Position=vec4((s.xy*crop.xy+vec2(0.,crop.z))*w,(w-.12)/(9.-.12)*2.*w-w,w);}',
    /* where a near thing has moved off, the net is stretched over a place this photograph never saw: there the other photograph speaks */
    'in vec2 uv;uniform sampler2D pic;uniform float k,cut;uniform vec2 res;out vec4 o;void main(){vec2 g=vec2(dFdx(uv.x),-dFdy(uv.y))*res;if(cut>.5&&min(g.x,g.y)<.62)discard;o=vec4(texture(pic,uv).rgb*k,k);}');
  /* one corner of the net for every point of the distance map */
  var w = DW, h = DH, a = new Float32Array(w * h * 2), e = new Uint16Array((w - 1) * (h - 1) * 6), i, j, n = 0; for (j = 0; j < h; j++) for (i = 0; i < w; i++) { a[(j * w + i) * 2] = i / (w - 1); a[(j * w + i) * 2 + 1] = j / (h - 1); }
  for (j = 0; j < h - 1; j++) for (i = 0; i < w - 1; i++) { var q = j * w + i; e[n++] = q; e[n++] = q + 1; e[n++] = q + w; e[n++] = q + 1; e[n++] = q + w + 1; e[n++] = q + w; } grid = n;
  P.net = gl.createVertexArray(); gl.bindVertexArray(P.net); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); var L = gl.getAttribLocation(P.warp.p, 'g'); gl.enableVertexAttribArray(L); gl.vertexAttribPointer(L, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, e, gl.STATIC_DRAW); gl.bindVertexArray(null);
  dep = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dep); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m); flat(gl.NEAREST); P.rows = m.height / DH; P.cols = m.width / DW;
}
function size() { if (!gl) return; var b = view.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), mx = tall ? 1080 : 1920, w = Math.round(Math.min(b.width * d, mx * 1.1)), h = Math.round(w * b.height / b.width); if (w === W && h === H) return; W = cv.width = w; H = cv.height = h; }
function cam(u, c, n) { var a = c[3] * Math.PI / 180; gl.uniform3f(u[n + 'p'], c[0], c[1], c[2]); gl.uniform4f(u[n + 'c'], Math.sin(a), Math.cos(a), 18 / c[4], 1 / AR); }
function tile(u, i) { gl.uniform4f(u.tile, (i % P.cols) / P.cols, Math.floor(i / P.cols) / P.rows, 1 / P.cols, 1 / P.rows); }
function crop(u) { var r = W / H / AR, z = 1.012; var y = r > 1 ? r * z : z; gl.uniform3f(u.crop, r > 1 ? z : z / r, y, (y - 1) * LOW); }
function layer(set, i, k, cut) { var u = P.warp.u; gl.uniform1f(u.cut, cut ? 1 : 0); cam(u, C[i], 's'); tile(u, i); gl.uniform1f(u.k, k); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, set.tex[i]); gl.clear(gl.DEPTH_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, grid, gl.UNSIGNED_SHORT, 0); }
function draw() {
  size(); var here = mix(pos), at = null; gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(P.warp.p); gl.bindVertexArray(P.net); var u = P.warp.u; gl.uniform1i(u.pic, 0); gl.uniform1i(u.dep, 1); cam(u, here, 't'); crop(u); var cr = W / H / AR; gl.uniform2f(u.res, W * 1.012 * (cr > 1 ? 1 : 1 / cr), H * 1.012 * (cr > 1 ? cr : 1)); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, dep);
  [[day, eve < 1 ? 1 : 0], [dusk, eve]].forEach(function (s) { if (!s[1]) return; var q = s[0].pair(pos); if (!q) return; at = q; var w = Math.max(0, Math.min(1, (q[2] - .12) / .76)); w = w * w * (3 - 2 * w); if (q[1] === q[0] || q[2] < .004) layer(s[0], q[0], s[1]); else { layer(s[0], q[1], s[1]); layer(s[0], q[0], s[1], 1); if (w > 0) layer(s[0], q[1], s[1] * w, 1); } });
  if (!at) return false;
  gl.bindVertexArray(null); return true;
}

/* ---------------------------------------------------------------- one clock, it stands when nothing moves or nothing is seen */
function kick() { if (!run && vis && ok) { run = true; last = performance.now(); requestAnimationFrame(tick); } }
function tick(t) {
  if (!vis || dead) { run = false; return; } var dt = Math.min(48, Math.max(1, t - last)), set = eve > .5 || wish === 'eve' ? dusk : day, busy = false; last = t;
  if (tour) { var q = (t - tour) / 3400; if (q >= 1) { tour = 0; goal = MID; } else goal = MID - MID * .34 * Math.sin(q * 2 * Math.PI) * (1 - q * .25); }
  if (!hold && !tour) { if (v) { rest = Math.round(Math.max(0, Math.min(N - 1, goal + v * 260))); tau = Math.abs(v) > .002 ? 250 : 140; v = 0; } if (rest === null) { rest = Math.round(Math.max(0, Math.min(N - 1, goal))); tau = 140; } goal += (rest - goal) * (1 - Math.exp(-dt / tau)); if (Math.abs(rest - goal) < .004) goal = rest; } else rest = null;   /* a throw knows at once on which photograph it ends */
  if (goal < 0) goal = 0; else if (goal > N - 1) goal = N - 1;
  var g = goal - pos; if (Math.abs(g) < .003) { pos = goal;  } else { pos += g * (1 - Math.exp(-dt / 85)); way = g > 0 ? 1 : -1; busy = true; }
  var f = Math.floor(pos + 1e-4), quiet = hold || t - rolled > 140; if (quiet) (way > 0 ? [0, 1, 2, -1, 3, 4] : [1, 0, -1, 2, -2, -3]).forEach(function (d) { set.need(f + d); }); if (eve > 0 && eve < 1) { day.need(f); day.need(f + 1); }
  var e = wish === 'eve' && dusk.pair(pos) ? 1 : wish === 'day' ? 0 : eve; if (wish === 'day' && !day.pair(pos)) { day.need(Math.round(pos)); e = eve; } if (e !== eve) { eve = calm ? e : eve + (e - eve) * (1 - Math.exp(-dt / 170)); if (Math.abs(e - eve) < .006) eve = e; busy = true; }
  if (draw()) view.classList.add('is-on'); view.setAttribute('aria-valuenow', Math.round(pos / (N - 1) * 100));
  if (busy || hold || v || tour || flying || pos !== goal || !hold && goal !== Math.round(goal)) requestAnimationFrame(tick); else run = false;
}

/* ---------------------------------------------------------------- hand and keys */
function own() { used = true; tour = 0; rest = null; }
if (!calm) {
  view.addEventListener('pointerdown', function (e) { if (e.button || hold || !ok) return; hold = { id: e.pointerId, x: e.clientX, y: e.clientY, g: pos, on: false, l: e.clientX, t: e.timeStamp }; v = 0; });
  view.addEventListener('pointermove', function (e) { if (!hold || e.pointerId !== hold.id) return; var k = (N - 1) * .86 / view.clientWidth, dx = e.clientX - hold.x; if (!hold.on) { if (Math.abs(dx) < 5) return; hold.on = true; own(); goal = hold.g; hold.x = e.clientX; dx = 0; view.classList.add('is-held'); if (view.setPointerCapture) view.setPointerCapture(e.pointerId); } goal = hold.g - dx * k; var s = -(e.clientX - hold.l) * k / Math.max(6, e.timeStamp - hold.t); v = v * .6 + s * .4; hold.l = e.clientX; hold.t = e.timeStamp; kick(); });
  var drop = function (e) { if (!hold || e.pointerId !== hold.id) return; if (!hold.on || e.type !== 'pointerup' || e.timeStamp - hold.t > 90) v = 0; v = Math.max(-.045, Math.min(.045, v)); hold = null; view.classList.remove('is-held'); kick(); };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { view.addEventListener(n, drop); addEventListener(n, drop); });
  /* once the hand turns the room the browser must not take the swipe for a throw of its own: after such a throw it swallows the next tap on a button */
  view.addEventListener('touchmove', function (e) { if (hold && hold.on && e.cancelable) e.preventDefault(); }, { passive: false });
  view.addEventListener('dragstart', function (e) { e.preventDefault(); });
}
view.addEventListener('keydown', function (e) { var d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0; if (e.key === 'Home') goal = 0; else if (e.key === 'End') goal = N - 1; else if (!d) return; e.preventDefault(); own(); v = 0; if (d) goal = Math.max(0, Math.min(N - 1, Math.round(goal) + d * 3)); if (calm) pos = goal; kick(); });
box.querySelectorAll('[data-light]').forEach(function (b) { b.addEventListener('click', function () { wish = b.dataset.light; box.querySelectorAll('[data-light]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); if (!ok) { img.previousElementSibling && img.previousElementSibling.remove(); img.src = name(wish, MID); return; } if (wish === 'eve') dusk.pump(); kick(); }); });

/* ---------------------------------------------------------------- the pictures come when the part is near, the clock runs when it is seen */
function plain() { ok = false; dead = true; box.classList.add('is-plain'); }
function begin() {
  if (near) return; near = true; var m = new Image(); m.onload = function () { try { open(m); } catch (e) { plain(); return; } ok = true; day.pump(); if (wish === 'eve') dusk.pump(); kick(); }; m.onerror = plain; m.src = DIR + V + '-depth.webp';
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); plain(); view.classList.remove('is-on'); });
}
function watch(el, on, off, m) { if (!window.IntersectionObserver) { on(); return; } new IntersectionObserver(function (e) { e[e.length - 1].isIntersecting ? on() : off(); }, { rootMargin: m }).observe(el); }
/* nothing is fetched or unpacked while the page is being scrolled: who flies past the room pays nothing for it */
var rolled = -1e9, here = false, wait = 0; function rest_() { clearTimeout(wait); wait = setTimeout(function () { if (!here) return; if (near) kick(); else if (document.readyState === 'complete') begin(); else rest_(); }, 170); }
addEventListener('scroll', function () { rolled = performance.now(); if (here) rest_(); }, { passive: true }); view.addEventListener('pointerdown', begin);
watch(view, function () { here = true; rest_(); }, function () { here = false; }, '-8% 0px');
watch(view, function () { vis = true; kick(); if (!calm && !used && !tour) { var w = setInterval(function () { if (used || !vis) { clearInterval(w); return; } if (performance.now() - rolled > 500 && Object.keys(day.blob).length >= (slow ? 4 : N * .7)) { clearInterval(w); tour = performance.now(); used = true; kick(); } }, 250); } }, function () { vis = false; }, '-20% 0px');
addEventListener('resize', kick);
window.vi7view = { get state() { return { pos: pos, goal: goal, n: N, ok: ok, eve: eve, run: run, day: Object.keys(day.blob).length, dusk: Object.keys(dusk.blob).length, tex: Object.keys(day.tex).length }; }, go: function (i) { own(); goal = i; kick(); }, jump: function (i) { own(); goal = pos = i; kick(); }, still: function (i) { own(); hold = i < 0 ? null : { id: -9 }; if (i >= 0) goal = pos = i; kick(); } };
})();
