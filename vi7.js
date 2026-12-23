/* one tone drives everything: the number on the floor, the sand on the plate, the dial and, only after a press, the music */
(function () {
'use strict';
var CAM = {"d":{"m":[4.72222,0.0,0.0,4.06111,0.0,3.14868,7.79325,-5.30882,0.0,1.002,0.0,15.6645,0.0,1.0,0.0,15.833],"z":0.37,"f":2.3611,"b":[0.475,0.445,0.785,0.7],"g":0.0024,"pile":0.016},"m":{"m":[8.33333,0.0,0.0,0.0,0.0,2.21546,4.16667,-1.66667,0.0,1.002,0.0,12.36276,0.0,1.0,0.0,12.53786],"z":0.37,"f":4.1667,"b":[0.155,0.4,0.845,0.61],"g":0.003,"pile":0.016}}, F0 = 122,F1=1080,FS=587, $ = function (s) { return document.querySelector(s); }, scene = $('#scene'), live = $('#live'), spot = live.querySelector('.spot i'), cone = live.querySelector('.cone'), dial = $('#hz'), tone = $('#tone');
var tall = matchMedia('(max-aspect-ratio:1/1)'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, LN = Math.log(F1 / F0);
var hz = FS, want = FS, shown = FS, touched = false, cam = CAM[tall.matches ? 'm' : 'd'];
var toF = function (k) { return F0 * Math.exp(LN * k / 1000); }, toK = function (f) { return Math.log(f / F0) / LN * 1000; }, clamp = function (f) { return f < F0 ? F0 : f > F1 ? F1 : f; };

/* ---------------------------------------------------------------- the sand, drawn over the photographed plate */
var level = 0, S = null, G = null, n = 0, ready = false, seenHero = true;
function matrix() {                                               /* the camera of the render, cut to the canvas */
  var a = cam.m, b = cam.b, sx = b[2] - b[0], sy = b[3] - b[1], cx = b[0] + b[2] - 1, cy = 1 - b[1] - b[3], o = new Float32Array(16), i; for (i = 0; i < 4; i++) { o[i * 4] = (a[i] - cx * a[12 + i]) / sx; o[i * 4 + 1] = (a[4 + i] - cy * a[12 + i]) / sy; o[i * 4 + 2] = a[8 + i]; o[i * 4 + 3] = a[12 + i]; } return o;
}
function start() {
  var mob = Math.min(innerWidth, innerHeight) < 700, cores = navigator.hardwareConcurrency || 4; n = mob ? cores > 4 ? 40000 : 30000 : cores > 4 ? 80000 : 50000;
  try { S = new Sand(n, 7); if (calm || touched) S.settle(hz); else { S.tune(hz); S.aim(); S.spread(); } G = new Stage(live.querySelector('canvas'), S, function () { ready = false; live.classList.remove('is-on'); hz = want = FS; window.num(FS); }, start); } catch (e) { S = G = null; plain(); return; }
  ready = true; size(); var im = new Image(); im.onload = function () { live.classList.add('is-on'); }; im.src = getComputedStyle(live).backgroundImage.slice(5, -2);
}
/* no way to draw the sand: the photographed figure stays, the dial goes */
function plain() { document.querySelector('.dial').hidden = true; document.documentElement.classList.add('plain'); }
function size() {
  cam = CAM[tall.matches ? 'm' : 'd']; if (!ready) return; var b = live.getBoundingClientRect(), d = Math.min(3 - level * .75, Math.max(2 - level * .25, window.devicePixelRatio || 1)); if (b.width * d > 2200) d = 2200 / b.width;
  G.size({ m: matrix(), z: cam.z, g: cam.g * Math.sqrt((cam === CAM.m ? 60000 : 80000) / n), pile: cam.pile, px: cam.f * scene.clientWidth * d, w: Math.round(b.width * d), h: Math.round(b.height * d) });
}

/* ---------------------------------------------------------------- one clock for everything that moves; it stops when the sand lies still */
var run = false, last = 0, half = 0, tour = null, moved = -1e9, slow = 0, seen = 0, push = 0;
function kick() { if (!run) { run = true; last = performance.now(); requestAnimationFrame(tick); } }
function tick(t) {
  var gap = t - last, dt = Math.min(.04, Math.max(.001, gap / 1000)), up = 0; last = t;
  if (gap < 200 && ready && scrollY < 8 && ++seen > 20) { slow += ((gap > 30 ? 1 : 0) - slow) * .03; if (slow > .82 && level < 2) { level++; slow = 0; seen = 0; size(); } }          /* a tired phone gets a smaller canvas, not a stutter */
  if (tour) { var q = Math.min(1, Math.max(0, (t - tour.t) / tour.d)), w = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; want = tour.a * Math.pow(tour.b / tour.a, w); light(-.52 + 1.04 * w, .12, Math.sin(Math.PI * Math.min(1, q * 1.02))); if (q === 1) { tour = null; light(0, 0, 0); } }
  if (song) play();
  if (next && t - pluckAt >= 90) pluck(next);
  if (ring && t > ring && !hold && !song) hush(false);
  var g = Math.log(want / hz); if (Math.abs(g) > .0004) hz *= Math.exp(g * (1 - Math.exp(-dt * 18))); else hz = want;
  if (shown !== hz) { shown = hz; paint(); moved = t; }
  if (push > .004) { push *= Math.exp(-dt / .11); cone.style.opacity = push.toFixed(3); } else if (push) { push = 0; cone.style.opacity = 0; }
  if (ready && seenHero) {
    if (S.f !== hz) { S.tune(hz); S.aim(half); S.late = 2; } else if (S.late) { S.aim(half); S.late--; } half ^= 1;
    S.drive += ((!calm && (t - moved < 1500 || song || ring) ? 1 : 0) - S.drive) * Math.min(1, dt * 9); if (S.drive < .02 && t - moved > 1500 && !song && !ring) S.drive = 0;
    up = S.step(dt); if (half) { S.pile(); G.den(); } G.draw(); if (up || S.drive || S.late || tour || song || ring || push || next) { requestAnimationFrame(tick); return; } S.pile(); G.den(); G.draw();
  } else if (tour || song || ring || next || hz !== want) { requestAnimationFrame(tick); return; }
  run = false;
}
function paint() { var f = Math.round(hz); window.num(f); if (document.activeElement !== dial || tour || hold || song) dial.value = toK(hz); dial.setAttribute('aria-valuetext', f + ' Hz'); }
function go(f) { if (!S) return; S.pace = 1; tour = null; touched = true; f = clamp(f); if (armed) { pluck(near(f)); return; } want = f; if (calm) { hz = want; if (ready) { S.settle(hz); G.den(); } } kick(); }
/* a note is struck: the number, the figure, the big driver of the loudspeaker */
function strike(f, v) { if (S) S.pace = 1; want = hz = f; moved = performance.now(); if (ready) { if (calm) { S.settle(hz); G.den(); } else { S.tune(hz); S.aim(); S.late = 0; S.hit(v); } } if (!calm && coneOk) push = Math.max(push, Math.min(1, v * (f < 300 ? 1.05 : f < 600 ? .62 : .38))); kick(); }

/* ---------------------------------------------------------------- hand: anywhere on the picture, the dial, the keys. A patch of light follows it over the plate */
var hold = null, box = null;
function light(x, y, a) { spot.style.transform = 'translate(' + (x * 50).toFixed(2) + '%,' + (y * 50).toFixed(2) + '%)'; spot.style.opacity = a.toFixed(3); }
function under(e, a) { if (!box) box = spot.parentNode.getBoundingClientRect(); var x = (e.clientX - box.left) / box.width * 2 - 1, y = (e.clientY - box.top) / box.height * 2 - 1, r = Math.sqrt(x * x + y * y); if (r > 1.25 && !hold) { light(0, 0, 0); return; } if (r > .8) { x *= .8 / r; y *= .8 / r; } light(x, y, a); }
scene.addEventListener('pointerdown', function (e) { if (e.button || hold) return; box = null; hold = { id: e.pointerId, x: e.clientX, f: want, w: Math.max(320, Math.min(900, innerWidth)) }; scene.classList.add('is-held'); if (scene.setPointerCapture) scene.setPointerCapture(e.pointerId); if (tour) { tour = null; touched = true; want = hz; hold.f = hz; } under(e, 1); if (ready && !calm && !armed) { moved = performance.now(); S.hit(.35); kick(); } });
scene.addEventListener('pointermove', function (e) { if (!hold) { if (e.pointerType === 'mouse' && !tour) under(e, .6); return; } if (e.pointerId !== hold.id) return; under(e, 1); go(hold.f * Math.exp(LN * (e.clientX - hold.x) / hold.w)); });
scene.addEventListener('pointerleave', function () { if (!hold && !tour) light(0, 0, 0); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (x) { scene.addEventListener(x, function (e) { if (hold && e.pointerId === hold.id) { hold = null; scene.classList.remove('is-held'); light(0, 0, 0); if (ring) ring = performance.now() + 3200; kick(); } }); });
scene.addEventListener('dragstart', function (e) { e.preventDefault(); });
dial.addEventListener('input', function () { go(toF(+dial.value)); });
dial.addEventListener('keydown', function (e) { var s = /^Arrow(Right|Up)$/.test(e.key) ? 1 : /^Arrow(Left|Down)$/.test(e.key) ? -1 : 0; if (!s || !armed) return; e.preventDefault(); var L = Music.SCALE, i = L.indexOf(near(want)); pluck(L[Math.max(0, Math.min(L.length - 1, i + s))]); });

/* ---------------------------------------------------------------- music: only after a press. First the phrase; a hand on the plate takes over and plays by itself */
var ac = null, mus = null, song = null, armed = false, ring = 0, next = 0, pluckAt = 0, note = 0, coneOk = false, AC = window.AudioContext || window.webkitAudioContext;
function near(f) { return Music.SCALE.reduce(function (a, b) { return Math.abs(Math.log(b / f)) < Math.abs(Math.log(a / f)) ? b : a; }); }
function label(on) { tone.classList.toggle('is-on', on); tone.classList.toggle('is-song', !!(on && song)); tone.lastElementChild.textContent = on ? tone.dataset.off : tone.dataset.on; }
tone.style.setProperty('--len', (Music.LAST + 1.8) + 's');
function press() {
  if (song || ring) { hush(true); return; }
  try { ac = ac || new AC(); } catch (e) { return; } ac.resume(); if (mus) mus.stop(); mus = new Music(ac); var t = ac.currentTime + .15; mus.song(t); song = { t: t, i: 0 }; armed = touched = true; tour = null; light(0, 0, 0); note = 0; want = hz; label(true); kick();
  if (!calm && !coneOk) { var im = new Image(); im.onload = function () { coneOk = true; }; cone.classList.add('is-in'); im.src = getComputedStyle(cone).backgroundImage.slice(5, -2); }
}
function play() { var L = Music.SONG, t = ac.currentTime - Math.min(.3, ac.outputLatency || 0) - song.t; while (song && song.i < L.length && t >= L[song.i].t) { strike(L[song.i].f, L[song.i].v); song.i++; } if (t > Music.LAST + 1.8) hush(false); }
function pluck(f) {
  var t = performance.now(); if (f === note && !song) return; if (song) { mus.stop(); mus = null; song = null; } if (t - pluckAt < 90) { next = f; kick(); return; } next = 0; pluckAt = t; note = f; if (!mus) mus = new Music(ac); if (ac.state !== 'running') ac.resume();
  mus.note(f, ac.currentTime + .008, .5); ring = t + 3200; label(true); strike(f, .62);
}
/* off: with a soft edge, never a click. all = the visitor asked for silence, the plate stops playing under the hand too */
function hush(all) { if (mus) mus.stop(); mus = null; song = null; ring = next = note = 0; if (all) armed = false; label(false); setTimeout(function () { if (!mus && ac) ac.suspend(); }, 900); }
if (!AC) tone.style.display = 'none';
tone.addEventListener('click', press);
function away() { if (song || ring || armed) hush(true); }
document.addEventListener('visibilitychange', function () { if (document.hidden) away(); else if (ready) G.draw(); }); addEventListener('pagehide', away);

/* ---------------------------------------------------------------- start */
if (window.IntersectionObserver) new IntersectionObserver(function (e) { seenHero = e[0].isIntersecting; if (seenHero) kick(); }, { rootMargin: '-60px' }).observe(scene);
/* the poured layer gathers into the first figure, then a patch of light runs over the plate the way a finger would, and the figure follows it */
function first() {
  start(); if (calm || !ready) return; if (document.hidden) { touched = true; S.settle(hz); G.den(); G.draw(); return; }
  S.pace = .34; setTimeout(function () { moved = performance.now() + 900; S.hit(.16); kick(); }, 420); setTimeout(function () { S.pace = 1; }, 2300);
  setTimeout(function () { if (touched || hold || document.hidden || !seenHero) return; tour = { t: performance.now(), d: 1900, a: hz, b: 910 }; kick(); }, 2700);
}
if (document.readyState === 'complete') first(); else addEventListener('load', first);
var rs = 0; addEventListener('resize', function () { cancelAnimationFrame(rs); rs = requestAnimationFrame(function () { box = null; window.num(Math.round(hz)); size(); }); });
window.vi7 = { get hz() { return hz; }, get sand() { return S; }, go: go, get tour() { return tour; }, get run() { return run; }, get music() { return { ac: ac, on: !!(song || ring), armed: armed, song: song }; }, get level() { return level; }, get push() { return push; } };
})();
