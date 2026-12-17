/* The cloth: one lit fabric from the Earth to the Carina Nebula, bounded by the Milky Way.
   The site's copy of the Cloth Lab engine. Any screen: the film keeps the phone's composition inside a 9:16 frame and
   shows more at the sides. The film dives into Carina; a hop flies from one nebula's picture up to the Milky Way and
   down into the other's. Each picture is a plate: the screen's own first view of it, cut from the site's tiles.
   const c = await Cloth(canvas, names, { orion }); c.draw(seconds); c.plate(name, pixels, canvas); c.hop(a, b) */
window.Cloth = async (cv, ov, opt = {}) => {

const TAU = Math.PI * 2, rad = (d) => d * Math.PI / 180, cl = (x) => x < 0 ? 0 : x > 1 ? 1 : x, mix = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, s5 = (x) => { x = cl(x); return x * x * x * (x * (x * 6 - 15) + 10); }, eo = (x) => 1 - Math.pow(1 - cl(x), 4);
const SLOW = 8 / 7, END = 12.3, GO = 4.2, TO = 6.3, TC = 9, DO = 40, DC = 200, F0 = 1900, YF = rad(-74);
/* the screen's scale: the phone's 1080 x 1920 frame fits the width of a tall screen, and the height of a wide one (a little cropped) */
const FS = (W, H) => Math.min(W / 1080, H / 1920 * 1.15);
/* what the editor can turn: part, key, name, from, to, step, start */
const SET = [
 ["Earth", [["eSize", "Earth", .4, 1.6, .05, 1], ["sunFar", "Sun", .3, 2.5, .1, 2.4], ["moon", "Moon", 0, 2, .1, 1], ["eLow", "Height", 14, 50, 1, 14], ["eNear", "Distance", .7, 2.5, .05, 0.7]]],
 ["System", [["sunWide", "Sun", .4, 1.8, .05, 1], ["pl", "Planets", .4, 2.5, .05, 1.65], ["trail", "Trails", 0, 2, .1, 0.9], ["belt", "Belts", 0, 2, .1, 1.2], ["speed", "Speed", 0, 2, .05, 1]]],
 ["Wave", [["wH", "Height", 0, 2.5, .1, 1], ["wL", "Length", .5, 2, .05, 1], ["wG", "Glow", 0, 3, .1, 1], ["beam", "Beam", 0, 2, .1, 1]]],
 ["Milky Way", [["gal", "Light", 0, 3, .1, 0.7], ["stars", "Stars", 0, 3, .1, 1.5], ["arms", "Arms", 0, 2, .1, 0.7], ["core", "Core", 0, 3, .1, 0.9], ["edge", "Edge", .6, 1.4, .02, 1], ["dust", "Dust", 0, 2, .1, 1.6], ["tint", "Colour", 0, 2, .1, 1], ["space", "Space", 0, 2, .1, 1]]],
 ["Nebulae", [["nb", "Light", .2, 2.5, .1, 0.7], ["nS", "Size", .6, 1.6, .05, 1.45], ["nW", "Swirl", 0, 2, .1, 0.5]]],
 ["Cloth", [["grid", "Grid", 0, 2.5, .1, 0.6], ["light", "Light", .2, 2, .05, 0.8], ["fold", "Folds", 0, 2, .1, 2], ["gloss", "Gloss", 0, 2, .1, 1], ["hue", "Hue", -.5, .5, .02, 0], ["dent", "Dents", 0, 1.6, .1, 1]]],
 ["Camera", [["cD", "Distance", .7, 1.6, .02, 1], ["cE", "Height", 20, 60, 1, 31], ["cY", "Turn", -30, 30, 1, 0], ["cX", "Shift", -.5, .5, .02, 0], ["dof", "Blur", 0, 2, .1, 1], ["names", "Names", 0, 1, 1, 1], ["mw", "Milky Way", 0, 1, 1, 1]]],
];
const DEF = {}; SET.forEach(([, l]) => l.forEach(([k, , , , , d]) => DEF[k] = d));
const me = { P: { ...DEF }, SET, DEF, END: END * SLOW, SLOW, W: 0, H: 0, dens: opt.dens || 1, ow: 0, oh: 0 };

/* ---------- places: the Sun at the origin, one unit = 37.5 light-years; the galaxy seen from its north ---------- */
const aO = rad(29.3), aC = rad(108), pO = [DO * Math.cos(aO), DO * Math.sin(aO)], pC = [DC * Math.cos(aC), DC * Math.sin(aC)], KPC = 87, GC = [-8.15 * KPC, -4], RG = 1333;
const U_ = [Math.cos(YF), -Math.sin(YF)], V_ = [Math.sin(YF), Math.cos(YF)];
/* orbit, size, phase, pace, colour, trail. Sizes keep the order of the real ones, not the scale */
const PL = [[.118, .0034, 2.2, 2.6, [.55, .5, .46], 1.6], [.160, .0058, 4.4, 1.55, [.95, .78, .5], 1.5], [.222, .0062, -1.12, 1, [.2, .4, .8], 6], [.300, .0044, 1.1, .74, [.85, .36, .18], 1.3], [.47, .0185, 2.2, .5, [.85, .7, .54], 1.2], [.64, .0155, .25, .4, [.88, .77, .56], 1], [.83, .0105, 3.9, .32, [.55, .82, .88], .9], [1.02, .0100, 5.35, .27, [.27, .42, .95], .9]];
const clk = (t) => .05 * t + .85 * me.P.speed * .8 * Math.log(1 + Math.exp((t - 1.7) / .8)), pAng = (i, t) => PL[i][2] + PL[i][3] * clk(t), ppos = (i, t) => { const a = pAng(i, t); return [PL[i][0] * Math.cos(a), PL[i][0] * Math.sin(a)]; };
const lnR = (t) => { const T = [GO, 5.2, TO, 7.6, TC], L = [-2.3, 1.35, Math.log(DO), 4.62, Math.log(DC)], M = [4.6, 3.05, 1.15, .58, .42]; if (t <= T[0]) return L[0]; if (t >= T[4]) return L[4] + M[4] * (t - T[4]); let i = 0; while (t > T[i + 1]) i++; const h = T[i + 1] - T[i], s = (t - T[i]) / h, q = s * s, c = q * s; return (2 * c - 3 * q + 1) * L[i] + (c - 2 * q + s) * h * M[i] + (-2 * c + 3 * q) * L[i + 1] + (c - q) * h * M[i + 1]; };
const irisR = (t) => { const q = t - 9.5; return q <= 0 ? 0 : 92 * Math.pow(q / 2.2, 1.6); };
const eR = () => PL[2][1] * me.P.eSize;
/* the two pictures: where each lies, how big it is across its diagonal (Carina as in the lab: 70 x 124.4 on a phone) */
const SL = { carina: { p: pC, diag: 142.84, u: 7 }, orion: { p: pO, diag: 70, u: 8 } };
const rectOf = (s, W, H) => { const a = H / W, w = s.diag / Math.sqrt(1 + a * a); return [w, w * a]; };
const dEnd = (s, W, H) => F0 * FS(W, H) * rectOf(s, W, H)[0] / W;

/* ---------- waves and dents, the same here and in the shaders ---------- */
function fold(t, d, tu = t, hop = 0) { const P = me.P, w = [], A = P.wH, K = P.wL, flat = 1 - ss(10.2, 11.1, tu), put = (x, z, R, a, l, b) => { if (Math.abs(a) > 1e-8 && w.length < 12) w.push([x, z, R, a * A, TAU / (l * K), 1 / (b * K)]); };
  const e = ppos(2, t), r = eR();
  for (let i = 0; i < 2; i++) { const q = t - (.1 + 1.2 * i); if (q > 0 && q < 3 && d < .9) put(e[0], e[1], r * (1 + 3.4 * q), r * .085 * Math.exp(-q * 1.0) * ss(0, .9, q), r * 2.1, r * 1.1); }
  for (let i = 0; i < 2; i++) { const q = t - (2.2 + 1.0 * i); if (q > 0 && q < 3 && d < 30) put(0, 0, .08 + .50 * q, .0085 * Math.exp(-q * 1.2) * ss(0, .25, q), .24, .12); }
  if (t > GO) { const R = Math.exp(lnR(t)), a = .0125 * R * (1 - ss(TC, TC + 1.5, t)) * flat * ss(GO, GO + .25, t); put(0, 0, R, a, .34 * R, .165 * R); }
  { const q = t - TO; if (q > 0 && q < 4) put(pO[0], pO[1], 3 + 19 * Math.pow(q, .85), .62 * Math.exp(-q * 1.0) * ss(0, .25, q), 9, 5); }
  { const q = t - TC; if (q > 0 && q < 4) put(pC[0], pC[1], 10 + 88 * Math.pow(q, .85), 3.1 * Math.exp(-q * .95) * ss(0, .25, q) * flat, 42, 24); }
  return { w, d, pp: PL.map((_, i) => ppos(i, t)), sys: ss(6, 45, d), gO: eo((t - TO + .15) / 1.1) * (hop ? flat : 1), gC: eo((t - TC + .15) / 1.2) * flat, gG: ss(110, 420, d) * flat }; }
const sz = (i) => i === 2 ? eR() : PL[i][1] * me.P.pl * (i < 4 ? mix(1, me.P.eSize, 0) : 1);
function hgt(f, x, z, still) { const D = me.P.dent; let h = 0; const r2 = x * x + z * z; if (f.d < 60) { h -= .105 * D * Math.pow(1 + r2 * 130, -.36); if (r2 < 2.2) for (let i = 0; i < 8; i++) { const dx = x - f.pp[i][0], dz = z - f.pp[i][1], s = sz(i), q = (dx * dx + dz * dz) / (s * s * 2.4); if (q < 400) h -= D * s * 1.15 * (1 / Math.sqrt(1 + q) - .05); } }
  if (f.sys > 0) { const a = .03 * f.d; h -= D * f.sys * .026 * f.d / Math.sqrt(1 + r2 / (a * a)); } if (f.gO > 0) { const dx = x - pO[0], dz = z - pO[1]; h -= D * f.gO * 2.6 / Math.sqrt(1 + (dx * dx + dz * dz) / 60); } if (f.gC > 0) { const dx = x - pC[0], dz = z - pC[1]; h -= D * f.gC * 15 / Math.sqrt(1 + (dx * dx + dz * dz) / 800); } if (f.gG > 0) { const dx = x - GC[0], dz = z - GC[1]; h -= D * f.gG * 70 / Math.sqrt(1 + (dx * dx + dz * dz) / 32400); }
  if (!still) for (const w of f.w) { const u = Math.hypot(x - w[0], z - w[1]) - w[2], g = u * w[5]; if (g * g < 9) h += w[3] * Math.cos(u * w[4]) * Math.exp(-g * g); } return h; }

/* ---------- the camera never stops ---------- */
const PHI = (x) => { const z = Math.abs(x) / Math.SQRT2, k = 1 / (1 + .3275911 * z), e = 1 - (((((1.061405429 * k - 1.453152027) * k) + 1.421413741) * k - .284496736) * k + .254829592) * k * Math.exp(-z * z); return x < 0 ? (1 - e) / 2 : (1 + e) / 2; }, RMP = (x) => x < -7 ? 0 : x > 7 ? x : x * PHI(x) + Math.exp(-x * x / 2) / Math.sqrt(TAU);
const track = (K, t, s, m1 = 0) => { let y = K[0][1], m = 0; const n = K.length; m = (K[1][1] - K[0][1]) / (K[1][0] - K[0][0]); y += m * (t - K[0][0]); for (let i = 1; i < n; i++) { const q = i < n - 1 ? (K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]) : m1; y += (q - m) * s * RMP((t - K[i][0]) / s); m = q; } return y; };
const uC = [Math.cos(aC), Math.sin(aC)], mz = .01613 * SLOW;
/* the film's camera as numbers, aimed at a picture: log distance, yaw, elevation, target, how far it keeps off centre */
function camQ(t, W, H, s) { const P = me.P, L = Math.log, d0 = PL[2][1] * F0 / 128 * P.eNear, dw = 560 * P.cD, bump = Math.exp(-Math.pow((t - 8.4) / 1.35, 2)), dE = dEnd(s, W, H), R = Math.hypot(s.p[0], s.p[1]) / DC, u = [s.p[0] / (R * DC), s.p[1] / (R * DC)];
  const K = [[0, L(d0)], [.8, L(d0) + .16], [3.0, L(3.1)], [4.3, L(8.2)], [6.2, L(215)], [8.1, L(dw)], [9.1, L(dw * .93)], [11.25, L(dE) - mz * (END - 11.25)]];
  let ld = track(K, t, .52, mz); const k0 = s._k, key = W + 'x' + H; if (!k0 || k0.key !== key) s._k = { key, e: L(dE) - track(K, END, .52, mz), y: -74 - track([[0, -24], [8.2, -63], [11.25, -74]], END, .7) };
  ld += s._k.e * ss(9, END, t);
  const E = ppos(2, t), a = track([[0, 0], [1.0, 0], [3.0, 1]], t, .42), b = 1 - cl(a), lt = Math.exp(track([[3, L(.02)], [4.6, L(.55)], [6.4, L(17)], [8.2, L(106 * R)], [9.4, L(180 * R)], [10.1, L(200 * R)]], t, .42));
  const yaw = rad(track([[0, -24], [8.2, -63], [11.25, -74]], t, .7) + s._k.y * ss(9, END, t) + P.cY * bump), el = rad(Math.min(90, track([[0, P.eLow], [.9, P.eLow + .8], [3.3, 31], [6.4, 35], [8.5, P.cE], [11.05, 90]], t, .42)));
  return { ld, yaw, el, b, a, Tx: E[0] * b + u[0] * lt * cl(a) + Math.cos(yaw) * P.cX * Math.exp(ld) * .5 * bump, Tz: E[1] * b + u[1] * lt * cl(a) - Math.sin(yaw) * P.cX * Math.exp(ld) * .5 * bump, off: 1 - ss(8.6, 11, t) }; }
