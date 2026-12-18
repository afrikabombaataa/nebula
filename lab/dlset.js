/* DL Set — the settings dial: rings inside one another, one ring for one level of the settings.
   The smallest ring is the top level, every next ring is the level under it, the biggest is the last choice.
   While a ring turns, its level runs as a list beside the dial, opposite the marks; the ring clicks from slot to slot under the finger and the list with it, line by line.
   Nothing lies behind it, neither under the marks nor under the words: plain ink on the picture, black or white by what is under it. A small hollow ring opens and closes it.
   It sits in the lower right corner of the screen and only a quarter of it is seen. It has no words of its own: the list comes up
   while a ring turns, then the other lines melt, the chosen one stays a moment and goes too.
   Keys while it has focus: left / right pick the ring, up / down turn it.

   const dial = DLSet({
     levels: () => [ { name: "Scene", vals: ["Road", "Cliff"], get: () => index, set: (i) => {}, lazy: 0, side: ["", "0.4"] } ],
        // from the smallest ring to the biggest; lazy: ms to wait for the ring to rest before set(); side: a second word after a line
     wait: () => true,                  // the change is still on its way: the chosen line stays until it is done
     begin(), end(),                    // a turn starts / has settled: undo snapshots, saving
     keep() , undo(),                   // the two small buttons
     can: () => ({ keep: true, undo: true }),
     lum: (rect) => 0..1,               // how light the picture is under a rectangle
     open(on), store: "key" });
   dial.refresh() after settings change elsewhere; dial.ink() after the picture changes. */
