/* below the first screen: the sand that runs off the plate, the room, the table with the systems, the message. Each part moves only while it is seen */
(function () {
'use strict';
var $ = function (s, p) { return (p || document).querySelector(s); }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, tall = matchMedia('(max-aspect-ratio:1/1)'), T = {"dot": ".", "across": "The wave runs along the room.", "along": "The wave runs across the room.", "room": "My room is {l} × {w} m, the loudspeaker {x} m from the left and {y} m from the back wall. Bass builds up at {f} Hz.", "hello": "Hello! I am writing from the Vi7 Audio page.", "rim": 15, "back": 24, "grain": 1.0, "img": "../img/tray.webp", "sl": [414, 457, 407, 457], "bw": [107.115, 118.14, 105.418, 118.14], "outs": [84.675, 95.7, 82.978, 95.7], "k_2": "I listen to", "k_3": "My name is", "l_contact": "Phone or e-mail"}, SIN = 0.76604, COS = 0.64279, clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
var fmt = function (v) { return v.toFixed(1).replace('.', T.dot); };
/* seen(el, on, off): the only switch for all of them */
function seen(el, on, off, m) { if (!window.IntersectionObserver) { on(); return; } new IntersectionObserver(function (e) { e[e.length - 1].isIntersecting ? on() : off(); }, { rootMargin: m || '0px' }).observe(el); }

/* ---------------------------------------------------------------- the room */
var set = $('#set'), tray = $('#tray'), spk = $('#spk'), out = $('#bass'), more = $('#more'), rl = $('#rl'), rw = $('#rw'), S = null, G = null, L = +rl.value, W = +rw.value, sx = .16, sy = .88, pick = 0, list = [], run = false, vis = false, moved = -1e9, last = 0, half = 0, dirty = true, used = false, own = false, tour = 0, k = 1, U = 1, booted = false, seenT = 0;
function lay() {                                                 /* the tray keeps the proportions of the room and always fills its place */
  var b = set.getBoundingClientRect(), z = innerWidth <= 860 ? 1 : 1.5, w = b.width - 2 * T.rim * z, h = b.height - (T.back + 24) * z; k = Math.min(w / W, h / (L * SIN)); var iw = W * k, ih = L * k * SIN; U = Math.max(L, W) * k / 2;
  tray.style.width = iw + 'px'; tray.style.height = ih + 'px'; place(); photo(iw, ih, z); return [iw, ih];
}
/* the photograph of the tray, cut in nine and put together on whole pixels: no seams at any density */
var shot = null, tp = $('.tray__p', tray);
function photo(iw, ih, z) {
  if (!shot || !shot.naturalWidth) return; var d = Math.min(3, window.devicePixelRatio || 1), c = tp.getContext('2d'), W0 = shot.naturalWidth, H0 = shot.naturalHeight, q = function (v) { return Math.round(v * z * d); }, o = T.outs.map(q), b = T.bw.map(q), w = Math.round(iw * d) + o[3] + o[1], h = Math.round(ih * d) + o[0] + o[2], s = T.sl, X = [0, s[3], W0 - s[1], W0], Y = [0, s[0], H0 - s[2], H0], x = [0, b[3], w - b[1], w], y = [0, b[0], h - b[2], h];
  tp.width = w; tp.height = h; tp.style.cssText = 'left:' + -o[3] / d + 'px;top:' + -o[0] / d + 'px;width:' + w / d + 'px;height:' + h / d + 'px'; c.imageSmoothingQuality = 'high';
  for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) c.drawImage(shot, X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j], x[i], y[j], x[i + 1] - x[i], y[j + 1] - y[j]); tray.classList.add('is-drawn');
}
function place() { spk.style.left = sx * 100 + '%'; spk.style.top = (1 - sy) * 100 + '%'; }
function fit() { if (!G) return; var a = lay(), d = Math.min(3, Math.max(2, window.devicePixelRatio || 1)), e = 14, w = a[0] + 2 * e, h = a[1] + 2 * e; if (w * d > 2000) d = 2000 / w; var x = 2 * U / w, y = 2 * U / h; G.size({ m: new Float32Array([x, 0, 0, 0, 0, y * SIN, .2, 0, 0, y * COS, -.2, 0, 0, 0, 0, 1]), z: 0, g: (innerWidth <= 860 ? .62 : .80) * T.grain / U, pile: 9 / U, px: U * d, w: Math.round(w * d), h: Math.round(h * d) }); G.cv.style.width = w + 'px'; G.cv.style.height = h + 'px'; }
function count(first) {
  S && S.room(L, W, sx, sy); var M = S || calcOnly(); list = M.loud(3); var top = list[0]; list.sort(function (a, b) { return a.f - b.f; }); if (!own || pick >= list.length) pick = list.indexOf(top); var q = list[pick]; out.textContent = Math.round(q.f);
  more.innerHTML = list.map(function (z, i) { return '<button type="button" data-i="' + i + '" aria-pressed="' + (i === pick) + '">' + Math.round(z.f) + ' Hz</button>'; }).join('');
  rl.setAttribute('aria-valuetext', fmt(L) + ' m'); rw.setAttribute('aria-valuetext', fmt(W) + ' m'); $('#rlo').textContent = fmt(L) + ' m'; $('#rwo').textContent = fmt(W) + ' m';
  $('#where').textContent = q.n ? T.across : T.along; note(); if (S) { S.tune(q.f); S.across(q); if (calm || first) { S.settle(q.f, q); G && (G.den(), G.draw()); } moved = performance.now(); }
}
var bare = null; function calcOnly() { bare = bare || Object.create(Sand.prototype); bare.box = true; bare.room(L, W, sx, sy); return bare; }
/* made ready in small steps while the visitor is still at the plate, so that nothing heavy happens during the scroll */
var step1 = 0;
function ready() {
  var mob = Math.min(innerWidth, innerHeight) < 700; if (step1 > 2) return true;
  try { if (step1 === 0) { S = new Sand(mob ? 26000 : 44000, 11, true); S.room(L, W, sx, sy); } else if (step1 === 1) { var q = S.loud(3)[0]; S.tune(q.f); S.across(q); if (calm) S.settle(q.f, q); else S.spread(); } else { G = new Stage($('.sift canvas', tray), S, function () { G = null; }, function () { G = new Stage($('.sift canvas', tray), S); fit(); }); fit(); } }
  catch (e) { S = G = null; step1 = 9; set.classList.add('is-flat'); count(); return true; } return ++step1 > 2;
}
function early() { if (!ready()) idle(early); }
function idle(f) { window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f, 60); }
function boot() {
  if (booted) return; booted = true; while (!ready()); if (!G) return;
  fit(); count(calm); set.classList.add('is-live'); if (!calm) setTimeout(function () { S.hit(.5); moved = performance.now(); go(); }, 200);
}
function go() { if (!run && vis && G) { run = true; last = performance.now(); requestAnimationFrame(tick); } }
function tick(t) {
  var dt = Math.min(.04, Math.max(.001, (t - last) / 1000)); last = t; if (!vis) { run = false; return; }
  if (tour) { var p = (t - tour) / 3000; if (p >= 1) { tour = 0; p = 1; } p = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; sx = .16 + .30 * Math.sin(p * Math.PI) ; sy = .88 - .30 * Math.sin(p * Math.PI); place(); dirty = true; }
  if (dirty) { dirty = false; fitted(); count(); }
  S.drive += ((!calm && t - moved < 1500 ? 1 : 0) - S.drive) * Math.min(1, dt * 9); if (S.drive < .02 && t - moved > 1500) S.drive = 0; var up = S.step(dt); if (half ^= 1) { S.pile(); G.den(); } G.draw(); if (up || S.drive || tour) { requestAnimationFrame(tick); return; } S.pile(); G.den(); G.draw(); run = false;
}
var was = ''; function fitted() { var s = L + '/' + W; if (s !== was) { was = s; fit(); } }
function change() { used = true; if (change.dims) own = change.dims = false; tour = 0; dirty = true; if (G) go(); else { lay(); count(); } }
rl.addEventListener('input', function () { L = +rl.value; change.dims = true; change(); }); rw.addEventListener('input', function () { W = +rw.value; change.dims = true; change(); });
more.addEventListener('click', function (e) { var i = e.target.dataset.i; if (i !== undefined) { pick = +i; own = true; change(); var b = more.children[pick]; setTimeout(function () { more.children[pick] && more.children[pick].focus({ preventScroll: true }); }, 60); } });
var grip = null; function to(x, y) { sx = clamp(x, .04, .96); sy = clamp(y, .05, .95); place(); change(); }
tray.addEventListener('pointerdown', function (e) { if (e.button) return; var b = tray.getBoundingClientRect(), own = spk.contains(e.target); grip = { id: e.pointerId, dx: own ? sx - (e.clientX - b.left) / b.width : 0, dy: own ? sy - (1 - (e.clientY - b.top) / b.height) : 0 }; if (!own && e.pointerType === 'touch') { grip = null; return; } tray.setPointerCapture && tray.setPointerCapture(e.pointerId); spk.classList.add('is-held'); if (!own) drag(e); });
function drag(e) { var b = tray.getBoundingClientRect(); to((e.clientX - b.left) / b.width + grip.dx, 1 - (e.clientY - b.top) / b.height + grip.dy); }
tray.addEventListener('pointermove', function (e) { if (grip && grip.id === e.pointerId) drag(e); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { tray.addEventListener(n, function (e) { if (grip && grip.id === e.pointerId) { grip = null; spk.classList.remove('is-held'); } }); });
tray.addEventListener('dragstart', function (e) { e.preventDefault(); });
spk.addEventListener('keydown', function (e) { var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!d) return; e.preventDefault(); to(sx + d[0] * .1 / W, sy + d[1] * .1 / L); });
var near = function () { $('#tuba').classList.add('is-near'); if (shot) return; shot = new Image(); shot.onload = lay; shot.src = T.img; }; var soon = function () { near(); setTimeout(function () { idle(early); }, 3400); }; if (document.readyState === 'complete') soon(); else addEventListener('load', soon);
seen(set, function () { vis = true; near(); boot(); go(); if (!calm && !used && !seenT) { seenT = setTimeout(function () { if (!used && vis && G) { tour = performance.now(); go(); } }, 1700); } }, function () { vis = false; }, '-12% 0px');
addEventListener('resize', function () { was = ''; if (G) { dirty = true; vis ? go() : 0; } else lay(); });