function camera(t, W, H, q, tu = t, hop = 0) { const d = Math.exp(q.ld), b = q.b, yaw = q.yaw, el = q.el, T = [q.Tx, q.Tz], E = ppos(2, t), f = fold(t, d, tu, hop); let yE = (hgt(f, E[0], E[1], 1) + eR() * .9) * b - .05 * cl(q.a) * (1 - ss(3, 12, d)); let eL = el; if (tu > 11.6) eL = Math.max(el, rad(90) - .0000001);
  if (d < 900 && tu < 9.2) { const ok = (a) => { const k = Math.cos(a) * d, x = T[0] - Math.sin(yaw) * k, z = T[1] - Math.cos(yaw) * k; return yE + Math.sin(a) * d - hgt(f, x, z, 1) > .085 * d; }; if (!ok(eL)) { let lo = eL, hi = 1.45; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; ok(m) ? hi = m : lo = m; } eL = hi; } }
  const ce = Math.cos(eL), se = Math.sin(eL), sy = Math.sin(yaw), cy = Math.cos(yaw), fw = [sy * ce, -se, cy * ce], r = [cy, 0, -sy], u = [fw[1] * r[2] - fw[2] * r[1], fw[2] * r[0] - fw[0] * r[2], fw[0] * r[1] - fw[1] * r[0]];
  return { t, d, el: eL, yaw, T: [T[0], yE, T[1]], o: [T[0] - fw[0] * d, yE - fw[1] * d, T[1] - fw[2] * d], f: fw, r, u, cx: W / 2, cy: H * (.5 + (.03 + .05 * b) * q.off), F: F0 * FS(W, H), fo: f }; }
const proj = (c, p) => { const q = [p[0] - c.o[0], p[1] - c.o[1], p[2] - c.o[2]], z = q[0] * c.f[0] + q[1] * c.f[1] + q[2] * c.f[2]; return z < c.d * .02 ? null : [c.cx + c.F * (q[0] * c.r[0] + q[2] * c.r[2]) / z, c.cy - c.F * (q[0] * c.u[0] + q[1] * c.u[1] + q[2] * c.u[2]) / z, c.F / z]; };

/* ---------- the Milky Way: five arms, after the spiral fits of Reid et al.; clockwise, as it turns from the north ---------- */
const ARM = [[27.6, 5, 19.8, .24, .8], [25.6, 6.6, 6.9, .30, 1], [8.9, 8.4, 12.8, .30, .55], [14.2, 9.9, 9.4, .40, 1], [18.6, 13, 13.8, .58, .8]].map((a) => [a[0], a[1], Math.tan(rad(a[2])), a[3], a[4]]);
const arms = (x, z) => { const dx = x - GC[0], dz = z - GC[1], r = Math.hypot(dx, dz) / KPC, be = -Math.atan2(dz, dx) * 180 / Math.PI; let s = 0; if (r > .5) for (const [b0, r0, tg, w, g] of ARM) for (let k = -2; k < 2; k++) { const b = be + 360 * k - b0; if (b < -330 || b > 330) continue; const q = (r - r0 * Math.exp(-rad(b) * tg)) / (w * (.7 + r * .045)); if (q * q < 12) s += g * Math.exp(-q * q) * (b < -250 || b > 250 ? .35 : 1); } const ba = rad(28), bx = (dx * Math.cos(ba) - dz * Math.sin(ba)) / KPC, bz = (dx * Math.sin(ba) + dz * Math.cos(ba)) / KPC, bar = Math.exp(-Math.pow(bx / 4.2, 4) - bz * bz / 1.1); return { a: Math.min(1.5, s) * ss(1.8, 4, r), disk: Math.exp(-r / 5.2) * (1 - ss(13.6, 15.6, r)), bar, r, fall: 1 - ss(13.4, 15.5, r) }; };
let sd = 20261217; const rnd = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return (sd >>> 8) / 16777216; }, gs = () => Math.sqrt(-2 * Math.log(rnd() + 1e-7)) * Math.cos(TAU * rnd());
const hs = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) & 0xffffff) / 16777216; }, n2 = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let a = x - X, b = y - Y; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return mix(mix(hs(X, Y), hs(X + 1, Y), a), mix(hs(X, Y + 1), hs(X + 1, Y + 1), a), b); }, fbm = (x, y, o = 4) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s / n; };

