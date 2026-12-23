/* A short phrase of our own for the plate, made of plain oscillators: a soft struck tone, three overtones that fade sooner, a slow breath under it
   and a room of our own noise. Works in any audio context, so the same code is also rendered to a file for checking. */
(function (root) {
'use strict';
var B = .66, N = { D3: 146.83, F3: 174.61, A3: 220, C4: 261.63, E4: 329.63, G4: 392, A4: 440, B4: 493.88, C5: 523.25, E5: 659.26, G5: 783.99, A5: 880 };
/* beat, note, strength */
var SONG = [[0, 'F3', .92], [1, 'C4', .74], [2, 'G4', .70], [3, 'B4', .80], [5, 'A4', .58], [6, 'D3', .92], [7, 'A3', .72], [8, 'E4', .66], [9, 'C5', .70], [10, 'G5', .74], [12.5, 'E5', .56], [13.5, 'C5', .50], [14.5, 'F3', .74], [15.6, 'A5', .60]].map(function (e) { return { t: e[0] * B, f: N[e[1]], v: e[2] }; });
var LAST = SONG[SONG.length - 1].t + 3.4;
/* what a finger can play: five notes of the same key, C3 to C6 */
var SCALE = [130.81, 146.83, 174.61, 196, 220, 261.63, 293.66, 349.23, 392, 440, 523.25, 587.33, 698.46, 783.99, 880, 1046.5];
function room(c) {                                                /* the room: 2.6 s of noise that dies away and grows darker */
  var r = c.sampleRate, n = Math.round(r * 2.6), b = c.createBuffer(2, n, r), s = 9; for (var k = 0; k < 2; k++) { var d = b.getChannelData(k), y = 0, z = 0; for (var i = 0; i < n; i++) { s = s * 1664525 + 1013904223 >>> 0; var t = i / r, q = .46 * Math.exp(-t * 1.7) + .035; y += q * ((s / 2147483648 - 1) - y); z += .6 * (y - z); d[i] = z * Math.exp(-t * 2.55) * Math.min(1, t / .018) * Math.min(1, (2.6 - t) / .3); } } return b;
}
function Music(c) {
  var m = this.m = c.createGain(), d = this.d = c.createGain(), w = c.createGain(), v = c.createConvolver(), h = c.createBiquadFilter(), l = c.createBiquadFilter(); this.c = c; this.live = [];
  h.type = 'highpass'; h.frequency.value = 170; l.type = 'lowpass'; l.frequency.value = 4200; v.buffer = c.room = c.room || room(c); d.gain.value = .60; w.gain.value = .50; m.gain.value = 1; d.connect(m); d.connect(h); h.connect(v); v.connect(w); w.connect(m); if (c.createDynamicsCompressor) { var q = c.createDynamicsCompressor(); q.threshold.value = -13; q.knee.value = 8; q.ratio.value = 9; q.attack.value = .004; q.release.value = .22; var u = c.createGain(); u.gain.value = .66; m.connect(q); q.connect(u); u.connect(c.destination); } else m.connect(c.destination);
}
Music.prototype.note = function (f, t, v) {
  var c = this.c, me = this, soft = Math.min(1, Math.pow(420 / f, .42)), T = 1.25 * Math.pow(220 / f, .36), a = f < 200 ? .034 : .022, g = c.createGain(), out = g, L = this.live, one = { g: g, t: t }, left = 0; g.gain.value = v * soft * .40;
  if (c.createStereoPanner) { out = c.createStereoPanner(); out.pan.value = Math.max(-.32, Math.min(.32, Math.log(f / 360) * .28)); g.connect(out); } out.connect(this.d);
  [[1, 1, 1, a], [2, .30, .55, a], [3.003, .115, .34, a * .8], [4.01, .045, .20, a * .7], [1.0016, .26, 1.5, .30]].forEach(function (p) {
    var o = c.createOscillator(), e = c.createGain(), k = T * p[2]; o.frequency.value = f * p[0]; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(p[1] * .55, t + p[3] * .55); e.gain.linearRampToValueAtTime(p[1], t + p[3]); e.gain.setTargetAtTime(0, t + p[3], k); o.connect(e); e.connect(g); o.start(t); o.stop(t + p[3] + k * 8); left++; o.onended = function () { if (!--left) { out.disconnect(); var i = L.indexOf(one); if (i > -1) L.splice(i, 1); } };
  });
  L.push(one); if (L.length > SONG.length) { var x = L.shift(); x.g.gain.setTargetAtTime(0, Math.max(t, c.currentTime), .05); }            /* a finger that runs over the plate does not pile the notes up */
  return this;
};
Music.prototype.song = function (t) { SONG.forEach(function (e) { this.note(e.f, t + e.t, e.v); }, this); this.m.gain.setTargetAtTime(0, t + LAST, .9); };
Music.prototype.stop = function () { var m = this.m, t = this.c.currentTime; m.gain.cancelScheduledValues(t); m.gain.setValueAtTime(m.gain.value, t); m.gain.setTargetAtTime(0, t, .07); setTimeout(function () { m.disconnect(); }, 700); };
Music.SONG = SONG; Music.LAST = LAST; Music.SCALE = SCALE; root.Music = Music;
})(typeof window === 'undefined' ? module.exports : window);
