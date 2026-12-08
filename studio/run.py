"""Studio: previews, stills and the Short, rendered from the full-resolution images.

Runs in GitHub Actions (studio.yml). Reads studio/job.json, writes into out/.
Camera: centre (cx, cy) and view width w, all as fractions of the image width
(cy as a fraction of the image height). Output width shows exactly w.
"""
import json
import math
import pathlib
import subprocess
import sys
import time

import pyvips

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from tiles import download, fetch  # noqa: E402

OUT = ROOT / "out"
WORK = ROOT / "work"
IMAGES = json.loads((ROOT / "images.json").read_text())
FONT_DIR = pathlib.Path("/usr/share/fonts/opentype/urw-base35")


# ---------- sources ----------

def previews(names):
    for name in names:
        src = WORK / f"_{name}_25.jpg"
        if not src.exists():
            download(IMAGES[name]["src"]["25"]["url"], src)
        img = pyvips.Image.new_from_file(str(src))
        img.thumbnail_image(2400).write_to_file(str(OUT / f"preview_{name}.jpg[Q=88]"))
        img.thumbnail_image(6000).write_to_file(str(OUT / f"site_{name}.jpg[Q=85]"))
        print(f"preview {name}: {img.width} x {img.height}", flush=True)


def pyramid(name):
    tif = WORK / f"{name}.tif"
    if tif.exists():
        return tif
    t0 = time.time()
    src = fetch(name, IMAGES[name]["src"]["100"], "100", WORK)
    img = pyvips.Image.new_from_file(str(src), access="sequential")
    if img.bands > 3:
        img = img.extract_band(0, n=3)
    img.tiffsave(str(tif), tile=True, tile_width=256, tile_height=256, pyramid=True,
                 compression="jpeg", Q=92, bigtiff=True)
    src.unlink()
    print(f"pyramid {name}: {tif.stat().st_size / 1e6:.0f} MB in {time.time() - t0:.0f}s", flush=True)
    return tif


class Source:
    def __init__(self, name):
        tif = pyramid(name)
        first = pyvips.Image.new_from_file(str(tif))
        n = first.get("n-pages") if first.get_typeof("n-pages") else 1
        self.levels = [pyvips.Image.new_from_file(str(tif), page=i, access="random") for i in range(n)]
        self.W, self.H = self.levels[0].width, self.levels[0].height
        self.bicubic = pyvips.Interpolate.new("bicubic")
        print(f"source {name}: {self.W} x {self.H}, {n} levels", flush=True)

    def frame(self, W, H, cx, cy, w, ss=2):
        """Render a W x H view. cx, w: fractions of width; cy: fraction of height."""
        vw = w * self.W                      # view width in source px
        s = W / vw                           # output px per source px
        sss = s * ss
        L = 0 if sss >= 1 else min(len(self.levels) - 1, math.floor(-math.log2(sss)))
        lev = self.levels[L]
        fx = lev.width / self.W
        k = sss / fx                         # supersampled px per level px
        x0 = (cx * self.W - vw / 2) * fx
        y0 = (cy * self.H - vw * H / W / 2) * fx
        img = lev.affine([k, 0, 0, k], oarea=[0, 0, W * ss, H * ss],
                         odx=-k * x0, ody=-k * y0,
                         interpolate=self.bicubic, extend="black")
        if ss > 1:
            img = img.shrink(ss, ss)
        return img.cast("uchar")


# ---------- camera ----------

def bezier(p1x, p1y, p2x, p2y):
    """CSS cubic-bezier easing."""
    def bx(t): return 3 * p1x * t * (1 - t) ** 2 + 3 * p2x * t * t * (1 - t) + t ** 3
    def by(t): return 3 * p1y * t * (1 - t) ** 2 + 3 * p2y * t * t * (1 - t) + t ** 3

    def ease(x):
        lo, hi = 0.0, 1.0
        for _ in range(40):
            mid = (lo + hi) / 2
            if bx(mid) < x:
                lo = mid
            else:
                hi = mid
        return by((lo + hi) / 2)
    return ease


