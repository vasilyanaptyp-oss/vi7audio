/* below the first screen: the table with the systems, the message. Each part moves only while it is seen */
(function () {
'use strict';
var $ = function (s, p) { return (p || document).querySelector(s); }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, tall = matchMedia('(max-aspect-ratio:1/1)'), T = {"hello": "Hello! I am writing from the Vi7 Audio page.", "und": " and ", "want": "I am looking for", "music": "I listen to"}, clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
/* seen(el, on, off): the only switch for all of them */
function seen(el, on, off, m) { if (!window.IntersectionObserver) { on(); return; } new IntersectionObserver(function (e) { e[e.length - 1].isIntersecting ? on() : off(); }, { rootMargin: m || '0px' }).observe(el); }

/* a finger that only passes over a ruler while the page scrolls leaves it as it was */
document.querySelectorAll('input[type=range]').forEach(function (i) { var v = null; i.addEventListener('pointerdown', function () { v = i.value; }, true); i.addEventListener('pointercancel', function () { if (v === null) return; var o = v; v = null; setTimeout(function () { i.value = o; i.dispatchEvent(new Event('input', { bubbles: true })); }, 0); }); });

/* ---------------------------------------------------------------- the table. A wide window shows the whole line at once. On an upright one the screen stays where it is while the pieces
   drive in from different sides: the finger moves the film, forwards it runs by itself at the speed of the hand, backwards it is stepped. The page goes on when the system is complete.
   No film (saving of power, less motion): the last picture and no stop */
(function () {
  var line = $('#line'), pin = line.firstElementChild, v = $('video', line), W = [].slice.call(line.querySelectorAll('.come li')), AT = [.62, 1.30, 2.30], on = false, got = false, off = false, busy = false, seek = 0;
  seen(line, function () { if (!tall.matches) line.querySelectorAll('.rail img').forEach(function (i) { i.loading = 'eager'; if (i.decode) i.decode().catch(function () {}); }); }, function () {}, '80% 0px');
  function still() { off = true; line.classList.add('is-still'); v.removeAttribute('src'); v.poster = v.dataset.still; v.load(); W.forEach(function (w) { w.classList.add('is-in'); }); }
  function fetchIt() { if (got || !tall.matches) return; got = true; if (calm) { still(); return; } v.src = v.canPlayType('video/mp4; codecs="av01.0.12M.08"') && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent) ? v.dataset.av1 : v.dataset.avc; v.preload = 'auto'; v.load(); }
  /* where the film has to be: it starts when the section is half up the screen and is complete a little before the screen lets go */
  function goal() { var b = line.getBoundingClientRect(), h = pin.offsetHeight, a = h * .55, z = (b.height - h) * .86; return clamp((a - b.top) / (a + z), 0, 1) * (v.duration || 0); }
  function run() { if (busy || off || !tall.matches) return; busy = true; var p = v.play(); if (p) p.catch(function (e) { busy = false; if (e.name === 'NotAllowedError') still(); }); }
  function rest() { if (busy) { busy = false; v.pause(); } }
  function tick(t) {
    if (!on) { rest(); return; } requestAnimationFrame(tick); if (off || !v.duration || v.readyState < 2) return;
    var d = goal() - v.currentTime; if (d > .035) { v.playbackRate = clamp(d * 3, .3, 4); run(); } else { rest(); if (d < -.05 && !v.seeking && t - seek > 40) { seek = t; v.currentTime = Math.max(0, v.currentTime + d * .5); } }
    W.forEach(function (w, i) { w.classList.toggle('is-in', v.currentTime >= AT[i]); });
  }
  v.addEventListener('error', function () { if (!v.getAttribute('src')) return; busy = false; if (v.src.indexOf('av1') > 0) { v.src = v.dataset.avc; v.load(); } else still(); });
  if (calm) line.classList.add('is-still'); seen(line, fetchIt, function () {}, '150% 0px');
  /* it is on its way before the visitor is: right after the first screen, unless the phone saves its data */
  if (!(navigator.connection && navigator.connection.saveData)) { var ahead = function () { setTimeout(fetchIt, 1200); }; document.readyState === 'complete' ? ahead() : addEventListener('load', ahead); } seen(line, function () { if (!on) { on = true; requestAnimationFrame(tick); } }, function () { on = false; });
  window.vi7line = { get goal() { return goal(); }, get t() { return v.currentTime; }, get off() { return off; } };
})();

/* ---------------------------------------------------------------- the message. The page has no server: it writes the text, the visitor sends it.
   MAIL: put the address of the company here and a second button, "by e-mail", appears by itself */
var MAIL = '', form = $('#kiri form'), sets = [].slice.call(form.querySelectorAll('fieldset'));
/* a tap adds what is looked for and what is listened to, the message is written in front of the visitor */
function words(f) { var l = [].slice.call(f.querySelectorAll('input:checked')).map(function (i) { return i.value; }); return l.length ? T[f.dataset.to] + ' ' + (l.length > 1 ? l.slice(0, -1).join(', ') + T.und : '') + l[l.length - 1] + '.' : ''; }
form.addEventListener('change', function (e) { var f = e.target.closest('fieldset'), all = f.querySelector('[data-all]'); if (all && e.target.checked) f.querySelectorAll('input').forEach(function (i) { if ((e.target === all) !== (i === all)) i.checked = false; }); var p = $('#my-' + f.dataset.to); p.textContent = words(f); p.hidden = !p.textContent; });
function text() { return [T.hello].concat(sets.map(words)).filter(Boolean).join('\n'); }
form.addEventListener('submit', function (e) { e.preventDefault(); var a = e.submitter && e.submitter.value === 'mail'; if (a) location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Vi7 Audio') + '&body=' + encodeURIComponent(text()); else window.open('https://wa.me/37129454104?text=' + encodeURIComponent(text()), '_blank', 'noopener'); });
if (MAIL) $('#bymail').hidden = false;
window.vi7text = text;
})();