const img = (u) => new Promise((y, n) => { const i = new Image(); i.onload = () => y(i); i.onerror = n; i.src = u; });
const iO = await img(opt.orion || "orion.jpg"); const pix = (i) => { const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height); };
const dO = pix(iO), LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 255; LIN[i] = x < .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }
const at = (d, x, y) => { const o = 4 * ((y | 0) * d.width + (x | 0)); return [LIN[d.data[o]], LIN[d.data[o + 1]], LIN[d.data[o + 2]]]; }, lum = (c) => .25 * c[0] + .6 * c[1] + .15 * c[2];
/* every grain: a, b, y, size, colour, brightness; kinds one after another in the buffer */
const D = me.dens, NDV = Math.round(230000 * D), CNT = [Math.round(9000 * D), Math.round(30000 * D), Math.round(90000 * D), 0, Math.round(150000 * D), 1400], OFF = []; let tot = 0; CNT.forEach((n) => { OFF.push(tot); tot += n; }); SL.carina.off = tot; SL.orion.off = tot + NDV; SL.carina.n = SL.orion.n = 0; const B = new Float32Array((tot + 2 * NDV) * 8); let bp = 0; const add = (a, b, y, s, c, q) => { B.set([a, b, y, s, c[0], c[1], c[2], q], bp); bp += 8; };
for (let i = 0; i < CNT[0]; i++) { const r = Math.exp(mix(Math.log(.03), Math.log(700), rnd())), a = TAU * rnd(), w = rnd(); add(r * Math.cos(a), r * Math.sin(a), r * .05 * Math.abs(gs()) * rnd(), r * .0010 * (.35 + Math.pow(rnd(), 5) * 2.2), [.72 + .28 * w, .82 + .05 * w, 1 - .3 * w], .25 + Math.pow(rnd(), 4) * 1.5); }
for (let i = 0; i < CNT[1]; i++) { const z = rnd(), r = z < .42 ? .385 + .016 * gs() : 1.24 + .10 * gs(), w = Math.exp(-r * 1.6); add(r, TAU * rnd(), .003 + Math.abs(gs()) * .005 * (r > 1 ? 2 : 1), .00075 * (.5 + rnd() + Math.pow(rnd(), 6) * 2), [.75 + .35 * w, .8, 1 - .6 * w], .35 + rnd() * .6); }
for (let n = 0; n < CNT[2];) { const u = rnd(), w = rnd(), c = at(dO, u * dO.width, w * dO.height), L = lum(c), r = Math.hypot((u - .53) / .4, (w - .49) / .42), m = 1 - ss(.55, 1.15, r + .35 * (fbm(u * 7, w * 7, 3) - .5)); if (rnd() > (Math.pow(L, .75) * 1.25 + .012) * m) continue; const g = 1 / (L + .05); add(u - .53, .49 - w, Math.pow(L, .6) * rnd(), .028 * (.6 + .8 * rnd()), [c[0] * g, c[1] * g, c[2] * g], .55 + .9 * rnd()); n++; }
/* the stars of the galaxy: a = x, b = z from its centre; size sign carries the arm: hot young stars live there */
for (let n = 0; n < CNT[4];) { const k = rnd(); let x, z, y, c, q, s = .30 + Math.pow(rnd(), 9) * 1.5; if (k < .20) { const r = Math.abs(gs()) * 1.15, a = TAU * rnd(); x = r * Math.cos(a) * 1.5; z = r * Math.sin(a) * .85; const ba = rad(-28), X = x * Math.cos(ba) - z * Math.sin(ba); z = x * Math.sin(ba) + z * Math.cos(ba); x = X; y = Math.abs(gs()) * .75 * Math.exp(-r * .35); c = [1.25, .86, .52]; q = .6 + rnd() * .5; add(x * KPC + GC[0], z * KPC + GC[1], y * KPC, s * 1.2, c, -q); n++; continue; }
  const r = 15.6 * Math.sqrt(rnd()), a = TAU * rnd(); x = GC[0] + r * Math.cos(a) * KPC; z = GC[1] + r * Math.sin(a) * KPC; const g = arms(x, z), cl_ = fbm(x * .021 + 40, z * .021 + 40, 4), A = g.a * ss(.10, .55, cl_); const near = Math.hypot(x, z) < 520 ? 1 : 0; if (rnd() > (g.disk * .045 + A * .80 + g.bar * .25 + .004 * g.fall) * g.fall * (near ? .85 : 1)) continue; const young = rnd() < A / (A + g.disk * 1.1 + .08), h = rnd(); if (young) { c = h < .07 ? [1.2, .62, .72] : [.80 + .2 * h, .90 + .08 * h, 1.12]; q = .55 + Math.pow(rnd(), 3) * 1.7; } else { c = [1.12, .88 + .05 * h, .66 + .15 * h]; q = .10 + Math.pow(rnd(), 3) * .75; s *= .55; } add(x, z, Math.abs(gs()) * 5.5 * (young ? .6 : 1.3), s, c, young ? q : -q); n++; }
for (let i = 0; i < CNT[5]; i++) { const a = TAU * rnd(), r = 2600 + 2600 * rnd(), w = rnd(); add(GC[0] + r * Math.cos(a), GC[1] + r * Math.sin(a), -2400 + 4200 * rnd(), 1.1 + Math.pow(rnd(), 6) * 3, [.8 + .3 * w, .88, 1.1 - .3 * w], .2 + Math.pow(rnd(), 5) * 1.6); }
/* the same arms as light on the cloth */
const GN = 512, GT = new Uint8Array(GN * GN * 4), GS = 1480; for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const x = GC[0] + ((i + .5) / GN * 2 - 1) * GS, z = GC[1] + ((j + .5) / GN * 2 - 1) * GS, g = arms(x, z), o = 4 * (j * GN + i), c = fbm(x * .011 + 9, z * .011 + 4, 5); GT[o] = 255 * Math.min(1, g.a * .62 * (.75 + .4 * c)); GT[o + 1] = 255 * Math.min(1, g.disk * 1.0); GT[o + 2] = 255 * Math.min(1, g.bar); GT[o + 3] = 255 * c; }

