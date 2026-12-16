"""Builds the Short's preloader from the site's own: studio/stage.html carries a copy of the site's PMAP and INTRO,
driven by the film's clock (draw(t), t in film seconds) instead of the browser's, its names animated by that clock too.
Run: python3 scripts/stage_intro.py /path/to/site/index.html"""
import re, sys
from pathlib import Path

site = Path(sys.argv[1]).read_text()
stage_p = Path(__file__).resolve().parent.parent / 'studio' / 'stage.html'
stage = stage_p.read_text()

def one(s, a, b):
    assert s.count(a) == 1, (s.count(a), a[:80])
    return s.replace(a, b)

pmap = re.search(r'(window\.PMAP = \(\(\) => \{.*?\n\}\)\(\);)', site, re.S).group(1).replace('window.PMAP = ', 'const PMAP = ', 1)
intro = re.search(r'(window\.INTRO = \(\(\) => \{.*?\n\}\)\(\);)', site, re.S).group(1)
head = intro[:intro.index('  api.open = true;\n') + len('  api.open = true;\n')]
js = """// made afresh whenever the film's clock goes back (the stills are photographed before the film), so no state carries over
const makeIntro = () => {
  const el = $('intro'); el.classList.remove('out'); el.style.display = '';
  el.querySelectorAll('.ptag').forEach((g) => { g.classList.remove('on', 'cnt', 'named', 'snap'); g._s = null; g.style.opacity = ''; });
  const TEMPO = 0.75, DIVE = 1;   // the site's own paces
  let ok = true, NOW = 0;
  const go = () => {};
""" + intro[len(head):]
js = one(js, "  const OPEN = location.hash.slice(1) === 'orion' ? N1 : N;", "  const OPEN = N;")
js = js.replace('performance.now()', 'NOW')
js = one(js, "  el.addEventListener('pointerdown', () => { skip = true; });\n", "")
js = one(js, "  size(); addEventListener('resize', size);", "  size();")
js = one(js, "el.remove(); removeEventListener('resize', size); return;", "el.style.display = 'none'; return;")
js = one(js, "    if (diveAt === null && ok && (t >= T.hold || skip)) { diveAt = t; diveNow = now; from = plan(t);",
         "    el.style.display = '';\n    // the film's clock: the screen opens exactly on time\n    if (diveAt === null && t >= T.hold) { diveAt = T.hold; diveNow = T.hold / TEMPO * 1000; from = plan(T.hold);")
js = one(js, "    requestAnimationFrame(frame);\n  }\n  requestAnimationFrame(frame);\n  return api;\n})();",
"""  }
  // the names, as the site's CSS moves them, but by the film's clock: each class is timed from the frame it appears in
  const tags = [tE, tN1, tN, tS];
  let tOut = null;
  function watch(t) {
    if (el.classList.contains('out')) { if (tOut === null) tOut = t; } else tOut = null;
    for (const g of tags) {
      const s = g._s || (g._s = {});
      for (const c of ['on', 'cnt', 'named']) { const has = g.classList.contains(c); if (has && s[c] == null) s[c] = t; if (!has) s[c] = null; }
      const nt = g.classList.contains('nt');
      g.querySelectorAll('i').forEach((i, n) => {
        const k = s.on == null ? 0 : EASE(prog(t, s.on + (nt ? 0.15 : 0) + n * 0.07, 1));
        i.style.transform = `translateY(${(110 * (1 - k)).toFixed(2)}%)`;
      });
      const ct = g.querySelector('.ct');
      if (ct) {
        const t0 = Math.min(s.cnt ?? 1e9, s.named ?? 1e9), a = t0 < 1e9 ? EASE(prog(t, t0, 0.3)) : 0, kn = s.named == null ? 0 : EASE(prog(t, s.named, 0.8));
        ct.style.opacity = a.toFixed(3); ct.style.transform = `translateY(${(1.25 * kn).toFixed(3)}em)`;
        ct.style.color = `rgba(255, 255, 255, ${(1 - 0.5 * kn).toFixed(3)})`;
      }
    }
    tE.style.opacity = tOut === null ? '' : (1 - prog(t, tOut, 0.35)).toFixed(3);   // Earth's name goes as the screen opens
  }
  return { draw(t) { NOW = t * 1000; frame(); watch(t); }, hold: T.hold / TEMPO };
};
let INTRO = makeIntro(), introT = -1;""")

a = stage.index('// ===== Frank Drake'); b = stage.index('\n', stage.index('})();', a)) + 1
stage = stage[:a] + "// ===== Frank Drake's pulsar map: the site's own code (index.html, PMAP), unchanged =====\n" + pmap + "\n" + stage[b:]
a = stage.index('// ===== the preloader:'); b = stage.index('// ===== the dial', a)
stage = stage[:a] + "// ===== the preloader: the site's INTRO (made by scripts/stage_intro.py), driven by the film's clock =====\n" + js + "\n\n" + stage[b:]
stage_p.write_text(stage)
print('stage: preloader', len(js), 'chars; opens at', 'T.hold / TEMPO')