window.DLSet = (cfg) => {
"use strict";
const D = document, R = [60, 100, 140, 180], TL = [8, 9, 9, 10], RO = R[3], N = R.length, SZ = RO + 12;
/* how far a ring turns for one line: the same way for the finger on every ring; long rows of numbers go at half of it */
const STEP = [36, 20, 15, 12], SUB = [2, 2, 2, 2], FINE = 6, stepOf = (k, n) => (k === N - 1 && n > 16 ? FINE : STEP[k]);
const mk = (t, c, x) => { const e = D.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const st = mk("style"); st.textContent = `
#dls{position:fixed;z-index:60;width:44px;height:40px;padding:0;right:calc(4px + env(safe-area-inset-right,0px));top:calc(44px + env(safe-area-inset-top,0px));-webkit-tap-highlight-color:transparent}
#dls::after{content:"";position:absolute;left:50%;top:50%;width:9px;height:9px;translate:-50% -50%;border-radius:50%;border:1.3px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.22),inset 0 0 0 1px rgba(0,0,0,.18);transition:background .2s}
#dls[aria-pressed=true]::after{background:#fff}
#dll{position:fixed;right:0;bottom:0;width:${SZ}px;height:${SZ}px;z-index:58;display:none;touch-action:none;outline:0;border-radius:100% 0 0 0}
#dll.on{display:block}#dll,#dll *,#dlp{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
#dll svg{display:block;position:absolute;inset:0;width:100%;height:100%;overflow:hidden}
#dll .w{color:#fff}#dll .b{color:#000}#dll line{stroke:currentColor;stroke-width:.9}#dll line.s{stroke-width:.6;opacity:.75}
#dll .rg{transition:opacity .25s}#dll.ch .rg{opacity:.2}#dll .rg path{transition:translate .26s cubic-bezier(.2,.9,.3,1.6)}#dll .rg path.hit{translate:-4px 0;transition-duration:.03s}#dll.ch .rg.act{opacity:1}
#dll .bt{--k:#fff;position:absolute;right:8px;height:32px;padding:0 8px;font:500 13px/32px "DLN","Helvetica Neue",Helvetica,sans-serif;letter-spacing:0;text-transform:none;color:var(--k);opacity:.4}
#dll .kp{bottom:${SZ + 2}px}#dll .un{bottom:${SZ + 34}px}#dll .bt.can{opacity:1}
#dlp{position:fixed;right:${SZ + 10}px;bottom:0;width:0;height:0;z-index:58;pointer-events:none;opacity:0;transition:opacity .9s ease-in-out}#dlp.on{opacity:1;transition-duration:.2s}
#dlp .p{--k:#fff;position:absolute;right:0;bottom:0;white-space:nowrap;font:500 21px/1 "DLN","Helvetica Neue",Helvetica,sans-serif;letter-spacing:-.01em;color:var(--k);transition:color .3s;will-change:transform}
#dlp.done .p{transition:opacity .55s ease-in-out,color .3s}#dlp.done .p:not(.c){opacity:0!important}#dlp .p i{font-style:normal;opacity:.6;margin-left:.6em}
#dll:focus-visible{outline:1px solid currentColor;outline-offset:-2px}
@media(prefers-reduced-motion:reduce){#dll *,#dlp *,#dll,#dlp{transition:none!important}}`;
D.head.append(st);
const dot = mk("button"); dot.id = "dls"; dot.type = "button"; dot.setAttribute("aria-label", "Settings dial"); dot.setAttribute("aria-pressed", "false");
const dl = mk("div"); dl.id = "dll"; dl.tabIndex = 0; dl.setAttribute("role", "group"); dl.setAttribute("aria-label", "Settings dial");
const tick0 = (k, st0, sub) => { let t = ""; const n = Math.round(360 / st0) * sub, r1 = R[k]; for (let i = 0; i < n; i++) { const m = i % sub, r0 = r1 - TL[k] * (m ? .5 : 1), a = i * st0 / sub * Math.PI / 180, c = Math.cos(a), z = Math.sin(a); t += `<line${m ? ' class="s"' : ""} x1="${(c * r0).toFixed(2)}" y1="${(z * r0).toFixed(2)}" x2="${(c * r1).toFixed(2)}" y2="${(z * r1).toFixed(2)}"/>`; } return t; };
const face = R.map((r, k) => `<g class="rg"><g class="tn">${k === N - 1 ? `<g>${tick0(k, STEP[k], SUB[k])}</g><g>${tick0(k, FINE, 1)}</g>` : tick0(k, STEP[k], SUB[k])}</g><path d="M${r + 7} -2.6l-4.6 2.6l4.6 2.6z" fill="currentColor"/></g>`).join("");
const uid = "dl" + Math.random().toString(36).slice(2, 7);
dl.innerHTML = `<svg viewBox="${-SZ} ${-SZ} ${SZ} ${SZ}" aria-hidden="true"><defs><clipPath id="${uid}w"><path/></clipPath><clipPath id="${uid}b"><path/></clipPath></defs><g class="w" clip-path="url(#${uid}w)"><g transform="rotate(-135)">${face}</g></g><g class="b" clip-path="url(#${uid}b)"><g transform="rotate(-135)">${face}</g></g></svg><button type="button" class="bt un">Undo</button><button type="button" class="bt kp">Keep</button>`;
const dp = mk("div"), ls = mk("div"); dp.id = "dlp"; dp.setAttribute("aria-hidden", "true"); dp.append(ls); D.body.append(dl, dp, dot);
const kp = dl.querySelector(".kp"), un = dl.querySelector(".un"), CP = [...dl.querySelectorAll("clipPath path")];
const HALF = [".w", ".b"].map((c) => [...dl.querySelectorAll(c + " .rg")]), TN = HALF.map((h) => h.map((g) => g.querySelector(".tn"))), BIG = TN.map((t) => [...t[N - 1].children]);

/* ---------- the levels: a = where the finger wants the ring, v = where it is, both counted in lines ---------- */
let L = []; const Q = R.map(() => ({ a: 0, v: 0, n: 1, idx: 0, drag: false, free: true }));
const sync = (jump) => { L = cfg.levels(); Q.forEach((q, k) => { if (q.drag) return; q.n = L[k].vals.length; q.idx = clamp(L[k].get(), 0, q.n - 1); q.a = q.idx; q.free = true; if (jump) q.v = q.idx; }); };
const draw = () => { Q.forEach((q, k) => { const s = stepOf(k, q.n); const tr = `rotate(${(q.v * s).toFixed(2)})`; TN.forEach((t) => t[k].setAttribute("transform", tr)); if (k === N - 1 && draw.f !== s) { draw.f = s; BIG.forEach((b) => { b[0].style.display = s === FINE ? "none" : ""; b[1].style.display = s === FINE ? "" : "none"; }); } }); list(); };
let lz = 0, lazyF = null; const flush = () => { clearTimeout(lz); const f = lazyF; lazyF = null; if (f) { f(); sync(); } };
const hit = (k) => HALF.forEach((h) => { const p = h[k].querySelector("path"); p.classList.add("hit"); setTimeout(() => p.classList.remove("hit"), 45); });
const tick = () => { try { navigator.vibrate && navigator.vibrate(5); } catch (_) {} };
const pick = (k, i) => { const q = Q[k]; if (i === q.idx) return; q.idx = i; tick(); hit(k); const l = L[k]; if (l.lazy) { lazyF = () => l.set(i); clearTimeout(lz); lz = setTimeout(flush, l.lazy); } else { l.set(i); if (k < N - 1) sync(); } };

/* ---------- the list beside the dial ---------- */
let mode = -1, key = "", rows = [], dpT = 0; const ROW = 30, UP = 5.2, DN = 2.5, MID = Math.round(RO * Math.SQRT1_2) - 10;
function build() { const l = L[mode], k = [mode, l.name, l.vals.join("|"), (l.side || []).join("|")].join("~"); if (k === key) return; key = k; ls.textContent = ""; rows = l.vals.map((v, i) => { const e = mk("div", "p", v); if (l.side && l.side[i]) e.append(mk("i", "", l.side[i])); ls.append(e); return e; }); }
/* one column going up from the corner: the chosen line is solid, the rest melt into the picture */
function list() { if (mode < 0) return; build(); const c = Q[mode].v; rows.forEach((e, i) => { const d = i - c, n = Math.abs(d), see = d > 0 ? DN : UP; if (n > see) { if (e.style.visibility !== "hidden") e.style.visibility = "hidden"; return; }
    e.style.visibility = ""; e.style.transform = `translate3d(0,${(d * ROW - MID).toFixed(2)}px,0)`; e.style.opacity = (n < 1 ? 1 - .5 * n : Math.max(0, .5 * (1 - (n - 1) / (see - 1)))).toFixed(3); }); }
const act_ = (k) => HALF.forEach((h) => h.forEach((g, i) => g.classList.toggle("act", i === k)));
const show = (k) => { clearTimeout(dpT); if (k >= 0) { if (mode !== k) { mode = k; key = ""; } dp.classList.remove("done"); dp.classList.add("on"); dl.classList.add("ch"); act_(k); list(); ink(); return; }
  if (mode < 0) return; rows.forEach((e, i) => e.classList.toggle("c", i === Q[mode].idx)); dp.classList.add("done"); dl.classList.remove("ch"); act_(-1); const leave = () => { if (cfg.wait && cfg.wait()) { dpT = setTimeout(leave, 120); return; } dp.classList.remove("on"); dpT = setTimeout(() => { mode = -1; dp.classList.remove("done"); }, 950); }; dpT = setTimeout(leave, 1100); };

/* ---------- turning ---------- */
let raf = 0, lt = 0, busy = false, ikn = 0;
const start = () => { if (!busy) { busy = true; cfg.begin && cfg.begin(); } };
function loop() { if (raf) return; lt = performance.now(); const run = (now) => { const dt = Math.min(.05, (now - lt) / 1000); lt = now; let go = false;
    Q.forEach((q, k) => { if (!q.free) { while (q.a > q.idx + .55 && q.idx < q.n - 1) pick(k, q.idx + 1); while (q.a < q.idx - .55 && q.idx > 0) pick(k, q.idx - 1); }
      /* under the finger the ring gives a little and stays in its slot; past the middle it clicks into the next one */
      const to = q.drag ? q.idx + clamp(q.a - q.idx, -.6, .6) * .26 : q.free ? q.a : q.idx, d = to - q.v; if (!q.drag && Math.abs(d) < .004) { q.v = q.a = to; return; } q.v += d * (1 - Math.exp(-dt * (q.free ? 12 : 30))); go = true; });
    draw(); if (mode >= 0 && (ikn = (ikn + 1) % 8) === 0) ink(); if (go) { raf = requestAnimationFrame(run); return; } raf = 0; if (busy) { busy = false; flush(); cfg.end && cfg.end(); sync(); buttons(); draw(); if (Q.some((q) => Math.abs(q.a - q.v) > .004)) loop(); } show(-1); }; raf = requestAnimationFrame(run); }
const nudge = (k, d) => { start(); show(k); const q = Q[k]; q.free = false; q.a = clamp(Math.round(q.a) + d, 0, q.n - 1); loop(); };
const ctr = () => [innerWidth, innerHeight];
const ang = (e) => { const c = ctr(); return Math.atan2(e.clientY - c[1], e.clientX - c[0]) * 180 / Math.PI; };
const which = (r) => { for (let k = 0; k < N - 1; k++) if (r < (R[k] + R[k + 1]) / 2 - 3) return k; return N - 1; };
let on = false, act = -1, last = 0, foc = 0;
dl.addEventListener("touchstart", (e) => { if (!e.target.closest(".bt")) e.preventDefault(); }, { passive: false });
dl.addEventListener("contextmenu", (e) => e.preventDefault());
dl.addEventListener("pointerdown", (e) => { e.stopPropagation(); if (e.target.closest(".bt") || e.button > 0 || act >= 0) return; e.preventDefault(); const c = ctr(), r = Math.hypot(e.clientX - c[0], e.clientY - c[1]); try { dl.setPointerCapture(e.pointerId); } catch (_) {}
  if (r > RO + 14) return; if (r < 28) return;
  act = which(r); foc = act; start(); const q = Q[act]; q.drag = true; q.free = false; q.a = q.idx; last = ang(e); show(act); loop(); });
dl.addEventListener("pointermove", (e) => {   if (act < 0) return; const q = Q[act], g = ang(e); let d = g - last; if (d > 180) d -= 360; if (d < -180) d += 360; last = g; d = clamp(d, -40, 40) / stepOf(act, q.n); const m = q.n - 1; if (q.a + d < 0 || q.a + d > m) d *= .3;
  q.a = clamp(q.a + d, -.4, m + .4); });
const up = () => { if (act < 0) return; const q = Q[act]; q.drag = false; q.a = q.idx; act = -1; loop(); };
["pointerup", "pointercancel", "lostpointercapture"].forEach((t) => dl.addEventListener(t, up)); ["click", "mousedown"].forEach((t) => dl.addEventListener(t, (e) => e.stopPropagation()));
let wa = 0; dl.addEventListener("wheel", (e) => { e.preventDefault(); wa += e.deltaY || e.deltaX; if (Math.abs(wa) < 40) return; const c = ctr(), k = which(Math.hypot(e.clientX - c[0], e.clientY - c[1])); foc = k; nudge(k, wa > 0 ? 1 : -1); wa = 0; }, { passive: false });
dl.addEventListener("keydown", (e) => { const m = { ArrowUp: -1, ArrowDown: 1 }[e.key], s = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (!m && !s) return; if (e.target.closest(".bt")) return; e.preventDefault(); e.stopPropagation(); if (s) { foc = clamp(foc + s, 0, N - 1); show(foc); show(-1); } else nudge(foc, m); });

/* ---------- its place, its ink, its buttons ---------- */
function place() { clip = ""; draw(); }
/* every line takes its own ink, so it reads without anything behind it */
const ONE = new WeakMap(); const tint = (e, r) => { const l = cfg.lum(r); if (l == null) return; const was = ONE.get(e), dark = was ? l > .38 : l > .46; if (was === dark) return; ONE.set(e, dark); e.style.setProperty("--k", dark ? "#000" : "#fff"); };
const CE = 10, CN = Math.ceil(SZ / CE), cell = new Uint8Array(CN * CN); let clip = "";
/* the marks are drawn twice, in white and in black; each little square of the picture lets through the one that reads on it */
function cut() { const c = ctr(); let w = "", b = ""; for (let j = 0; j < CN; j++) for (let i = 0; i < CN; i++) { const x = -(i + 1) * CE, y = -(j + 1) * CE, l = cfg.lum({ left: c[0] + x, top: c[1] + y, width: CE, height: CE }), k = j * CN + i; if (l != null) cell[k] = cell[k] ? +(l > .38) : +(l > .46); const p = `M${x} ${y}h${CE}v${CE}h${-CE}z`; if (cell[k]) b += p; else w += p; }
  if (clip === w) return; clip = w; CP[0].setAttribute("d", w || "M0 0"); CP[1].setAttribute("d", b || "M0 0"); }
function ink() { if (!on || !cfg.lum) return; cut(); tint(kp, kp.getBoundingClientRect()); tint(un, un.getBoundingClientRect()); if (mode < 0) return; rows.forEach((e) => { if ( e.style.visibility !== "hidden") tint(e, e.getBoundingClientRect()); }); }
function buttons() { const c = cfg.can ? cfg.can() : {}; kp.classList.toggle("can", !!c.keep); un.classList.toggle("can", !!c.undo); kp.textContent = c.kept ? "Kept" : "Keep"; }
kp.onclick = () => { if (cfg.can && !cfg.can().keep) return; cfg.keep(); refresh(); }; un.onclick = () => { if (cfg.can && !cfg.can().undo) return; cfg.undo(); refresh(); };
function refresh() { if (busy || !on) return; sync(); key = ""; buttons(); draw(); loop(); }
function toggle(v) { v = v == null ? !on : v; if (v === on) return; on = v; dl.classList.toggle("on", on); dot.setAttribute("aria-pressed", String(on)); if (on) { sync(true); place(); buttons(); draw(); ink(); } else { flush(); clearTimeout(dpT); mode = -1; key = ""; dp.classList.remove("on", "done"); dl.classList.remove("ch"); act_(-1); } cfg.open && cfg.open(on); }
dot.addEventListener("click", (e) => { e.stopPropagation(); toggle(); });
addEventListener("resize", () => { if (on) { place(); ink(); } });
return { toggle, refresh, ink, isOn: () => on, state: () => Q.map((q) => [q.idx, +q.v.toFixed(2), q.n]) };
};