/* ---------- shaders ---------- */
const gl = cv.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance", preserveDrawingBuffer: true }); if (!gl) throw new Error("webgl2"); gl.getExtension("EXT_color_buffer_float"); gl.getExtension("EXT_color_buffer_half_float"); gl.getExtension("EXT_float_blend"); const F32 = gl.getExtension("OES_texture_float_linear") && gl.getExtension("EXT_color_buffer_float");
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
#define PI 3.14159265
uniform float t,tu,d,sc,W,H,F,sys,gO,gC,gG,dent;uniform int nw;uniform vec4 wA[12];uniform vec2 wB[12];uniform vec4 pp[8];uniform vec2 pO,pC,GCc,Ua,Va;
float cl(float x){return clamp(x,0.,1.);}float ss(float a,float b,float x){return smoothstep(a,b,x);}float ssd(float a,float b,float x){return 1.-smoothstep(b,a,x);}float eo(float x){float q=1.-cl(x);return 1.-q*q*q*q;}
float hgt(vec2 p){float h=0.,r2=dot(p,p);if(d<60.){h-=.105*dent*pow(1.+r2*130.,-.36);if(r2<2.2)for(int i=0;i<8;i++){vec2 e=p-pp[i].xy;float s=pp[i].z,q=dot(e,e)/(s*s*2.4);if(q<400.)h-=dent*s*1.15*(inversesqrt(1.+q)-.05);}}
if(sys>0.){float a=.03*d;h-=dent*sys*.026*d/sqrt(1.+r2/(a*a));}if(gO>0.){vec2 e=p-pO;h-=dent*gO*2.6/sqrt(1.+dot(e,e)/60.);}if(gC>0.){vec2 e=p-pC;h-=dent*gC*15./sqrt(1.+dot(e,e)/800.);}if(gG>0.){vec2 e=p-GCc;h-=dent*gG*70./sqrt(1.+dot(e,e)/32400.);}
for(int i=0;i<nw;i++){float u=length(p-wA[i].xy)-wA[i].z,g=u*wB[i].y;if(g*g<9.)h+=wA[i].w*cos(u*wB[i].x)*exp(-g*g);}return h;}
float iris(float t){float q=t-9.5;return q<=0.?0.:92.*pow(q/2.2,1.6);}
`;
const SCN = HEAD + `out vec4 o_;uniform vec3 co,cf,cr,cu,cT;uniform float gloss,cx,cy,yaw,lnr,sunR,edge,rim,wG,beam,trail,grid,light,foldk,hue,gal,arms_,core,dustk,tint,moonR,ringk,wH;uniform vec4 pc[8];uniform vec3 moonP;uniform vec2 pA[8];uniform sampler2D gT;uniform float GSs,irK,irQ,irS;uniform vec2 irP;
float hs(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1)),f.x),f.y),f.z);}
float fbm(vec3 p,int o){float s=0.,a=.5,n=0.;for(int i=0;i<o;i++){s+=a*ns(p);n+=a;p=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64)*p*2.03+vec3(17.1,9.2,5.7);a*=.5;}return s/n;}
vec3 hg(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
float gn(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
#define G_(a) dot(hg(i+a),f-a)
return mix(mix(mix(G_(vec3(0)),G_(vec3(1,0,0)),u.x),mix(G_(vec3(0,1,0)),G_(vec3(1,1,0)),u.x),u.y),mix(mix(G_(vec3(0,0,1)),G_(vec3(1,0,1)),u.x),mix(G_(vec3(0,1,1)),G_(vec3(1)),u.x),u.y),u.z);}
float gfb(vec3 p,int o){float s=0.,a=.5;for(int i=0;i<o;i++){s+=a*gn(p);p=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64)*p*2.07+vec3(17.1,9.2,5.7);a*=.5;}return .5+.72*s;}
const float GO=4.2,TO=6.3,TC=9.;
vec3 hshift(vec3 c,float a){if(abs(a)<.001)return c;const vec3 k=vec3(.57735);float ca=cos(a*6.2832),sa=sin(a*6.2832);return max(vec3(0),c*ca+cross(k,c)*sa+k*dot(k,c)*(1.-ca));}
vec4 cloth(vec3 rd){if(rd.y>-1e-4)return vec4(0);float s1=-co.y/rd.y;if(s1>d*60.)return vec4(0);
 if(d<40.){float q=max(0.,(co.y-.022*d)/-rd.y),lp=length(rd.xz)*.9-rd.y;for(int k=0;k<46;k++){float f=co.y+rd.y*q-hgt(co.xz+rd.xz*q);if(f<3e-4*d)break;q+=f/lp;}s1=q;}
 float s0=s1-.004*d,f0=co.y+rd.y*s0-hgt(co.xz+rd.xz*s0),f1=co.y+rd.y*s1-hgt(co.xz+rd.xz*s1),s=s1,mx=d<40.?.02*d:.12*d;
 for(int k=0;k<5;k++){float den=f1-f0;if(abs(den)<1e-9*d)break;s=s1+clamp(-f1*(s1-s0)/den,-mx,mx);s0=s1;f0=f1;s1=s;f1=co.y+rd.y*s-hgt(co.xz+rd.xz*s);if(abs(f1)<3e-5*d)break;}
 if(s<=0.)return vec4(0);vec2 p=co.xz+rd.xz*s;float y=co.y+rd.y*s,fp=s/F,ep=fp*1.6+.0012*d,h0=hgt(p),hx=(hgt(p+vec2(ep,0))-h0)/ep,hz=(hgt(p+vec2(0,ep))-h0)/ep;vec3 n=normalize(vec3(-hx*foldk,1,-hz*foldk)),vd=normalize(-rd);float cs=abs(dot(normalize(vec3(-hx,1,-hz)),vd))+.02;
 float sy=sin(yaw),cyw=cos(yaw);vec2 w=p-cT.xz;float qx=(w.x*cr.x+w.y*cr.z)/d,qz=(w.x*sy+w.y*cyw)/d;vec3 nc=vec3(n.x*cr.x+n.z*cr.z,n.y,n.x*sy+n.z*cyw),vc=vec3(vd.x*cr.x+vd.z*cr.z,vd.y,vd.x*sy+vd.z*cyw);
 vec3 l=normalize(vec3(-1.15,.62,1.25)-vec3(qx,0,qz)),hv=normalize(l+vc);float df=max(0.,dot(nc,l)),sp=max(0.,dot(nc,hv)),s4=sp*sp*sp*sp,s20=s4*s4*s4*s4*s4;
 float wide=ss(8.,90.,d),gw=ss(130.,420.,d);float pool=exp(-((qx+.66)*(qx+.66)*2.6+(qz-.85)*(qz-.85)*.62)),far=mix(exp(-(qz>1.2?(qz-1.2)*(qz-1.2)*.75:0.)),exp(-(qz>1.6?(qz-1.6)*(qz-1.6)*.10:0.)),gw),slope=(nc.z-nc.x)*.62,side=ssd(1.15,-.75,qx*.9-qz*.25);
 float A=max(.0022,(.0046+.0135*side)*(1.+3.2*slope)),Bb=max(0.,.15*pool*(.18+df)*(1.+3.4*slope)+.16*s20*(.10+pool)+.003*s4+.03*cl(slope-.04)*(.4+side));Bb*=mix(1.,.50,gw);A*=mix(1.,.72,gw);
 A*=.80;Bb*=.92;vec3 k=vec3(A*.50+Bb*.66,A*.86+Bb*.92,A*2.05+Bb*1.22)+cl(-slope)*.018*vec3(.35,.5,.95);
 {vec3 nb=normalize(vec3(-hx*(.6+.4*foldk),1.,-hz*(.6+.4*foldk))),rf=reflect(normalize(rd),nb);vec3 rc=vec3(rf.x*cr.x+rf.z*cr.z,rf.y,rf.x*sy+rf.z*cyw);float nv=cl(dot(nb,vd)),fr=.035+.965*pow(1.-nv,5.);vec2 w2=vec2(rc.x/max(rc.z,.05)+.62,rc.y/max(rc.z,.05)-.52);float bx=ss(.42,.10,abs(w2.x))*ss(.40,.06,abs(w2.y))*step(0.,rc.z);float hz_=exp(-pow((rc.y-.05)/.10,2.))*step(0.,rc.z)*ss(.9,-.7,rc.x);k+=gloss*fr*(bx*1.15+hz_*.22)*vec3(.72,.88,1.12);}k*=far*light;float edg=1.-ss(22.,56.,s/d);k*=edg;k=hshift(k,hue);float r=length(p);
 {float ca=cos(.41888),sa=sin(.41888);vec2 g=vec2(p.x*ca+p.y*sa,-p.x*sa+p.y*ca),vh=normalize(vec2(rd.x*ca+rd.z*sa,-rd.x*sa+rd.z*ca)+1e-9),fw=fp*sqrt(vh.yx*vh.yx+vh*vh/(cs*cs));float q=log(d*.075)/log(5.),fl=floor(q),fr=q-fl,cof=.9*abs(1.-d/s)*(1.-.8*wide)*sc,G=0.;for(int i=0;i<2;i++){float c=pow(5.,fl+float(i)),al=i==1?1.:1.-ss(.35,1.,fr),wd=(.70+.28*wide)*sc,wq=wd+cof;vec2 dd=abs(g/c-round(g/c))*c/fw,ii=exp(-dd*dd/(wq*wq));vec2 fa=cl(1.-3.*fw.x/c)>0.?vec2(cl(1.-3.*fw.x/c),cl(1.-3.*fw.y/c)):vec2(0,cl(1.-3.*fw.y/c));G=max(G,max(ii.x*fa.x,ii.y*fa.y)*al*wd/wq);}
 float rm=ss(0.,.9,1.-.55*length(vec2(qx,qz)));k+=(.050+.085*wide)*grid*G*(.35+.65*rm)*mix(far,1.,.5*gw)*(1.+1.2*pool)*mix(1.,.8,gw)*vec3(.42,.92,1.12);}
 if(d<60.){float e=1.-ss(14.,60.,d),fla=exp(-abs(t-GO)*(t<GO?9.:2.6)),on=1.+2.2*fla,k2=sunR/.058;vec3 ls=vec3(0,.78*sunR,0)-vec3(p.x,y,p.y);float l2=dot(ls,ls);ls/=sqrt(l2);float nl=max(0.,dot(n,ls)),I=e*on*mix(.55,1.,ss(.2,1.6,d))*(.0034*nl/(l2+.0045)+.00012/(l2+.004)*ss(.1,.7,d))*mix(1.,k2,.4),wsp=pow(max(0.,dot(n,normalize(ls+vd))),60.)*.35*e/(1.+l2*260.)*on*k2;float occ=1.;
  if(r<1.6){float th=atan(p.y,p.x);for(int i=0;i<8;i++){float rp=pA[i].y,dr=abs(r-rp),z=pp[i].z;vec2 e2=p-pp[i].xy;float q2=dot(e2,e2)/(z*z);if(q2<90.){vec2 a=pp[i].xy/rp;float al=dot(e2,a),pe=(e2.x*a.y-e2.y*a.x)/z,sh=al>0.?exp(-pe*pe*.9)*exp(-al/(z*5.)):0.,ao=exp(-q2*.55);occ*=1.-.8*(1.-(1.-sh)*(1.-ao));}
   float wq=max(.0027,1.2*fp/cs*sc);if(dr<wq*3.){float la=mod(pA[i].x-th,2.*PI),spn=pc[i].w*ss(1.5,2.7,t);if(spn>.01&&la<spn){float f=1.-la/spn;f=i==2?.35+.65*f:f*f;float g=exp(-dr*dr/(wq*wq*(.35+.65*f)))*f*e*.62*trail;k+=g*(i==2?vec3(.22,.45,1.15):pc[i].rgb*vec3(.8,.8,.85));}}}}
  I*=edg;k=(k+I*.72*vec3(1,.80,.62)+wsp*vec3(1,.82,.60))*occ;k*=1.-e*exp(-r*r/(1.15*sunR*sunR))*vec3(.35,.45,.6);}
 if(t>GO){float R=exp(lnr),fd=(1.-ss(TC+.1,TC+1.4,t))*wG,u=(r-R)/(.03*R+1.2*fp),g=exp(-u*u)*.075*fd+exp(-abs(r-R)/(.13*R))*(r<R?.016:.005)*fd;k+=g*vec3(.75,.92,1.25);}
 float dive=s5_((tu-9.6)/1.5);
 /* the galaxy, woven into the cloth */
 if(d>60.){vec2 gp=p-GCc;vec4 g=texture(gT,gp/(2.*GSs)/edge+.5);float on=ss(60.,300.,d)*(1.-.9*dive),a=g.r*arms_,lane=0.;vec3 yng=mix(vec3(.6),vec3(.34,.52,1.02),tint),old=mix(vec3(.5),vec3(.70,.58,.50),tint);vec3 q=a*.15*yng+g.g*.020*old+g.b*core*.12*mix(vec3(.8),vec3(1.15,.74,.40),tint);float cr_=length(gp)/87.;q+=core*(.50*exp(-cr_*cr_/.8)+.13*exp(-cr_/1.6))*mix(vec3(.9),vec3(1.2,.84,.50),tint);k*=1.-.32*on*dustk*cl(g.g*1.4)*(1.-cl(g.r*1.3));k+=gal*on*q;}
 if(gO>0.){vec2 e=p-pO;float q=dot(e,e)/135.2,fla=exp(-abs(t-TO)*(t<TO?12.:2.2));k+=gO*(.030+.22*fla)/(1.+q*q*.8+q*.6)*vec3(.72,.74,1.15);}
 float ccn=eo((t-TC+.1)/1.2);if(ccn>0.){vec2 e=p-pC;float q=dot(e,e)/1715.,fla=exp(-abs(t-TC)*(t<TC?12.:2.));k+=ccn*(.034+.24*fla)/(1.+q*q*.8+q*.6)*(1.-.6*dive)*vec3(.78,.78,1.12);}
 k*=1.-.55*s5_((tu-9.3)/1.4);
 {float re=length(p-GCc),aa=1.2*fp/cs,m=1.-ss(rim-aa,rim+aa,re);k*=m;k+=exp(-(rim-re)*(rim-re)/(aa*aa*4.))*(re<rim+aa?.10:0.)*vec3(.7,.85,1.1);k+=m*gw*exp(-abs(rim-re)/(26.*d/600.))*.035*vec3(.5,.7,1.1);if(m<.01)s=0.;}
 float iR=irK;if(iR>0.){float rc=length(p-irP),iN=iR/irQ;k+=exp(-(rc-iR)*(rc-iR)/((.5+iN*.06)*irQ*irQ))*ss(0.,4.,iN)*(1.-ss(10.4,11.4,irS))*.16*vec3(.8,.95,1.2);}
 return vec4(k,s);}