/* a finger that only passes over a ruler while the page scrolls leaves it as it was */
document.querySelectorAll('input[type=range]').forEach(function (i) { var v = null; i.addEventListener('pointerdown', function () { v = i.value; }, true); i.addEventListener('pointercancel', function () { if (v === null) return; var o = v; v = null; setTimeout(function () { i.value = o; i.dispatchEvent(new Event('input', { bubbles: true })); }, 0); }); });

/* ---------------------------------------------------------------- the table. A wide window shows the whole line at once and nothing moves; an upright one walks along it with the scroll of the page.
   Where the browser can tie the walk to the scroll by itself (css, view timeline) the script only gives the section its length */
var line = $('#line'), run2 = $('#rail'), on2 = false, self = !!(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'));
function road() { return Math.max(0, run2.scrollWidth - innerWidth); }
function pave() { var w = !calm && tall.matches; line.classList.toggle('is-ride', w); line.classList.toggle('is-self', w && self); if (w) { run2.removeAttribute('tabindex'); line.style.height = Math.round(line.firstElementChild.offsetHeight + road() * 1.05) + 'px'; line.style.setProperty('--road', -road() + 'px'); ride(); } else { line.style.height = run2.style.transform = ''; if (calm && tall.matches) run2.tabIndex = 0; else run2.removeAttribute('tabindex'); } }
function ride() { if (!on2 || self || !line.classList.contains('is-ride')) return; var b = line.getBoundingClientRect(), p = clamp(-b.top / Math.max(1, b.height - line.firstElementChild.offsetHeight), 0, 1); run2.style.transform = 'translate3d(' + (-p * road()).toFixed(1) + 'px,0,0)'; }
pave(); addEventListener('load', pave); addEventListener('resize', pave); if (!calm) { seen(line, function () { on2 = true; ride(); }, function () { on2 = false; }, '20% 0px'); addEventListener('scroll', ride, { passive: true }); }
seen(line, function () { line.querySelectorAll('img').forEach(function (i) { i.loading = 'eager'; if (i.decode) i.decode().catch(function () {}); }); }, function () {}, '80% 0px');

/* ---------------------------------------------------------------- the sand that runs off the plate while the page is scrolled */
var pour = $('#pour'), c2 = pour.getContext('2d'), Q = null, on3 = false, box = null, wait = false;
function lie() {
  var m = pour.parentNode.getBoundingClientRect(), l = $('#live').getBoundingClientRect(), t = tray.getBoundingClientRect(), d = Math.min(innerWidth < 760 ? 1.5 : 2, window.devicePixelRatio || 1), y0 = l.top + l.height * .72 - m.top, y1 = t.top - m.top + 6; box = { x: l.left + l.width / 2, r: l.width * .47, h: l.height * .22, y0: y0, H: Math.max(200, y1 - y0), w: m.width, d: d, tx: t.left - m.left, tw: t.width };
  pour.style.top = y0 + 'px'; pour.style.height = box.H + 'px'; pour.width = Math.round(m.width * d); pour.height = Math.round(box.H * d);
  if (!Q) { var s = 5, r = function () { s = s * 1664525 + 1013904223 >>> 0; return s / 4294967296; }, n = innerWidth < 760 ? 1500 : 3400; Q = []; for (var i = 0; i < n; i++) { var a = (r() + r() + r()) / 1.5 - 1; Q.push([a, r() * r(), r(), r(), i % 5]); } }
}
var INK = ['#f4f0e7', '#d8cdba', '#efe9dc', '#a99c87', '#7f7667'];
function spill() {
  wait = false; if (!on3 || !box) return; var p = scrollY / (innerHeight * .92), d = box.d, H = box.H; c2.clearRect(0, 0, pour.width, pour.height); if (p <= .02 || p > 1.25) return;
  for (var j = 0; j < 5; j++) { c2.fillStyle = INK[j]; for (var i = j; i < Q.length; i += 5) { var q = Q[i], t = (p * 1.35 - .02 - q[1] * .62) / .62; if (t <= 0 || t >= 1) continue; var e = t * t * (1.9 - .9 * t), sx0 = box.x + q[0] * box.r, y = Math.sqrt(Math.max(0, 1 - q[0] * q[0])) * box.h, ex = box.tx + (.5 + .5 * q[0] * .9 + (q[2] - .5) * .1) * box.tw, x = sx0 + (ex - sx0) * t * t + (q[2] - .5) * 16 * t; y += (H - y) * e; var z = (1.1 + q[3] * 1.1) * d; c2.fillRect(x * d, y * d, z, z * (1 + e * .5)); } }
}
if (!calm) { addEventListener('load', lie); addEventListener('resize', lie); if (document.readyState === 'complete') lie(); seen(pour.parentNode, function () { on3 = true; }, function () { on3 = false; }); addEventListener('scroll', function () { if (on3 && !wait && scrollY < innerHeight * 1.4) { wait = true; requestAnimationFrame(spill); } }, { passive: true }); }

/* ---------------------------------------------------------------- the message. The page has no server: it writes the text, the visitor sends it.
   MAIL: put the address of the company here and a second button, "by e-mail", appears by itself */
var MAIL = '', form = $('#kiri form'), said = '';
function note() { var x = fmt(sx * W), y = fmt((1 - sy) * L), f = out.textContent; $('#my-room').textContent = fmt(L) + ' × ' + fmt(W) + ' m'; $('#my-x').textContent = x + ' m'; $('#my-y').textContent = y + ' m'; $('#my-hz').textContent = f + ' Hz'; said = T.room.replace('{l}', fmt(L)).replace('{w}', fmt(W)).replace('{x}', x).replace('{y}', y).replace('{f}', f); }
function text() { var v = function (n) { return form.elements[n].value.trim(); }, o = [T.hello, said]; if (v('music')) o.push(T.k_2 + ' ' + v('music') + '.'); if (v('name')) o.push(T.k_3 + ' ' + v('name') + '.'); if (v('contact')) o.push(T.l_contact + ': ' + v('contact')); return o.join('\n'); }
/* a blank grows with what is written in it */
var pen = document.createElement('canvas').getContext('2d'); function grow(i) { var c = getComputedStyle(i); pen.font = c.fontWeight + ' ' + c.fontSize + ' ' + c.fontFamily; i.style.width = Math.ceil(pen.measureText(i.value || i.placeholder).width + parseFloat(c.fontSize) * .5) + 'px'; }
function blanks() { form.querySelectorAll('input').forEach(grow); } form.addEventListener('input', function (e) { if (e.target.name) grow(e.target); }); blanks(); addEventListener('load', blanks); addEventListener('resize', blanks); if (document.fonts && document.fonts.ready) document.fonts.ready.then(blanks);
form.addEventListener('submit', function (e) { e.preventDefault(); var a = e.submitter && e.submitter.value === 'mail'; if (a) location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Vi7 Audio') + '&body=' + encodeURIComponent(text()); else window.open('https://wa.me/37129454104?text=' + encodeURIComponent(text()), '_blank', 'noopener'); });
if (MAIL) $('#bymail').hidden = false;
$('#sendroom').addEventListener('click', function () { note(); setTimeout(function () { form.elements.music.focus({ preventScroll: true }); }, calm ? 0 : 700); });
lay(); count(); window.vi7room = { get state() { return { L: L, W: W, sx: sx, sy: sy, list: list, run: run, vis: vis, on: S ? S.awake : null }; }, text: text };
})();
