/* Sand on a vibrating plate. The plate is real: aluminium, 50 cm across, 1 mm thick, free edge, driven in the centre and held at seven points.
   Its natural modes are J_n(kr) + C I_n(kr) times cos(n t); the table holds n, the root ka of the free-edge condition and C (Kirchhoff plate, nu = .33).
   Frequency of a mode = 3.965 Hz * (ka)^2. At any tone the plate answers with all of them at once, so every hertz has its own figure. */
(function (root) {
'use strict';
var M = [[0, 3.0115, -1.703], [0, 6.2054, 1.545], [7, 7.9208, 16.75], [0, 9.3708, -1.499], [7, 12.2678, -9.403], [0, 12.5252, 1.477], [14, 15.299, 368.4], [0, 15.6747, -1.464], [7, 15.8181, 6.472], [0, 18.8216, 1.456]], HZ = 3.9651;
var G = 160, GG = G * G, D = 200, DD = D * D, PI = Math.PI, RIM = .985, NUT = .047, A = 96;

function Sand(n, seed, room) {
  var s = this, i, m, x, y, r, t, a, c; s.n = n; s.box = !!room; s.hx = s.hy = 1; s.seed = seed || 7;
  s.p = new Float32Array(n * 3); s.v = new Float32Array(n * 3); s.rnd = new Float32Array(n);
  s.u = new Float32Array(GG); s.gx = new Float32Array(GG); s.gy = new Float32Array(GG); s.cnt = new Float32Array(DD); s.tmp = new Float32Array(DD); s.den = new Uint8Array(DD); s.basis = []; s.on = new Uint8Array(n); s.o = [0, 0]; s.half = 0; s.boost = 0; s.wide = 1; s.pace = 1; s.drive = 0; s.awake = 0; s.f = 0;
  s.grain(.0024);
  var R = 128, T = 64, prof = new Float32Array(R + 2);
  if (!room) for (m = 0; m < M.length; m++) {
    var N = M[m][0], l = M[m][1], C = M[m][2], q = 0, w = 0, b = new Float32Array(GG);
    for (i = 0; i <= R + 1; i++) { x = Math.min(i / R, 1.02) * l; var a = 0, c = 0; for (t = 0; t < T; t++) { var h = (t + .5) / T * PI; a += Math.cos(N * h - x * Math.sin(h)); c += Math.exp(x * Math.cos(h) - l) * Math.cos(N * h); } prof[i] = (a + C * c) / T; if (i <= R) { q += prof[i] * prof[i] * i; w += i; } }
    q = 1 / Math.sqrt(q / w);
    for (y = 0; y < G; y++) for (x = 0; x < G; x++) { var X = x / (G - 1) * 2 - 1, Y = y / (G - 1) * 2 - 1; r = Math.min(Math.sqrt(X * X + Y * Y), 1) * R; i = r | 0; b[y * G + x] = (prof[i] + (prof[i + 1] - prof[i]) * (r - i)) * q * Math.cos(N * Math.atan2(X, -Y)); }
    s.basis.push({ f: l * l * HZ, b: b, k: N ? .5 : 1 });
  }
  /* every grain keeps to its own patch of the plate: home x, home y and how far beside the line it comes to rest */
  s.home = new Float32Array(n * 3); s.tx = new Float32Array(A * A); s.ty = new Float32Array(A * A); s.nx = new Float32Array(A * A); s.ny = new Float32Array(A * A);
  for (i = 0; i < n; i++) { s.rnd[i] = s.rand(); r = Math.sqrt(s.rand()) * .992; t = s.rand() * 2 * PI; s.home[i * 3] = room ? s.rand() * 2 - 1 : r * Math.cos(t); s.home[i * 3 + 1] = room ? s.rand() * 2 - 1 : r * Math.sin(t); a = s.rand() + s.rand() + s.rand() - 1.5; c = s.rand(); s.home[i * 3 + 2] = a * (c < .95 ? .012 : c < .9945 ? .032 : .12); }
}
/* one grain covers this much of a cell: a layer = cell area / grain area */
Sand.prototype.grain = function (g) { this.g = g; this.one = (2 / D) * (2 / D) / (PI * g * g) * .62; };
Sand.prototype.rand = function () { var t = this.seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* a grain stays on the plate and off the nut, or between the walls */
Sand.prototype.keep = function (o, x, y) {
  if (this.box) { var a = this.hx * .988, b = this.hy * .988; x = x > a ? 2 * a - x : x < -a ? -2 * a - x : x; y = y > b ? 2 * b - y : y < -b ? -2 * b - y : y; o[0] = x > a ? a : x < -a ? -a : x; o[1] = y > b ? b : y < -b ? -b : y; return; }
  var r = x * x + y * y; if (r > RIM * RIM) { r = RIM / Math.sqrt(r); x *= r; y *= r; } else if (r < NUT * NUT) { r = NUT / Math.sqrt(r + 1e-9); x *= r; y *= r; } o[0] = x; o[1] = y;
};
/* A room with bare walls, long l and wide w (m), the loudspeaker at sx, sy (0..1 along each side). Standing waves of a rectangle:
   f = c/2 * sqrt((n/l)^2 + (m/w)^2), pressure cos(n pi x/l) cos(m pi y/w). A wave is driven as strongly as its own pressure at the loudspeaker. */
Sand.prototype.room = function (l, w, sx, sy) {
  var c = 343, L = [], n, m, f, k = Math.max(l, w); this.hx = w / k; this.hy = l / k; this.f = 0;
  for (n = 0; n < 9; n++) for (m = 0; m < 9; m++) { f = c / 2 * Math.sqrt(n * n / l / l + m * m / w / w); if (f < 210) L.push({ n: n, m: m, f: f, s: Math.cos(n * PI * sy) * Math.cos(m * PI * sx), e: n && m ? 4 : n || m ? 2 : 1 }); }
  L.sort(function (a, b) { return a.f - b.f; }); this.modes = L; return L;
};
/* the waves a visitor hears first: between two facing walls (they live longest), low (but not below hearing, 20 Hz) and strongly driven from where the loudspeaker stands */
Sand.prototype.loud = function (k) { var o = []; this.modes.filter(function (q) { return !q.n !== !q.m && q.f >= 20; }).map(function (q) { return { f: q.f, n: q.n, m: q.m, a: Math.abs(q.s) / q.f }; }).sort(function (a, b) { return b.a - a.a; }).some(function (q) { if (o.every(function (z) { return Math.abs(z.f - q.f) > 1.5; })) o.push(q); return o.length >= k; }); return o; };
Sand.prototype.waves = function (f) {
  var u = this.u, e = 0, i, x, y, hx = this.hx, hy = this.hy, cx = {}, rows = {}, k; u.fill(0);
  this.modes.forEach(function (q) { var d = q.f / f, w = q.e * q.s / (d * d - 1 + .035), a = cx[q.m], r = rows[q.n]; if (!a) { a = cx[q.m] = new Float32Array(G); for (x = 0; x < G; x++) a[x] = Math.cos(q.m * PI * ((x / (G - 1) * 2 - 1) / hx + 1) / 2); } if (!r) r = rows[q.n] = new Float32Array(G); for (x = 0; x < G; x++) r[x] += w * a[x]; e += w * w / q.e; });
  e = 1 / Math.sqrt(e); for (k in rows) for (y = 0; y < G; y++) { var c = Math.cos(k * PI * ((y / (G - 1) * 2 - 1) / hy + 1) / 2) * e, r = rows[k]; for (x = 0, i = y * G; x < G; x++, i++) u[i] += c * r[x]; }
};
/* how the plate moves at this tone: every mode answers the more the nearer it is */
Sand.prototype.tune = function (f) {
  if (f === this.f) return; this.f = f; var B = this.basis, W = [], e = 0, i, m, u = this.u, gx = this.gx, gy = this.gy, x, y; if (this.box) this.waves(f); else {
  for (m = 0; m < B.length; m++) { var d = B[m].f / f; W[m] = 1 / (d * d - 1 + .004); e += W[m] * W[m] * B[m].k; } e = 1 / Math.sqrt(e); u.fill(0);
  for (m = 0; m < B.length; m++) { var w = W[m] * e, b = B[m].b; if (w > .004 || w < -.004) for (i = 0; i < GG; i++) u[i] += w * b[i]; }
  }
  var h = (G - 1) / 4; for (y = 1; y < G - 1; y++) for (x = 1; x < G - 1; x++) { i = y * G + x; gx[i] = (u[i + 1] - u[i - 1]) * h; gy[i] = (u[i + G] - u[i - G]) * h; }
};
Sand.prototype.at = function (a, x, y) { x = (x + 1) * .5 * (G - 1); y = (y + 1) * .5 * (G - 1); var i = x | 0, j = y | 0; x -= i; y -= j; i += j * G; return (a[i] * (1 - x) + a[i + 1] * x) * (1 - y) + (a[i + G] * (1 - x) + a[i + G + 1] * x) * y; };
/* where sand poured at a point ends up: it walks downhill of the movement to the nearest still line. Kept for a grid of points, with the direction across the line */
Sand.prototype.aim = function (part) {
  var tx = this.tx, ty = this.ty, nx = this.nx, ny = this.ny, u = this.u, i, j, k, x, y, q, a, b, g, w, r, O = this.o, d0 = part === undefined ? 0 : part, dj = part === undefined ? 1 : 2; this.on.fill(0);
  for (j = d0; j < A; j += dj) for (i = 0; i < A; i++) {
    x = (i + .5) / A * 2 - 1; y = (j + .5) / A * 2 - 1; r = x * x + y * y; if (this.box ? x > this.hx + .03 || -x > this.hx + .03 || y > this.hy + .03 || -y > this.hy + .03 : r > 1.04) continue; this.keep(O, x, y); x = O[0]; y = O[1]; a = 1; b = 0;
    for (k = 0; k < 13; k++) {
      q = this.at(u, x, y); a = this.at(this.gx, x, y); b = this.at(this.gy, x, y); g = Math.sqrt(a * a + b * b);
      if (g < .3) { g = Math.max(.02, Math.sqrt(x * x + y * y)); a = -x / g * (r < .25 ? -1 : 1); b = -y / g * (r < .25 ? -1 : 1); w = .05 * (q < 0 ? -1 : 1); if (q > -.02 && q < .02) break; w = w < 0 ? -w : w; } else { a /= g; b /= g; w = q / g; if (w > .05) w = .05; else if (w < -.05) w = -.05; }
      this.keep(O, x - w * a, y - w * b); x = O[0]; y = O[1]; r = x * x + y * y;
      if (w < .0012 && w > -.0012) break;
    }
    k = j * A + i; tx[k] = x; ty[k] = y; nx[k] = a; ny[k] = b;
  }
};
/* in a room the quiet lines run from wall to wall: from every spot the nearest one is looked for straight along the wave */
Sand.prototype.across = function (q) {
  var u = this.u, back = q.n > 0, g = back ? G : 1, i, j, k, a, s, m, e, p, r, z, h = (G - 1) / 2, L = [], side = (back ? this.hy : this.hx) * .985, lo = Math.ceil((1 - side) * h), hi = Math.floor((1 + side) * h), t = [0, 0]; this.on.fill(0);
  for (i = 0; i < A; i++) {                                       /* the quiet spots of every row */
    t[0] = back ? (i + .5) / A * 2 - 1 : 0; t[1] = back ? 0 : (i + .5) / A * 2 - 1; this.keep(t, t[0], t[1]); a = Math.round(((back ? t[0] : t[1]) + 1) * h) * (back ? 1 : G); z = []; m = 1e9; s = lo;
    for (e = lo; e < hi; e++) { p = u[a + e * g]; r = u[a + (e + 1) * g]; if (p * r <= 0) z.push((e + p / (p - r + 1e-9)) / h - 1); if (Math.abs(p) < m) { m = Math.abs(p); s = e; } } L.push(z.length ? z : [s / h - 1]);
  }
  for (j = 0; j < A; j++) for (i = 0; i < A; i++) { z = L[back ? i : j]; s = ((back ? j : i) + .5) / A * 2 - 1; e = z[0]; for (a = 1; a < z.length; a++) if (Math.abs(z[a] - s) < Math.abs(e - s)) e = z[a]; k = j * A + i; this.tx[k] = back ? (i + .5) / A * 2 - 1 : e; this.ty[k] = back ? e : (j + .5) / A * 2 - 1; this.nx[k] = back ? 0 : 1; this.ny[k] = back ? 1 : 0; }
  this.wide = 25 * (back ? this.hy : this.hx) / (q.n + q.m);
};
/* the place of one grain on its line */
Sand.prototype.goal = function (i, o) {
  var hx = this.home[i * 3] * this.hx, hy = this.home[i * 3 + 1] * this.hy, j = this.home[i * 3 + 2] * this.wide, a = (hx + 1) * .5 * A | 0, b = (hy + 1) * .5 * A | 0, k = b * A + a, dx = hx - (a + .5) / A * 2 + 1, dy = hy - (b + .5) / A * 2 + 1, nx = this.nx[k], ny = this.ny[k], q = dx * nx + dy * ny - j;
  this.keep(o, this.tx[k] + dx - q * nx, this.ty[k] + dy - q * ny);
};
/* an even layer, as it was poured */
Sand.prototype.spread = function () { for (var i = 0, h = this.home, p = this.p, o = this.o; i < this.n * 3; i += 3) { this.keep(o, h[i] * this.hx, h[i + 1] * this.hy); p[i] = o[0]; p[i + 1] = o[1]; p[i + 2] = 0; } this.v.fill(0); this.on.fill(0); this.pile(); };
/* a note strikes the plate: the sand is thrown up a little everywhere and then runs to its new lines */
Sand.prototype.hit = function (v) { this.drive = 1; this.boost = Math.max(this.boost, v); for (var i = 0; i < this.n; i++) if (!(this.p[i * 3 + 2] > 0) && this.rand() < v * .34) { this.on[i] = 0; this.hop(i * 3, 0, 0, 0, .10 + .55 * v * this.rand()); } };
Sand.prototype.settle = function (f, q) { this.tune(f); if (q) this.across(q); else this.aim(); var o = [0, 0], i; for (i = 0; i < this.n; i++) { this.goal(i, o); this.p[i * 3] = o[0]; this.p[i * 3 + 1] = o[1]; this.p[i * 3 + 2] = 0; } this.v.fill(0); this.pile(); };
/* how many layers lie in every cell, softened: from this the pile height and its light are made */
Sand.prototype.pile = function () {
  var c = this.cnt, t = this.tmp, p = this.p, n = this.n * 3, i, k, x, y, h = D / 2, o = 1 / this.one, den = this.den; c.fill(0);
  for (i = 0; i < n; i += 3) if (p[i + 2] < .004) c[((p[i + 1] + 1) * h | 0) * D + ((p[i] + 1) * h | 0)] += o;
  for (k = 0; k < 2; k++) { for (i = 1; i < DD - 1; i++) t[i] = (c[i - 1] + 2 * c[i] + c[i + 1]) * .25; for (i = D; i < DD - D; i++) c[i] = (t[i - D] + 2 * t[i] + t[i + D]) * .25; }
  for (i = 0; i < DD; i++) { x = c[i] * 28; den[i] = x > 255 ? 255 : x; }
};
/* one moment: a grain the plate throws up flies, lands and is thrown again until it comes to its still line. dt in seconds */
var GR = 16;
Sand.prototype.step = function (dt) {
  var p = this.p, v = this.v, n = this.n, on = this.on, dr = this.drive, O = this.o, half = this.half ^= 1, bo = this.boost = this.boost * Math.exp(-dt * 4.5), fast = (1 + 1.3 * bo) * this.pace, i, j, x, y, z, a, u, k, t, up = 0, dx, dy, d, air = 0;
  for (i = 0, j = 0; i < n; i++, j += 3) {
    z = p[j + 2]; t = 0;
    if (z > 0) {
      x = p[j]; y = p[j + 1]; v[j + 2] -= GR * dt; z += v[j + 2] * dt; x += v[j] * dt; y += v[j + 1] * dt; air++; this.keep(O, x, y); p[j] = O[0]; p[j + 1] = O[1]; if (z > 0) { p[j + 2] = z; continue; } p[j + 2] = 0; t = 1;
    } else if (on[i] || (i & 1) !== half) continue;                                                       /* a lying grain is looked at every second moment, one at its place not at all */
    if (dr < .02) continue;
    x = p[j]; y = p[j + 1]; this.goal(i, O); dx = O[0] - x; dy = O[1] - y; d = dx * dx + dy * dy; if (d < 9e-5) { p[j] = O[0]; p[j + 1] = O[1]; on[i] = 1; continue; }
    up++; if (!t && this.rand() > dt * (68 + 120 * bo) * this.pace) continue; u = this.at(this.u, x, y); a = u < 0 ? -u : u; if (a > 1.8) a = 1.8; a = (.16 + a) * dr; this.hop(j, dx, dy, Math.sqrt(d), a, fast);
  }
  if (dr > .02) for (k = n * dr * dt * (.5 + 5 * bo) * this.rand() * 2; k > 0; k--) { i = this.rand() * n | 0; if (on[i] && !(p[i * 3 + 2] > 0)) { on[i] = 0; this.hop(i * 3, 0, 0, 0, .02); } }   /* on the lines a grain trembles now and then */
  this.awake = up / n; this.air = air; return up + air;
};
Sand.prototype.hop = function (j, dx, dy, d, a, fast) {
  var v = this.v, k = this.rand(), w = Math.sqrt(2 * GR * (.0012 + .040 * a * k * k)), t = w * 2 / GR, q = d ? Math.min((.055 + .13 * a * this.rand()) * (fast || 1), d) / d / t : 0, r = this.rand() * 6.2832, z = d ? (.03 + .30 * a) * this.rand() * Math.min(1, d * 9) : 0;
  v[j + 2] = w; v[j] = dx * q + Math.cos(r) * z; v[j + 1] = dy * q + Math.sin(r) * z; this.p[j + 2] = 1e-5;
};
root.Sand = Sand; root.Sand.G = G; root.Sand.D = D;
})(typeof window === 'undefined' ? module.exports : window);