void ball(inout vec4 o,vec3 rd,vec3 P,float R,int kind,vec3 col){vec3 q=P-co;float z=dot(q,cf);if(z<d*.02)return;vec2 c=vec2(dot(q,cr),dot(q,cu))/z,e=vec2((gl_FragCoord.x-cx)/F,(gl_FragCoord.y-(H-cy))/F)-c;float pr=F*R/z;if(pr<.2)return;vec2 u=e*z/R;float qq=dot(u,u),rr=sqrt(qq),cof=kind==1?0.:cl(abs(1.-d/z))*5.*sc,aw=(1.+cof)/pr,a=ssd(1.+aw*.4,1.-aw,rr);if(a<=0.)return;float nz=sqrt(max(0.,1.-qq));vec3 n=normalize(cr*u.x+cu*u.y-cf*nz);float zz=z-nz*R;if(o.a>0.&&o.a<zz*.99995)return;vec3 k;
 if(kind==1){float ca=cos(t*.25),sa=sin(t*.25);vec3 s=vec3(n.x*ca-n.z*sa,n.y,n.x*sa+n.z*ca);float g=fbm(s*9.+vec3(0,t*.25,0),4),g2=fbm(s*24.+vec3(3.,-t*.4,1.),2),sp=ss(.60,.72,fbm(s*10.+vec3(7,0,2),3))*.75,b=(.62+.85*g)*(.78+.44*g2)*(.55+.45*nz)*(1.-.65*sp),f=1.+1.3*exp(-abs(t-GO)*(t<GO?9.:2.6));f*=1.+1.6*(1.-ss(.2,1.6,d));k=vec3(1.55*b,1.08*b*b,.456*b*b*b)*f;}
 else{vec3 L=normalize(vec3(0,.02,0)-P),b=col;float nl=dot(n,L),lt=ss(-.12,.9,nl)*1.25,am=(kind==2?.05:.018)+(kind==2?.11:.04)*cl(n.y*.5+.5-n.x*.3);
  if(kind==2){float w=t*.35+1.9;vec3 s=vec3(n.x*cos(w)-n.z*sin(w),n.y*.92+n.x*.1,n.x*sin(w)+n.z*cos(w));float e2=gfb(s*1.45+vec3(4.2,1.7,8.1),6),la=ss(.515,.53,e2),dr=gfb(s*4.+vec3(1,2,3),4);b=mix(vec3(.012,.06,.22),vec3(mix(.1,.42,ss(.42,.6,dr)),mix(.2,.31,dr),mix(.07,.16,dr)),la);if(abs(s.y)>.82)b=mix(b,vec3(.8,.85,.9),ss(.82,.92,abs(s.y)+.1*(dr-.5)));float cw_=gfb(s*1.6+vec3(3.,t*.02,7.),3)-.5,cd=ss(.50,.70,gfb(vec3(s.x*1.9,s.y*4.6,s.z*1.9)+vec3(t*.05+9.+cw_*2.2,2.+cw_*1.4,5),6))*.94;b=mix(b,vec3(.85,.88,.92),cd);lt*=1.25;b+=pow(1.-nz,3.)*ss(-.35,.4,nl)*vec3(.1,.32,.95);b+=pow(cl(dot(n,normalize(L-cf))),50.)*(1.-la)*(1.-cd)*.5*vec3(1,.95,.85);}
  else if(kind==3)b=vec3(.46,.45,.44)*(.4+.75*fbm(n*5.,5));else{float g=fbm(vec3(n.y*9.+.6*ns(n*5.),n.x*1.2,n.z*1.2),4);b*=(.5+g)*.52;}
  k=b*vec3(lt+am*.8,lt*.95+am,lt*.86+am*1.5)*1.15;vec3 vw=normalize(co-(P+n*R)),rf=reflect(-vw,n);vec2 w2=vec2(dot(n,cr)+.40,dot(n,cu)-.50),wb=abs(w2+vec2(.12*w2.y,0.))-vec2(.13,.15);float bx=ss(.07,-.03,length(max(wb,0.))+min(max(wb.x,wb.y),0.))*(.55+1.6*cl(w2.y+.15)),fr=.05+.95*pow(1.-cl(dot(n,vw)),5.);k+=gloss*(fr*vec3(.10,.15,.25)+bx*(.085+.4*fr)*vec3(.85,.94,1.1));}
 o.rgb=mix(o.rgb,k,a);if(a>.5)o.a=zz;}
void ring(inout vec4 o,vec3 rd,vec3 P,float R){vec3 n=normalize(vec3(.34,1.,.18));float s=dot(P-co,n)/dot(rd,n);if(s<=0.||(o.a>0.&&o.a<s*.9999))return;float r=length(co+rd*s-P)/R;float a=ss(1.35,1.45,r)*(1.-ss(2.15,2.3,r))*(1.-.8*exp(-pow((r-1.98)/.05,2.)))*.75;o.rgb=mix(o.rgb,vec3(.62,.52,.38),a*ringk);}
void main(){vec2 q=vec2((gl_FragCoord.x-cx)/F,(gl_FragCoord.y-(H-cy))/F);vec3 rd=cf+cr*q.x+cu*q.y;vec4 o=cloth(rd);
 if(d<60.){ball(o,rd,vec3(0,hgt(vec2(0))+sunR*.95,0),sunR,1,vec3(1));for(int i=0;i<8;i++)ball(o,rd,vec3(pp[i].x,pp[i].w,pp[i].y),pp[i].z,i==2?2:i==0?3:4,pc[i].rgb);ring(o,rd,vec3(pp[5].x,pp[5].w,pp[5].y),pp[5].z);if(moonR>0.)ball(o,rd,moonP,moonR,3,vec3(1));
  /* the glare of a far, small Sun */
  vec3 S=vec3(0,hgt(vec2(0))+sunR*.95,0)-co;float z=dot(S,cf);if(z>0.){vec2 c=vec2(dot(S,cr),dot(S,cu))/z;float e=length(q-c)*F/(F*sunR/z),nr=(1.-ss(.25,1.8,d))*(o.a>0.&&o.a<z*.62?.30:1.);o.rgb+=nr*vec3(1.,.72,.42)*(.26*exp(-max(0.,e-1.)*1.3)+.006/(1.+e*e*.10));}}
 o_=vec4(min(o.rgb,vec3(30.)),o.a);}`.replace("const float GO", "float s5_(float x){x=cl(x);return x*x*x*(x*(x*6.-15.)+10.);}\nconst float GO");
const CAMU = `uniform vec3 co,cf,cr,cu,co0,cf0,cr0,cu0,co1,cf1,cr1,cu1;uniform float cx,cy,d0,d1;uniform vec2 cy01;`;
const PV = HEAD + `layout(location=0)in vec4 A;layout(location=1)in vec4 Cq;${CAMU}uniform int K;uniform vec2 dvP,dvR;uniform float dvS,dvI,dvL,dt,clk0,clk1,N,nb,nS,nW,belt,stars,core,arms_,tint,edge,dof,space,ck;flat out vec3 col;flat out vec4 seg;flat out vec3 k_;
float s5(float x){x=cl(x);return x*x*x*(x*(x*6.-15.)+10.);}
vec3 at(float ts,float ck_,out float e,out vec3 c,out float sz){e=abs(Cq.w);c=Cq.rgb;sz=A.w;vec3 w;
 if(K==0){float r=length(A.xy);if(r>d*3.2||r<d*.06){e=0.;return vec3(0);}w=vec3(A.x,A.z+sz,A.y);e*=.9*(1.-.75*s5((tu-9.3)/1.6))*ss(.06,.16,r/d)*(1.-ss(2.2,3.2,r/d))*(1.-.85*ss(150.,480.,d));}
 else if(K==1){float a=A.y+ck_*.222/(A.x+.02)*.75;w=vec3(A.x*cos(a),A.z,A.x*sin(a));e*=(1.-ss(20.,60.,d))*.8*belt*mix(.4,1.,ss(.15,.9,d))*min(1.,pow(4.2/d,1.7));}
 else if(K==2){float h=ts-6.3,r=length(A.xy),k=eo((h-.15-r*1.1)/1.5),an=(1.-k)*(2.3-1.5*r)*nW,sp=1.+(1.-k)*(.75+.8*abs(Cq.w));vec2 q=mat2(cos(an),sin(an),-sin(an),cos(an))*A.xy*sp*26.*nS;w=vec3(pO.x+q.x,.1+A.z*26.*(.045+.05*(1.-k)),pO.y+q.y);float fl=exp(-abs(h-.12-r*.7)*5.);c=mix(c,vec3(.8,.95,1.25),(1.-k)*.85);e*=(.16*ss(4.6,5.6,ts)+.84*k)*(.62+2.6*fl)*(1.-.6*s5((tu-9.2)/1.2))*nb;if(ts<4.6)e=0.;}
 else if(K==3){float sg=dvS+(ts-t),h=sg-9.,r=sqrt(A.x*A.x*.5+A.y*A.y),k=eo((h-.1-r*.9)/1.55),an=(1.-k)*(1.5-.9*r)*nW,sp=1.+(1.-k)*(.55+.6*abs(Cq.w));sp*=mix(nS,1.,s5((sg-9.4)/1.4));sz=A.w*dvI;vec2 q=mat2(cos(an),sin(an),-sin(an),cos(an))*(A.xy*dvR)*sp,p=dvP+Ua*q.x+Va*q.y;w=vec3(p.x,(.3*dvI+A.z*dvR.x*(.085+.1*(1.-k)))*(1.-ss(10.,11.2,sg)),p.y);float fl=exp(-abs(h-.1-r*.55)*4.5);c=mix(c,vec3(.8,.95,1.25),(1.-k)*.85);e*=max(dvL,.14*ss(6.8,8.2,sg)+.86*k)*(.66+2.4*fl)*nb;float iR=iris(sg)*dvI;if(iR>0.){float rc=length(q);e*=.10*(1.-ss(10.6,11.5,sg))+.9*ss(iR*.55,iR+.3*dvI,rc);}if(sg<6.8)e=0.;}
 else if(K==4){vec2 q=GCc+(A.xy-GCc)*edge;w=vec3(q.x,A.z+.5,q.y);bool yng=Cq.w>0.;float cr_=length(A.xy-GCc)/87.;e*=(yng?.55+.45*arms_:1.)*(cr_<2.6&&!yng?core*1.5:1.)*stars*ss(14.,60.,d)*(1.-.9*s5((tu-9.5)/1.4));c=mix(vec3(.9),c,tint);float cl_=1.-smoothstep(0.,1.,length(q-pC)/46.)*ss(8.6,9.3,ts);e*=mix(1.,.25,1.-cl_>.5?0.:0.);}
 else if(d<60.){w=co+normalize(vec3(A.x+709.,A.z*.6+500.,A.y))*d*900.;e*=.8*(1.-ss(.6,2.6,d))*space;}else{w=vec3(A.x,A.z,A.y);e*=ss(180.,460.,d)*(1.-s5((tu-9.2)/1.2))*space;}
 return w;}
