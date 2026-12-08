"""Download NASA images and cut them into a Deep Zoom tile pyramid.

Usage:
  python scripts/tiles.py RES OUTDIR [--url BASE] [--src NAME=PATH] [--only NAME]

RES     25, 50 or 100 (percent of full resolution, see images.json)
OUTDIR  where NAME_files/ folders and tiles.json are written
--url   base URL the page will load tiles from (default: tiles/)
--src   use a local file instead of downloading (for tests)
--only  process one image only; tiles.json is merged, not replaced
"""
import argparse
import json
import pathlib
import shutil
import time
import urllib.request

import pyvips

ROOT = pathlib.Path(__file__).resolve().parent.parent
TILE = 510      # 510 + 1px overlap on each side = 512px files
OVERLAP = 1
QUALITY = 82
UA = "Mozilla/5.0 (nebula tiles; github.com/afrikabombaataa/nebula)"


def download(url, dest):
    for attempt in range(1, 6):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=120) as r, open(dest, "wb") as f:
                shutil.copyfileobj(r, f, length=8 * 1024 * 1024)
            return
        except Exception as e:  # network hiccups on multi-GB files
            print(f"  download attempt {attempt} failed: {e}", flush=True)
            time.sleep(10 * attempt)
    raise SystemExit(f"could not download {url}")


def fetch(name, spec, res, out):
    """Download the source file; fall back to the TIF if the JPEG is not full size."""
    src = out / f"_{name}.src"
    t0 = time.time()
    print(f"{name}: downloading {res}%", flush=True)
    download(spec["url"], src)
    print(f"  {src.stat().st_size / 1e6:.0f} MB in {time.time() - t0:.0f}s", flush=True)
    want = spec.get("size")
    head = pyvips.Image.new_from_file(str(src))
    got = [head.width, head.height]
    del head
    if want and got != want:
        print(f"  size is {got[0]} x {got[1]}, expected {want[0]} x {want[1]}", flush=True)
        if spec.get("fallback"):
            print(f"{name}: downloading the full-resolution TIF instead", flush=True)
            src.unlink()
            download(spec["fallback"], src)
            print(f"  {src.stat().st_size / 1e6:.0f} MB in {time.time() - t0:.0f}s", flush=True)
    return src


def to_srgb8(img):
    """Print TIFs can be 16-bit, CMYK or carry alpha; tiles need 8-bit sRGB."""
    if img.interpretation == "cmyk":
        img = img.icc_transform("srgb", embedded=True, input_profile="cmyk")
    if img.hasalpha():
        img = img.flatten(background=[0, 0, 0])
    if img.bands == 1:
        img = img.colourspace("b-w")
    if img.interpretation not in ("srgb", "b-w") or img.format != "uchar":
        img = img.colourspace("srgb")
    if img.format != "uchar":
        img = img.cast("uchar")
    return img


def main():
    p = argparse.ArgumentParser()
    p.add_argument("res", choices=["25", "50", "100"])
    p.add_argument("outdir")
    p.add_argument("--url", default="tiles/")
    p.add_argument("--src", action="append", default=[])
    p.add_argument("--only")
    a = p.parse_args()

    images = json.loads((ROOT / "images.json").read_text())
    local = dict(s.split("=", 1) for s in a.src)
    out = pathlib.Path(a.outdir)
    out.mkdir(parents=True, exist_ok=True)
    base = a.url if a.url.endswith("/") else a.url + "/"
    manifest_path = out / "tiles.json"
    manifest = json.loads(manifest_path.read_text()) if a.only and manifest_path.exists() else {}

    for name, info in images.items():
        if a.only and name != a.only:
            continue
        src = pathlib.Path(local[name]) if name in local else fetch(name, info["src"][a.res], a.res, out)

        img = to_srgb8(pyvips.Image.new_from_file(str(src), access="sequential"))
        print(f"{name}: {img.width} x {img.height}, cutting", flush=True)
        t1 = time.time()
        img.dzsave(str(out / name), tile_size=TILE, overlap=OVERLAP,
                   suffix=f".jpg[Q={QUALITY},strip]")
        (out / f"{name}.dzi").unlink(missing_ok=True)  # the page uses tiles.json instead
        (out / f"{name}_files" / "vips-properties.xml").unlink(missing_ok=True)
        files = sum(1 for _ in (out / f"{name}_files").rglob("*.jpg"))
        size = sum(f.stat().st_size for f in (out / f"{name}_files").rglob("*.jpg"))
        print(f"  {files} tiles, {size / 1e6:.0f} MB in {time.time() - t1:.0f}s", flush=True)
        if name not in local:
            src.unlink()

        manifest[name] = {
            "title": info["title"],
            "url": f"{base}{name}_files/",
            "width": img.width,
            "height": img.height,
            "tileSize": TILE,
            "overlap": OVERLAP,
            "format": "jpg",
        }

    ordered = {n: manifest[n] for n in images if n in manifest}
    manifest_path.write_text(json.dumps(ordered, indent=2))


if __name__ == "__main__":
    main()
