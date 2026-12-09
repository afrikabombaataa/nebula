# Orion and Carina at full resolution

![Orion Nebula seen by NASA's Roman Space Telescope](assets/preview.jpg)

**[Open the zoomable images](https://nebula.vessel7.com/)** (the GitHub Pages address sends you there too)

The first images from NASA's Nancy Grace Roman Space Telescope are too big for any screen.
Orion is 55,320 × 57,844 pixels, Carina 45,680 × 28,406. This page loads only the part
you are looking at, so both open on a phone.

Images: NASA, STScI, Caltech/IPAC. Released December 7, 2026.

## How it works

- GitHub Actions (`.github/workflows/site.yml`) downloads the 100% files from science.nasa.gov
  and cuts them into a Deep Zoom pyramid with libvips: 23,421 tiles, 631 MB.
- [OpenSeadragon](https://openseadragon.github.io) shows the tiles. Only the visible ones load.
- The `studio` branch renders the vertical video from the same files.

## Run it yourself

```
pip install "pyvips[binary]"
python scripts/tiles.py 100 build      # or 25 / 50 for a lighter test
```

Then serve `index.html`, `assets/` and `build/` (as `tiles/`) from one folder.

## More traffic than GitHub Pages allows

GitHub Pages has a soft limit of 100 GB of traffic a month. The workflow can put the tiles
into Cloudflare R2 instead (no traffic fees). Add the secrets `R2_ACCOUNT_ID`,
`R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and the variable `R2_PUBLIC_URL`, then run the
Site workflow again.