void main(){float e,s_,e1,s1;vec3 c,c1;vec3 w0=at(t-dt*.06,clk0,e,c,s_),w1=at(t+dt*.06,clk1,e1,c1,s1);e=.5*(e+e1);gl_Position=vec4(2,2,2,1);gl_PointSize=1.;if(e<.004)return;if(K!=5){float y=hgt(.5*(w0.xz+w1.xz));w0.y+=y;w1.y+=y;}
 vec3 q0=w0-co0,q1=w1-co1,qm=.5*(w0+w1)-co;float z0=dot(q0,cf0),z1=dot(q1,cf1),z=dot(qm,cf);if(min(z,min(z0,z1))<d*.02)return;vec2 a=vec2(cx+F*dot(q0,cr0)/z0,H-cy01.x+F*dot(q0,cu0)/z0),b=vec2(cx+F*dot(q1,cr1)/z1,H-cy01.y+F*dot(q1,cu1)/z1);
 float L=length(b-a);if(L>220.*sc){b=a+(b-a)*220.*sc/L;L=220.*sc;}float pr=F*s_/z,cof=(z<d?5.:1.6)*abs(1.-d/z)*sc*dof;if(K==1)cof*=.45;if(K>=2)cof*=.18;if(K==0)pr=min(pr,1.7*sc);if(K==1)pr=min(pr*.62,1.5*sc);if(K==4)pr=clamp(pr,.62*sc,1.7*sc);if(K==5)pr=clamp(pr,.6*sc,1.8*sc);float R=sqrt(pr*pr+cof*cof),el;
 if(K==3){float wp=F/z;el=wp*wp*dvR.x*dvR.y*.95/N*(.34+.10*ss(10.2,11.2,dvS));}else if(K==2){float wp=F/z*26.*nS;el=wp*wp*.62/N*.36;}else if(K==4)el=(.30*sc*sc+pr*pr*1.25)*150000./N*.80;else el=(.55*sc*sc+pr*pr*1.5)*(K==5?1.:(K==0?9000.:30000.)/N);
 el*=e*.8;float s=max(R,.55);if(K==0||K==1)el*=min(1.,6.*sc/s+.35);col=c*el*.43/(s*s)*(1.5*s/(L+1.5*s));vec2 m=.5*(a+b);seg=vec4(a,b);k_=vec3(1./(s*s),z,s);float ps=L+s*4.2+2.;gl_PointSize=ps;gl_Position=vec4(m.x/W*2.-1.,m.y/H*2.-1.,0,1);if(m.x<-ps||m.y<-ps||m.x>W+ps||m.y>H+ps)gl_Position=vec4(2,2,2,1);}`;
const PF = `#version 300 es
precision highp float;uniform highp sampler2D S;flat in vec3 col;flat in vec4 seg;flat in vec3 k_;out vec4 o;
void main(){vec2 p=gl_FragCoord.xy,a=seg.xy,b=seg.zw-a,e=p-a;float L=dot(b,b),h=L>.01?clamp(dot(e,b)/L,0.,1.):0.;vec2 u=e-b*h;float q=dot(u,u)*k_.x;if(q>4.4)discard;float z=texelFetch(S,ivec2(p),0).a;if(z>0.&&z<k_.y*.9985)discard;o=vec4(col*exp(-q*q*.55-q*.35),0.);}`;
const QV = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(p,0,1);}`;
const DWN = `#version 300 es
precision highp float;uniform sampler2D A,B;uniform vec2 px;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*px;vec2 e=px*.25;vec3 s=vec3(0);for(int i=-1;i<2;i+=2)for(int j=-1;j<2;j+=2){vec2 q=u+e*vec2(i,j);s+=min(texture(A,q).rgb+texture(B,q).rgb,vec3(6));}o=vec4(s*.25,1);}`;
const BLR = `#version 300 es
precision highp float;uniform sampler2D A;uniform vec2 px,dir;uniform float s;out vec4 o;void main(){vec2 u=gl_FragCoord.xy*px;vec3 c=vec3(0);float w=0.;int n=int(min(24.,ceil(s*2.4)));for(int i=-n;i<=n;i++){float k=exp(-float(i*i)/(2.*s*s));c+=k*texture(A,u+dir*px*float(i)).rgb;w+=k;}o=vec4(c/w,1);}`;
const FIN = HEAD + `uniform sampler2D A,B,G1,G2,PL;uniform vec3 co,cf,cr,cu;uniform float cx,cy,seed,irK,irQ;uniform vec2 irP,irR;out vec4 o;
float tm(float x){x*=1.18;return x<.55?x:.55+.45*(1.-exp(-(x-.55)/.45));}float en(float x){x=max(x,0.);return x<.0031308?12.92*x:1.055*pow(x,1./2.4)-.055;}float rn(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031+seed);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){ivec2 ip=ivec2(gl_FragCoord.xy);vec2 uv=gl_FragCoord.xy/vec2(W,H);vec4 a=texelFetch(A,ip,0);vec3 z=(a.rgb+texelFetch(B,ip,0).rgb)*.96+texture(G1,uv).rgb*.10+texture(G2,uv).rgb*.055;float fin=ss(11.15,11.65,tu),asp=H/W;vec2 v=vec2(uv.x-.5,(uv.y-.5)*asp);z*=1.-.32*(v.x*v.x*1.1+v.y*v.y*1.6)*(1.-fin);z=vec3(tm(z.r),tm(z.g),tm(z.b));float gn=(rn(gl_FragCoord.xy)-.5)*(1.+.7*(1.-fin))/255.;vec3 c=vec3(en(z.r),en(z.g),en(z.b));c=mix(c,c*c*(3.-2.*c),.22*(1.-fin))+gn;
 float iR=irK;if(iR>0.){vec2 q=vec2((gl_FragCoord.x-cx)/F,(gl_FragCoord.y-(H-cy))/F);vec3 rd=cf+cr*q.x+cu*q.y;float s=a.a>0.?a.a:-co.y/rd.y;vec2 p=co.xz+rd.xz*s-irP;float rc=length(p),al=1.-ss(iR*.62,iR+.1*irQ,rc);if(al>0.){vec2 u=vec2(dot(p,Ua)/irR.x+.5,.5-dot(p,Va)/irR.y);u=vec2((u.x+.35)/1.7,(u.y+.1)/1.2);u=1.-abs(1.-mod(u,2.));vec3 g=texture(PL,u).rgb;g*=1.+.25*(1.-fin)*exp(-rc/(iR*.5+irQ));c=mix(c,g,al);}}o=vec4(c,1);}`;
const prog = (v, f) => { const p = gl.createProgram(); for (const [ty, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(ty); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h) + "\n" + s.split("\n").length); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), m = a.name.replace("[0]", ""); u[m] = [gl.getUniformLocation(p, a.name), a.type]; } return { p, u }; };
const pS = prog(QV, SCN), pP = prog(PV, PF), pD = prog(QV, DWN), pB = prog(QV, BLR), pF = prog(QV, FIN);
const put = (q, o) => { for (const k in o) { const u = q.u[k]; if (!u) continue; const v = o[k], l = u[0]; switch (u[1]) { case gl.FLOAT: typeof v === "number" ? gl.uniform1f(l, v) : gl.uniform1fv(l, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(l, v); break; default: gl.uniform1i(l, v); } } };
const qa = gl.createVertexArray(), va = gl.createVertexArray(), vb = gl.createBuffer(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, B, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
const tex = (n, f = gl.LINEAR) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f === gl.LINEAR_MIPMAP_LINEAR ? gl.LINEAR : f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
const tG = tex(6, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, GN, GN, 0, gl.RGBA, gl.UNSIGNED_BYTE, GT); gl.generateMipmap(gl.TEXTURE_2D); for (const s of Object.values(SL)) { s.tex = tex(s.u); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([5, 5, 5, 255])); }
let FB = []; function size(W, H) { if (W === me.W && H === me.H) return; me.W = W; me.H = H; cv.width = W; cv.height = H; FB.forEach((f) => { gl.deleteTexture(f.x); gl.deleteFramebuffer(f.f); }); const q = [Math.ceil(W / 4), Math.ceil(H / 4)]; FB = [[W, H], [W, H], q, q, q, q].map(([w, h], i) => { const x = tex(i); gl.texImage2D(gl.TEXTURE_2D, 0, i === 0 && F32 ? gl.RGBA32F : gl.RGBA16F, w, h, 0, gl.RGBA, i === 0 && F32 ? gl.FLOAT : gl.HALF_FLOAT, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && i === 0) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); } return { f, x, w, h }; }); }
const quad = (p, f, o) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.f : null); gl.viewport(0, 0, f ? f.w : me.W, f ? f.h : me.H); gl.useProgram(p.p); put(p, o); gl.bindVertexArray(qa); gl.drawArrays(gl.TRIANGLES, 0, 3); };
me.size = size; me.part = 1; me.dt = 1 / 30;