def zoom_path(a, b, rho=1.3):
    """van Wijk & Nuij smooth zoom-and-pan between views a and b (cx, cy, w)."""
    ux0, uy0, w0 = a
    ux1, uy1, w1 = b
    dx, dy = ux1 - ux0, uy1 - uy0
    d2 = dx * dx + dy * dy
    if d2 < 1e-12:
        S = math.log(w1 / w0) / rho

        def at(t):
            return ux0, uy0, w0 * math.exp(rho * t * S)
        return at
    d1 = math.sqrt(d2)
    b0 = (w1 * w1 - w0 * w0 + rho ** 4 * d2) / (2 * w0 * rho ** 2 * d1)
    b1 = (w1 * w1 - w0 * w0 - rho ** 4 * d2) / (2 * w1 * rho ** 2 * d1)
    r0 = math.log(math.sqrt(b0 * b0 + 1) - b0)
    r1 = math.log(math.sqrt(b1 * b1 + 1) - b1)
    S = (r1 - r0) / rho

    def at(t):
        s = t * S
        c = math.cosh(r0)
        u = w0 / (rho ** 2 * d1) * (c * math.tanh(rho * s + r0) - math.sinh(r0))
        return ux0 + u * dx, uy0 + u * dy, w0 * c / math.cosh(rho * s + r0)
    return at


def camera(shots, start, aspect):
    """Turn shots into a function time -> (cx, cy, w). cy is converted to width units."""
    segs, t, cur = [], 0.0, (start["cx"], start["cy"] * aspect, start["w"])
    for sh in shots:
        to = sh["to"]
        nxt = (to["cx"], to["cy"] * aspect, to["w"])
        if sh.get("type") == "drift":
            a, b = cur, nxt

            def path(u, a=a, b=b):
                return (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u,
                        a[2] * (b[2] / a[2]) ** u)
            ease = lambda u: u  # noqa: E731
        else:
            path = zoom_path(cur, nxt, sh.get("rho", 1.3))
            ease = bezier(*sh.get("ease", [0.45, 0, 0.15, 1]))
        segs.append((t, sh["dur"], path, ease))
        t += sh["dur"]
        cur = nxt

    def at(time_s):
        for t0, dur, path, ease in segs:
            if time_s <= t0 + dur:
                cx, cyw, w = path(ease(min(1.0, max(0.0, (time_s - t0) / dur))))
                return cx, cyw / aspect, w
        cx, cyw, w = segs[-1][2](1.0)
        return cx, cyw / aspect, w
    return at, t


# ---------- end card ----------

def endcard(spec, W, H):
    """Text stacked from y; each line: [text, size, [r, g, b], gap_before]."""
    from PIL import Image, ImageDraw, ImageFont
    img = Image.new("RGB", (W, H), (5, 5, 5))
    d = ImageDraw.Draw(img)
    x, y = spec.get("x", 72), spec.get("y", int(H * 0.36))
    for text, size, col, gap in spec["lines"]:
        f = font(size)
        y += gap
        d.text((x, y), text, font=f, fill=tuple(col))
        y += int(size * 1.02)
    return img


# ---------- jobs ----------

def stills(items):
    for it in items:
        src = Source(it["image"])
        W, H = it.get("size", [1080, 1920])
        src.frame(W, H, it["cx"], it["cy"], it["w"]).write_to_file(str(OUT / f"{it['out']}[Q=90]"))
        print("still", it["out"], flush=True)


def render(spec):
    W, H, fps = spec["W"], spec["H"], spec.get("fps", 30)
    src = Source(spec["image"])
    aspect = src.H / src.W
    at, total = camera(spec["shots"], spec["start"], aspect)
    fade = spec.get("fade", [total - 1.0, total])
    card_dur = spec.get("endcard_dur", 0)
    card = None
    if card_dur:
        card = pyvips.Image.new_from_memory(
            endcard(spec["endcard"], W, H).tobytes(), W, H, 3, "uchar")
        card.write_to_file(str(OUT / "endcard.png"))
    if spec.get("contact"):
        for t in spec["contact"]:
            cx, cy, w = at(t)
            src.frame(W, H, cx, cy, w).write_to_file(str(OUT / f"t{t:05.1f}.jpg[Q=88]"))
    if spec.get("stills_only"):
        return

    tmp = OUT / f"_{spec['out']}"
    ff = subprocess.Popen([
        "ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(fps), "-i", "-",
        "-c:v", "libx264", "-crf", "16", "-preset", "veryfast", "-pix_fmt", "yuv420p",
        "-movflags", "+faststart", "-f", "mp4", str(tmp)], stdin=subprocess.PIPE)
    n = int(round(total * fps))
    t0 = time.time()
    for i in range(n):
        t = i / fps
        cx, cy, w = at(t)
        fr = src.frame(W, H, cx, cy, w)
        if t > fade[0]:
            a = max(0.0, 1 - (t - fade[0]) / (fade[1] - fade[0]))
            fr = (fr * a).cast("uchar")
        ff.stdin.write(fr.write_to_memory())
        if i % 60 == 0:
            print(f"frame {i}/{n}  {time.time() - t0:.0f}s", flush=True)
    if card is not None:
        nin = int(spec.get("endcard_fade", 0.8) * fps)
        for i in range(int(card_dur * fps)):
            a = min(1.0, i / nin) if nin else 1.0
            ff.stdin.write((card * a).cast("uchar").write_to_memory())
    ff.stdin.close()
    if ff.wait() != 0:
        raise SystemExit("ffmpeg failed")
    tmp.rename(OUT / spec["out"])
    print(f"done {spec['out']} in {time.time() - t0:.0f}s", flush=True)


