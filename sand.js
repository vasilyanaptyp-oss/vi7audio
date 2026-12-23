/* Sand on a vibrating plate. The plate is real: aluminium, 40 cm across, 2 mm thick, free edge, driven in the centre and held at seven points.
   Its natural modes are J_n(kr) + C I_n(kr) times cos(n t); the table holds n, the root ka of the free-edge condition and C (Kirchhoff plate, nu = .33).
   Frequency of a mode = 12.391 Hz * (ka)^2. At any tone the plate answers with all of them at once, so every hertz has its own figure. */
(function (root) {
'use strict';
var M = [[0, 3.0115, -1.703], [0, 6.2054, 1.545], [7, 7.9208, 16.75], [0, 9.3708, -1.499], [7, 12.2678, -9.403], [0, 12.5252, 1.477], [14, 15.299, 368.4], [0, 15.6747, -1.464], [7, 15.8181, 6.472], [0, 18.8216, 1.456]], HZ = 12.3909;
var G = 160, GG = G * G, D = 200, DD = D * D, PI = Math.PI, RIM = .985, NUT = .047, A = 96;

function Sand(n, seed) {
  var s = this, i, m, x, y, r, t; s.n = n; s.seed = seed || 7;
  s.p = new Float32Array(n * 3); s.v = new Float32Array(n * 3); s.rnd = new Float32Array(n);
  s.u = new Float32Array(GG); s.gx = new Float32Array(GG); s.gy = new Float32Array(GG); s.cnt = new Float32Array(DD); s.tmp = new Float32Array(DD); s.den = new Uint8Array(DD); s.basis = []; s.on = new Uint8Array(n); s.o = [0, 0]; s.half = 0; s.drive = 0; s.awake = 0; s.f = 0;
  s.grain(.0024);
  var R = 128, T = 64, prof = new Float32Array(R + 2);
  for (m = 0; m < M.length; m++) {
    var N = M[m][0], l = M[m][1], C = M[m][2], q = 0, w = 0, b = new Float32Array(GG);
    for (i = 0; i <= R + 1; i++) { x = Math.min(i / R, 1.02) * l; var a = 0, c = 0; for (t = 0; t < T; t++) { var h = (t + .5) / T * PI; a += Math.cos(N * h - x * Math.sin(h)); c += Math.exp(x * Math.cos(h) - l) * Math.cos(N * h); } prof[i] = (a + C * c) / T; if (i <= R) { q += prof[i] * prof[i] * i; w += i; } }
    q = 1 / Math.sqrt(q / w);
    for (y = 0; y < G; y++) for (x = 0; x < G; x++) { var X = x / (G - 1) * 2 - 1, Y = y / (G - 1) * 2 - 1; r = Math.min(Math.sqrt(X * X + Y * Y), 1) * R; i = r | 0; b[y * G + x] = (prof[i] + (prof[i + 1] - prof[i]) * (r - i)) * q * Math.cos(N * Math.atan2(X, -Y)); }
    s.basis.push({ f: l * l * HZ, b: b, k: N ? .5 : 1 });
  }
  /* every grain keeps to its own patch of the plate: home x, home y and how far beside the line it comes to rest */
  s.home = new Float32Array(n * 3); s.tx = new Float32Array(A * A); s.ty = new Float32Array(A * A); s.nx = new Float32Array(A * A); s.ny = new Float32Array(A * A);
  for (i = 0; i < n; i++) { s.rnd[i] = s.rand(); r = Math.sqrt(s.rand()) * .992; t = s.rand() * 2 * PI; s.home[i * 3] = r * Math.cos(t); s.home[i * 3 + 1] = r * Math.sin(t); a = s.rand() + s.rand() + s.rand() - 1.5; c = s.rand(); s.home[i * 3 + 2] = a * (c < .95 ? .012 : c < .9945 ? .032 : .12); }
}
/* one grain covers this much of a cell: a layer = cell area / grain area */
Sand.prototype.grain = function (g) { this.g = g; this.one = (2 / D) * (2 / D) / (PI * g * g) * .62; };
Sand.prototype.rand = function () { var t = this.seed += 0x6D2B79F5; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* how the plate moves at this tone: every mode answers the more the nearer it is */
Sand.prototype.tune = function (f) {
  if (f === this.f) return; this.f = f; var B = this.basis, W = [], e = 0, i, m, u = this.u, gx = this.gx, gy = this.gy, x, y;
  for (m = 0; m < B.length; m++) { var d = B[m].f / f; W[m] = 1 / (d * d - 1 + .004); e += W[m] * W[m] * B[m].k; } e = 1 / Math.sqrt(e); u.fill(0);
  for (m = 0; m < B.length; m++) { var w = W[m] * e, b = B[m].b; if (w > .004 || w < -.004) for (i = 0; i < GG; i++) u[i] += w * b[i]; }
  var h = (G - 1) / 4; for (y = 1; y < G - 1; y++) for (x = 1; x < G - 1; x++) { i = y * G + x; gx[i] = (u[i + 1] - u[i - 1]) * h; gy[i] = (u[i + G] - u[i - G]) * h; }
};
Sand.prototype.at = function (a, x, y) { x = (x + 1) * .5 * (G - 1); y = (y + 1) * .5 * (G - 1); var i = x | 0, j = y | 0; x -= i; y -= j; i += j * G; return (a[i] * (1 - x) + a[i + 1] * x) * (1 - y) + (a[i + G] * (1 - x) + a[i + G + 1] * x) * y; };
/* where sand poured at a point ends up: it walks downhill of the movement to the nearest still line. Kept for a grid of points, with the direction across the line */
Sand.prototype.aim = function (part) {
  var tx = this.tx, ty = this.ty, nx = this.nx, ny = this.ny, u = this.u, i, j, k, x, y, q, a, b, g, w, h = G - 1, r, X, Y, m, d0 = part === undefined ? 0 : part, dj = part === undefined ? 1 : 2; this.on.fill(0);
  for (j = d0; j < A; j += dj) for (i = 0; i < A; i++) {
    x = (i + .5) / A * 2 - 1; y = (j + .5) / A * 2 - 1; r = x * x + y * y; if (r > 1.04) continue; if (r > RIM * RIM) { r = RIM / Math.sqrt(r); x *= r; y *= r; } a = 1; b = 0;
    for (k = 0; k < 13; k++) {
      q = this.at(u, x, y); a = this.at(this.gx, x, y); b = this.at(this.gy, x, y); g = Math.sqrt(a * a + b * b);
      if (g < .3) { g = Math.max(.02, Math.sqrt(x * x + y * y)); a = -x / g * (r < .25 ? -1 : 1); b = -y / g * (r < .25 ? -1 : 1); w = .05 * (q < 0 ? -1 : 1); if (q > -.02 && q < .02) break; w = w < 0 ? -w : w; } else { a /= g; b /= g; w = q / g; if (w > .05) w = .05; else if (w < -.05) w = -.05; }
      x -= w * a; y -= w * b; r = x * x + y * y; if (r > RIM * RIM) { r = RIM / Math.sqrt(r); x *= r; y *= r; }
      if (w < .0012 && w > -.0012) break;
    }
    k = j * A + i; tx[k] = x; ty[k] = y; nx[k] = a; ny[k] = b;
  }
};
/* the place of one grain on its line */
Sand.prototype.goal = function (i, o) {
  var hx = this.home[i * 3], hy = this.home[i * 3 + 1], j = this.home[i * 3 + 2], a = (hx + 1) * .5 * A | 0, b = (hy + 1) * .5 * A | 0, k = b * A + a, dx = hx - (a + .5) / A * 2 + 1, dy = hy - (b + .5) / A * 2 + 1, nx = this.nx[k], ny = this.ny[k], q = dx * nx + dy * ny - j, x = this.tx[k] + dx - q * nx, y = this.ty[k] + dy - q * ny, r = x * x + y * y;
  if (r > RIM * RIM) { r = RIM / Math.sqrt(r); x *= r; y *= r; } else if (r < NUT * NUT) { r = NUT / Math.sqrt(r + 1e-9); x *= r; y *= r; } o[0] = x; o[1] = y;
};
Sand.prototype.settle = function (f) { this.tune(f); this.aim(); var o = [0, 0], i; for (i = 0; i < this.n; i++) { this.goal(i, o); this.p[i * 3] = o[0]; this.p[i * 3 + 1] = o[1]; this.p[i * 3 + 2] = 0; } this.v.fill(0); this.pile(); };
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
  var p = this.p, v = this.v, n = this.n, on = this.on, dr = this.drive, O = this.o, half = this.half ^= 1, i, j, x, y, z, a, u, k, t, up = 0, dx, dy, d, air = 0;
  for (i = 0, j = 0; i < n; i++, j += 3) {
    z = p[j + 2]; t = 0;
    if (z > 0) {
      x = p[j]; y = p[j + 1]; v[j + 2] -= GR * dt; z += v[j + 2] * dt; x += v[j] * dt; y += v[j + 1] * dt; k = x * x + y * y; air++;
      if (k > RIM * RIM) { k = RIM / Math.sqrt(k); x *= k; y *= k; } else if (k < NUT * NUT) { k = NUT / Math.sqrt(k + 1e-9); x *= k; y *= k; }
      p[j] = x; p[j + 1] = y; if (z > 0) { p[j + 2] = z; continue; } p[j + 2] = 0; t = 1;
    } else if (on[i] || (i & 1) !== half) continue;                                                       /* a lying grain is looked at every second moment, one at its place not at all */
    if (dr < .02) continue;
    x = p[j]; y = p[j + 1]; this.goal(i, O); dx = O[0] - x; dy = O[1] - y; d = dx * dx + dy * dy; if (d < 9e-5) { p[j] = O[0]; p[j + 1] = O[1]; on[i] = 1; continue; }
    up++; if (!t && this.rand() > dt * 68) continue; u = this.at(this.u, x, y); a = u < 0 ? -u : u; if (a > 1.8) a = 1.8; a = (.16 + a) * dr; this.hop(j, dx, dy, Math.sqrt(d), a);
  }
  if (dr > .02) for (k = n * dr * dt * .5 * this.rand() * 2; k > 0; k--) { i = this.rand() * n | 0; if (on[i] && !(p[i * 3 + 2] > 0)) { on[i] = 0; this.hop(i * 3, 0, 0, 0, .02); } }   /* on the lines a grain trembles now and then */
  this.awake = up / n; this.air = air; return up + air;
};
Sand.prototype.hop = function (j, dx, dy, d, a) {
  var v = this.v, k = this.rand(), w = Math.sqrt(2 * GR * (.0012 + .040 * a * k * k)), t = w * 2 / GR, q = d ? Math.min(.055 + .13 * a * this.rand(), d) / d / t : 0, r = this.rand() * 6.2832, z = d ? (.03 + .30 * a) * this.rand() * Math.min(1, d * 9) : 0;
  v[j + 2] = w; v[j] = dx * q + Math.cos(r) * z; v[j + 1] = dy * q + Math.sin(r) * z; this.p[j + 2] = 1e-5;
};
root.Sand = Sand; root.Sand.G = G; root.Sand.D = D;
})(typeof window === 'undefined' ? module.exports : window);