/* ---------- the plates: each picture's grains and its texture, made from the screen's first view of it ---------- */
const GEN = `function gen(px, W, H, N, seed) { let sd = seed | 0 || 7; const rnd = () => { sd ^= sd << 13; sd ^= sd >>> 17; sd ^= sd << 5; return (sd >>> 8) / 16777216; };
 const cl = (x) => x < 0 ? 0 : x > 1 ? 1 : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
 const hs = (x, y) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) & 0xffffff) / 16777216; }, n2 = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let a = x - X, b = y - Y; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); return mix(mix(hs(X, Y), hs(X + 1, Y), a), mix(hs(X, Y + 1), hs(X + 1, Y + 1), a), b); }, fbm = (x, y, o) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * n2(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s / n; };
 const LIN = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 255; LIN[i] = x < .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }
 const B = new Float32Array(N * 8); let n = 0, g = 0;
 while (n < N && g++ < N * 60) { const u = rnd() * 1.7 - .35, w = rnd() * 1.2 - .1, o = 4 * ((((w + .1) / 1.2 * (H - 1)) | 0) * W + (((u + .35) / 1.7 * (W - 1)) | 0)), r0 = LIN[px[o]], g0 = LIN[px[o + 1]], b0 = LIN[px[o + 2]], L = .25 * r0 + .6 * g0 + .15 * b0, r = Math.hypot((u - .46) / .8, (w - .5) / .56), m = 1 - ss(.55, 1.05, r + .45 * (fbm(u * 5, w * 8, 3) - .5));
  if (rnd() > (Math.pow(L, .8) * 1.2 + .015) * m) continue; const k = 1 / (L + .05); B.set([u - .5, .5 - w, Math.pow(L, .6) * rnd(), .085 * (.6 + .9 * rnd()), r0 * k, g0 * k, b0 * k, .55 + .9 * rnd()], n * 8); n++; }
 return { B, n }; }`;
let wk = null; try { wk = new Worker(URL.createObjectURL(new Blob([GEN + ";onmessage=(e)=>{const d=e.data,r=gen(d.px,d.W,d.H,d.N,d.seed);postMessage({id:d.id,B:r.B,n:r.n},[r.B.buffer])}"], { type: "text/javascript" }))); } catch (_) { wk = null; }
const genLocal = new Function(GEN + ";return gen")();
let wid = 0; const wait = {}; if (wk) wk.onmessage = (e) => { const f = wait[e.data.id]; delete wait[e.data.id]; if (f) f(e.data); };
const grains = (px, W, H, N, seed) => new Promise((y) => { if (!wk) { y(genLocal(px, W, H, N, seed)); return; } const id = ++wid; wait[id] = y; wk.postMessage({ id, px, W, H, N, seed }); });
/* small: ImageData of the plate, a few hundred pixels across; big: a canvas of the plate for the picture itself; key: the screen's shape it was cut for */
me.plate = async (name, small, big, key) => { const s = SL[name], r = await grains(small.data, small.width, small.height, NDV, name === "carina" ? 20261217 : 4111);
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferSubData(gl.ARRAY_BUFFER, s.off * 32, r.B, 0, r.n * 8); s.n = r.n;
  gl.activeTexture(gl.TEXTURE0 + s.u); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, big); s.key = key; return r.n; };
me.picture = (name, big) => { const s = SL[name]; gl.activeTexture(gl.TEXTURE0 + s.u); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, big); };
me.has = (name, key) => SL[name].n > 0 && SL[name].key === key;
me.rect = (name, W, H) => rectOf(SL[name], W, H);

/* ---------- what is on screen at a moment: the film, or a hop from one picture to the other ---------- */
let MODE = { k: "film" };
/* the hop: the way down into the first picture played back, quicker, to the Milky Way; the eye drifts across; the way
   down into the other at the film's own pace. st: where the screen stood in the first picture (du, dv of its first
   view, and z, how much wider) */
const VA = (END - 8.3) / 2.2, HA = 2.2, H0 = HA - .3, AB = .8, VB = 1.2 / SLOW, HB = H0 + (END - 8.3) / VB + AB / 2;
me.HOP = HB;
me.hop = (a, b, st) => { MODE = { k: "hop", a: SL[a], b: SL[b], st: st || null }; };
me.film = () => { MODE = { k: "film" }; };
const soft = (x) => x <= 0 ? 0 : x < AB ? x * x / (2 * AB) : x - AB / 2;
function stAt(T, W, H) {
  if (MODE.k === "film") { const t = Math.min(T / SLOW, END), s = SL.carina; return { t, tu: t, q: camQ(t, W, H, s), dv: [[s, t]], hop: 0 }; }
  const h = Math.max(0, Math.min(T, HB)), A = MODE.a, B = MODE.b, sA = Math.max(8.3, END - (END - 8.3) * ss(0, 1, h / HA)), sB = Math.min(END, 8.3 + VB * soft(h - H0)), w = s5((h - (HA - .9)) / 1.4);
  const qa = camQ(sA, W, H, A), qb = camQ(sB, W, H, B), st = MODE.st;
  if (st) { const e = ss(10.4, END, sA), [rw, rh] = rectOf(A, W, H), x = st.du * rw, y = -st.dv * rh; qa.Tx += e * (U_[0] * x + V_[0] * y); qa.Tz += e * (U_[1] * x + V_[1] * y); qa.ld += e * Math.log(st.z); }
  const q = {}; for (const k of ["ld", "yaw", "el", "b", "a", "Tx", "Tz", "off"]) q[k] = mix(qa[k], qb[k], w);
  return { t: 14, tu: Math.max(sA, sB), q, dv: [[A, sA], [B, sB]], hop: 1 }; }
me.state = (T) => stAt(T, me.W, me.H);

function draw(T) { const W = me.W, H = me.H, P = me.P, S = stAt(T, W, H), t = S.t, tu = S.tu, ddt = me.dt * .06 * (S.hop ? 1 : SLOW), S0 = stAt(T - ddt, W, H), S1 = stAt(T + ddt, W, H);
  const c = camera(t, W, H, S.q, tu, S.hop), c0 = camera(S0.t, W, H, S0.q, S0.tu, S.hop), c1 = camera(S1.t, W, H, S1.q, S1.tu, S.hop), f = c.fo, sc = FS(W, H), wa = new Float32Array(48), wb = new Float32Array(24); f.w.forEach((w, i) => { wa.set([w[0], w[1], w[2], w[3]], i * 4); wb.set([w[4], w[5]], i * 2); });
  const ks = ss(Math.log(.12), Math.log(2.4), Math.log(c.d)), sunR = mix(.0085 * P.sunFar, .056 * P.sunWide, ks), pp = [], pc = [], pA = []; for (let i = 0; i < 8; i++) { const s = sz(i), q = f.pp[i]; pp.push(q[0], q[1], s, hgt(f, q[0], q[1]) + s * .95); pc.push(...PL[i][4], PL[i][5]); pA.push(pAng(i, t) % TAU, PL[i][0]); }
  const er = eR(), ma = 2.3 + .9 * t, mx = [f.pp[2][0] + er * 4.2 * Math.cos(ma), f.pp[2][1] + er * 4.2 * Math.sin(ma)], mr = er * .27 * P.moon, my = Math.max(pp[11] + er * .3, hgt(f, mx[0], mx[1]) + mr * 1.1);
  /* the iris opens in whichever picture has gone furthest past its start */
  let ir = null; for (const [s, g] of S.dv) if (g > 9.5 && (!ir || g > ir[1])) ir = [s, g]; const irs = ir ? (() => { const s = ir[0], q = s.diag / 142.84; return { irK: irisR(ir[1]) * q, irQ: q, irS: ir[1], irP: s.p, irR: rectOf(s, W, H), PL: s.u }; })() : { irK: 0, irQ: 1, irS: 0, irP: pC, irR: [1, 1], PL: 7 };
  const base = { t, tu, d: c.d, sc, W, H, F: c.F, sys: f.sys, gO: f.gO, gC: f.gC, gG: f.gG, dent: P.dent, nw: f.w.length, wA: wa, wB: wb, pp, pO, pC, GCc: GC, Ua: U_, Va: V_, co: c.o, cf: c.f, cr: c.r, cu: c.u, cx: c.cx, cy: c.cy, irK: irs.irK, irQ: irs.irQ, irS: irs.irS, irP: irs.irP, irR: irs.irR };
  gl.disable(gl.BLEND); quad(pS, FB[0], { ...base, cT: c.T, yaw: c.yaw, lnr: lnR(t), sunR, edge: P.edge, rim: RG * P.edge, wG: P.wG, beam: P.beam, trail: P.trail, grid: P.grid, gloss: P.gloss, light: P.light, foldk: P.fold, hue: P.hue, gal: P.gal, arms_: P.arms, core: P.core, dustk: P.dust, tint: P.tint, moonR: mr, moonP: [mx[0], my, mx[1]], ringk: 1, pc, pA, gT: 6, GSs: GS });
  gl.bindFramebuffer(gl.FRAMEBUFFER, FB[1].f); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(pP.p); gl.bindVertexArray(va);
  put(pP, { ...base, co0: c0.o, cf0: c0.f, cr0: c0.r, cu0: c0.u, co1: c1.o, cf1: c1.f, cr1: c1.r, cu1: c1.u, cy01: [c0.cy, c1.cy], S: 0, dt: me.dt, clk0: clk(t - me.dt * .06), clk1: clk(t + me.dt * .06), nb: P.nb, nS: P.nS, nW: P.nW, belt: P.belt, stars: P.stars, core: P.core, arms_: P.arms, tint: P.tint, edge: P.edge, dof: P.dof, space: P.space });
  [c.d < 520, c.d < 60 && c.d > .05, !S.hop && t > 4.5, false, c.d > 14 && tu < 11.2, (c.d > 180 && tu < 10.6) || c.d < 2.6].forEach((on, k) => { if (!on) return; const n = Math.round(CNT[k] * (k === 5 ? 1 : me.part)); gl.uniform1i(pP.u.K[0], k); gl.uniform1f(pP.u.N[0], n); gl.drawArrays(gl.POINTS, OFF[k], n); });
  for (const [s, g] of S.dv) { if (!s.n || g < 6.7) continue; const n = Math.round(s.n * me.part); put(pP, { K: 3, N: n, dvP: s.p, dvR: rectOf(s, W, H), dvS: g, dvI: s.diag / 142.84, dvL: S.hop ? .4 : 0 }); gl.drawArrays(gl.POINTS, s.off, n); }
  gl.disable(gl.BLEND); const q = FB[2], px = [1 / q.w, 1 / q.h]; quad(pD, FB[2], { A: 0, B: 1, px }); quad(pB, FB[3], { A: 2, px, dir: [1, 0], s: 3.2 * sc }); quad(pB, FB[4], { A: 3, px, dir: [0, 1], s: 3.2 * sc }); quad(pB, FB[3], { A: 2, px, dir: [1.6, 0], s: 10 * sc }); quad(pB, FB[5], { A: 3, px, dir: [0, 1.6], s: 10 * sc });
  quad(pF, null, { ...base, A: 0, B: 1, G1: 4, G2: 5, PL: irs.PL, seed: (T * 6.41) % 1 }); if (ov) { if (S.hop) { if (me._named) { ox.clearRect(0, 0, ov.width, ov.height); me._named = 0; } } else { names(T, t); me._named = 1; } } me.cam = c; }