def main():
    OUT.mkdir(exist_ok=True)
    WORK.mkdir(exist_ok=True)
    job = json.loads((ROOT / "studio" / "job.json").read_text())
    if job.get("previews"):
        previews(job["previews"])
    if job.get("stills"):
        stills(job["stills"])
    if job.get("probe"):
        probe(job["probe"])
    if job.get("render"):
        render(job["render"])
    if job.get("film"):
        film(job["film"])
    (OUT / "job.json").write_text(json.dumps(job, indent=2))



# ---------- film: scenes with captions, kept inside the clean part of the mosaic ----------

def font(size):
    from PIL import ImageFont
    for p in (FONT_DIR / "NimbusSans-Regular.otf",
              pathlib.Path("/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf")):
        if p.exists():
            return ImageFont.truetype(str(p), size)
    raise SystemExit("no font")


def wrap(text, f, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        test = (cur + " " + w).strip()
        if f.getlength(test) <= maxw or not cur:
            cur = test
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def caption_layers(cap, st):
    """Each line as (rgba array, x, y): text with a soft dark halo for legibility."""
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter
    out, y = [], st["y"]
    blocks = [(cap.get("big"), st["big"], st["ink"], 1.06)]
    if cap.get("small"):
        blocks.append((cap["small"], st["small"], st["ash"], 1.28))
    for bi, (text, size, col, lh) in enumerate(blocks):
        if not text:
            continue
        if bi == 1:
            y += st["gap"]
        f = font(size)
        for line in wrap(text, f, st["maxw"]):
            pad = 40
            w = int(f.getlength(line)) + 2 * pad
            h = int(size * 1.35) + 2 * pad
            mask = Image.new("L", (w, h), 0)
            ImageDraw.Draw(mask).text((pad, pad), line, font=f, fill=255)
            halo = mask.filter(ImageFilter.GaussianBlur(st.get("halo", 16)))
            m = np.asarray(mask, np.float32) / 255
            hl = np.asarray(halo, np.float32) / 255 * st.get("halo_alpha", .5)
            a = np.clip(m + hl * (1 - m), 0, 1)
            rgb = np.zeros((h, w, 3), np.float32)
            rgb[:] = np.array(col, np.float32) * (m / np.maximum(a, 1e-4))[..., None]
            out.append((np.dstack([rgb, a]), st["x"] - pad, y - pad))
            y += int(size * lh)
    return out


def ease_out(p):
    return 1 - (1 - p) ** 4


def film(spec):
    import numpy as np
    W, H, fps = spec["W"], spec["H"], spec.get("fps", 30)
    st = spec["captions"]
    scrim = np.zeros((H, 1, 1), np.float32)
    sh = st.get("scrim_h", 1000)
    yy = np.arange(sh, dtype=np.float32) / sh
    scrim[:sh, 0, 0] = st.get("scrim", .45) * (1 - yy) ** 1.6
    parts = []
    contact = spec.get("contact", [])

    for si, sc in enumerate(spec["scenes"]):
        caps = [(c, caption_layers(c, st)) for c in sc.get("captions", [])]
        if "card" in sc:
            card = np.asarray(endcard(sc["card"], W, H), np.float32)
            dur = sc["dur"]
            def base(t, card=card):
                return card.copy()
            fade_in, fade_out = sc.get("fade_in", .8), 0
        else:
            src = Source(sc["image"])
            aspect = src.H / src.W
            at, dur = camera(sc["shots"], sc["start"], aspect)
            x0, y0, x1, y1 = sc["safe"]

            def base(t, src=src, at=at, aspect=aspect, x0=x0, y0=y0, x1=x1, y1=y1):
                cx, cy, w = at(t)
                w = min(w, x1 - x0, (y1 - y0) * aspect * W / H)
                hf = w * H / W / aspect
                cx = min(max(cx, x0 + w / 2), x1 - w / 2)
                cy = min(max(cy, y0 + hf / 2), y1 - hf / 2)
                fr = src.frame(W, H, cx, cy, w)
                return np.ndarray(buffer=fr.write_to_memory(), dtype=np.uint8,
                                  shape=[H, W, 3]).astype(np.float32)
            fade_in, fade_out = sc.get("fade_in", 0), sc.get("fade_out", 0)

        def compose(t):
            img = base(t)
            draws, vis = [], 0.0
            for c, layers in caps:
                t0, t1 = c["t"]
                if t < t0 - .05 or t > t1 + .05:
                    continue
                out_k = 1 - min(1, max(0, (t - (t1 - .4)) / .4))
                for li, (lay, lx, ly) in enumerate(layers):
                    p = min(1, max(0, (t - t0 - li * .1) / .8))
                    e = ease_out(p) * out_k
                    if e > 0:
                        vis = max(vis, e)
                        draws.append((lay, lx, ly + int(round((1 - ease_out(p)) * 34)), e))
            if vis > 0:
                img *= 1 - scrim * vis
            for lay, xA, yA, e in draws:
                hh, ww = lay.shape[:2]
                ya, yb = max(0, yA), min(H, yA + hh)
                xa, xb = max(0, xA), min(W, xA + ww)
                if yb <= ya or xb <= xa:
                    continue
                sub = lay[ya - yA:yb - yA, xa - xA:xb - xA]
                a = sub[..., 3:4] * e
                img[ya:yb, xa:xb] = img[ya:yb, xa:xb] * (1 - a) + sub[..., :3] * a
            k = 1.0
            if fade_in and t < fade_in:
                k = min(k, t / fade_in)
            if fade_out and t > dur - fade_out:
                k = min(k, max(0, (dur - t) / fade_out))
            if k < 1:
                img *= k
            return np.clip(img, 0, 255).astype(np.uint8)

        for (ci, ct) in contact:
            if ci == si:
                pyvips.Image.new_from_memory(compose(ct).tobytes(), W, H, 3, "uchar") \
                    .write_to_file(str(OUT / f"s{si}_t{ct:05.1f}.jpg[Q=88]"))
        if spec.get("stills_only"):
            continue

        tmp, fin = OUT / f"_scene{si}.tmp.mp4", OUT / f"_scene{si}.mp4"
        ff = subprocess.Popen([
            "ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
            "-s", f"{W}x{H}", "-r", str(fps), "-i", "-",
            "-c:v", "libx264", "-crf", "16", "-preset", "veryfast", "-pix_fmt", "yuv420p",
            "-r", str(fps), str(tmp)], stdin=subprocess.PIPE)
        n, t0 = int(round(dur * fps)), time.time()
        for i in range(n):
            ff.stdin.write(compose(i / fps).tobytes())
            if i % 90 == 0:
                print(f"scene {si}: frame {i}/{n}  {time.time() - t0:.0f}s", flush=True)
        ff.stdin.close()
        if ff.wait() != 0:
            raise SystemExit("ffmpeg failed")
        tmp.rename(fin)
        parts.append(fin)

    if parts:
        lst = OUT / "_parts.txt"
        lst.write_text("".join(f"file '{p.name}'\n" for p in parts))
        tmp = OUT / f"_{spec['out']}"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0",
                        "-i", str(lst), "-c", "copy", "-movflags", "+faststart", str(tmp)], check=True)
        tmp.rename(OUT / spec["out"])
        for p in parts:
            p.unlink()
        lst.unlink()
        print("film done:", spec["out"], flush=True)


def probe(names):
    lines = []
    for name in names:
        url = IMAGES[name]["src"]["100"].get("fallback")
        if not url:
            continue
        dest = WORK / f"_{name}_probe.tif"
        download(url, dest)
        im = pyvips.Image.new_from_file(str(dest))
        jpg = IMAGES[name]["src"]["100"]["size"]
        line = (f"{name}: print TIF {im.width} x {im.height}, {im.bands} bands, {im.format}, "
                f"{dest.stat().st_size / 1e9:.2f} GB; 100% JPEG used for tiles {jpg[0]} x {jpg[1]}")
        print(line, flush=True)
        lines.append(line)
        dest.unlink()
    (OUT / "probe.txt").write_text("\n".join(lines) + "\n")


if __name__ == "__main__":
    main()