/* ---------- names, as in the first opening ---------- */
const ox = ov && ov.getContext("2d");
const num = (l) => l < 9.95 ? l.toFixed(1) : (() => { const k = Math.pow(10, Math.floor(Math.log10(l)) - 1); return (Math.round(l / k) * k).toLocaleString("en-US"); })();
function names(T, t) { const W = me.ow || me.W, H = me.oh || me.H, s = FS(W, H), Wu = W / s, c = camera(t, W, H, camQ(t, W, H, SL.carina)), f = c.fo, pp = []; for (let i = 0; i < 8; i++) { const q = f.pp[i]; pp.push(q[0], q[1], sz(i), hgt(f, q[0], q[1]) + sz(i) * .95); } if (ov.width !== W || ov.height !== H) { ov.width = W; ov.height = H; } ox.clearRect(0, 0, W, H); ox.lineCap = "round"; ox.lineJoin = "round";
  /* the light that runs to each nebula: one clean arc, thin at the tail, round at the head */
  const RR = Math.exp(lnR(t)), lay = (x, z) => proj(c, [x, hgt(f, x, z, 1), z]);
  if (t > GO && me.P.beam > 0) for (const [p0, L, bow, arr, n] of [[pO, DO, -.24, TO, 0], [pC, DC, .2, TC, 1]]) { const hd = Math.min(RR, L), on = (n ? .34 + .66 * ss(TO - .3, TO + .6, t) : 1) * (1 - ss(arr + .1, arr + (n ? 1.0 : 2.4), t) * (n ? 1 : .80)) * (n ? 1 : 1 - ss(9.0, 9.8, t)) * Math.min(1, me.P.beam) * ss(GO, GO + .3, t); if (on < .01) continue; const pt = []; for (let i = 0; i <= 40; i++) { const al = hd * i / 40, b = bow * al * (1 - al / L), q = lay(p0[0] / L * al + b * p0[1] / L, p0[1] / L * al - b * p0[0] / L); if (q) pt.push(q); } if (pt.length < 9) continue; const h = pt[pt.length - 1], z = pt[0], w0 = 8.5 * s * Math.max(1, me.P.beam);
    const len = Math.hypot(h[0] - z[0], h[1] - z[1]); if (len < 3 * s) continue; const g = ox.createLinearGradient(z[0], z[1], h[0], h[1]); g.addColorStop(0, "rgba(214,232,255,0)"); g.addColorStop(.35, "rgba(214,232,255,.16)"); g.addColorStop(.8, "rgba(236,245,255,.62)"); g.addColorStop(1, "rgba(255,255,255,1)");
    const shape = (k) => { const A = [], B = [], m = pt.length - 1, wd_ = Math.min(w0, len * .10) * k; pt.forEach((p, i) => { const a = pt[Math.max(0, i - 1)], b = pt[Math.min(m, i + 1)], x = b[0] - a[0], y = b[1] - a[1], q = Math.hypot(x, y) || 1, w = wd_ * (.10 + .90 * Math.pow(i / m, 2.1)) / 2; A.push([p[0] - y / q * w, p[1] + x / q * w]); B.push([p[0] + y / q * w, p[1] - x / q * w]); }); ox.beginPath(); A.forEach((p, i) => i ? ox.lineTo(p[0], p[1]) : ox.moveTo(p[0], p[1])); ox.arc(h[0], h[1], wd_ / 2, 0, TAU); B.reverse().forEach((p) => ox.lineTo(p[0], p[1])); ox.closePath(); ox.fill(); };
    ox.fillStyle = g; ox.globalAlpha = on * .16; shape(3.6); ox.globalAlpha = on; shape(1); ox.globalAlpha = 1; }
  if (f.sys > 0) { const e = ss(10, 34, c.d) * (1 - ss(9.3, 10, t)), q = lay(0, 0); if (q && e > .01) { const k = Math.sin(c.el), ring = (r, w, a) => { ox.globalAlpha = a * e; ox.lineWidth = w * s; ox.beginPath(); ox.ellipse(q[0], q[1], r * s, r * s * k, 0, 0, TAU); ox.stroke(); }; ox.strokeStyle = "#e8f2ff"; ox.fillStyle = "#fff"; ox.globalAlpha = e; ox.beginPath(); ox.ellipse(q[0], q[1], 4.2 * s, 4.2 * s * Math.max(.75, k), 0, 0, TAU); ox.fill(); ring(13, 1.8, .9); const ph = (t / 1.5) % 1; ring(13 + 46 * eo(ph), 1.4, .5 * (1 - ph) * (1 - ph)); ox.globalAlpha = 1; } }
  if (!me.P.names) return; const FS_ = 36, LH = 43; ox.font = `500 ${FS_ * s}px "Neue Montreal", "Helvetica Neue", Helvetica, Arial, sans-serif`; ox.textBaseline = "alphabetic"; const wd = (x) => ox.measureText(x).width / s;
  const word = (x, X, Y, a, rise = 0) => { if (a <= .003 || rise > 1) return; ox.save(); ox.globalAlpha = a; if (rise > 0) { ox.beginPath(); ox.rect((X - 40) * s, (Y - 30) * s, (wd(x) + 80) * s, (LH * 1.02 + 30) * s); ox.clip(); } ox.shadowColor = "rgba(0,0,0,.7)"; ox.shadowBlur = 12 * s; ox.fillStyle = "#fafafa"; ox.fillText(x, X * s, (Y + 33 + rise * LH * 1.1) * s); ox.restore(); };
  const P = (x, z, y = 0) => { const q = proj(c, [x, hgt(f, x, z, 1) + y, z]); return q ? [q[0] / s, q[1] / s, q[2] / s] : [-999, -999, 1]; }, out = 1 - ss(9.8, 10.3, t), er = eR();
  const E = P(pp[8], pp[9], er * .95), S0 = P(0, 0), k = ss(6, 29, c.d), ex = mix(E[0], S0[0], k), ey = mix(E[1], S0[1], k), g = er * E[2] * (1 - k);
  if (t > .2 && t < 1.7) word("Earth", E[0] - wd("Earth") / 2, E[1] + g * 1.95 + 34, 1 - ss(1.25, 1.5, t), 1 - eo((t - .2) / 1)); if (t > 1.95) word("Earth", ex + Math.max(14, g * .8), ey - Math.max(50, g * .72 + 46), 1 - ss(9.45, 9.8, t), 1 - eo((t - 1.95) / .9));
  if (t > 2.7) word("Solar System", Wu / 2 - wd("Solar System") / 2, S0[1] - 1.22 * S0[2] * Math.sin(c.el) * .93 - 74, (1 - ss(4.35, 4.75, t)) * .92, 1 - eo((t - 2.7) / 1));
  const R = Math.exp(lnR(t)); for (const [n, p0, L, bow, t0, th, lim, name, far] of [[0, pO, DO, -.24, 4.75, TO, 1500, "Orion Nebula", "1,500 light-years"], [1, pC, DC, .2, 6.95, TC, 7500, "Carina Nebula", "7,500 light-years"]]) { if (t < t0) continue; const a = Math.min(R, L), b = bow * a * (1 - a / L), h = P(p0[0] / L * a + b * p0[1] / L, p0[1] / L * a - b * p0[0] / L), N = P(p0[0], p0[1]), q = eo((t - th) / .5), m = Math.max(wd(far), wd(name)), cs = t < th ? num(Math.min(lim, R * 37.5)) + " light-years" : far; let tx, ty, X0, Y0;
    if (!n) { const r = 26 * .36 * N[2] * me.P.nS; tx = N[0] - r * .55; ty = N[1] + r * .5 + 22; X0 = h[0] + 26; Y0 = h[1] + 16; } else { const r = 35 * N[2] * me.P.nS; tx = N[0] - r * .2; ty = N[1] + r * .62 + 26; X0 = h[0] + 26; Y0 = h[1] - 62; }
    let x = mix(X0, tx, ss(th - .05, th + .75, t)), y = mix(Y0, ty, ss(th - .05, th + .75, t)); x = Math.max(44, Math.min(x, Wu - 44 - m)); const al = ss(t0, t0 + .3, t) * out; word(cs, x, y + LH * q, al * (1 - .42 * q)); if (t >= th) word(name, x, y, al, 1 - eo((t - th - .2) / .8)); }
  if (me.P.mw && t > 7.2) { const q = P(GC[0] + 2.9 * KPC * Math.cos(rad(40)), GC[1] + 2.9 * KPC * Math.sin(rad(40))), G = P(GC[0], GC[1]); let x = Math.max(60, Math.min(G[0] + 60, Wu - 380)), y = Math.max(150, Math.min(G[1], q[1]) - 150); word("Milky Way", x, y, (1 - ss(9.0, 9.5, t)) * .92, 1 - eo((t - 7.2) / 1)); } }
me.draw = draw; me.gl = gl; return me;
};
