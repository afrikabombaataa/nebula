# Nebula

Zoomable first images from NASA's Nancy Grace Roman Space Telescope (Orion, Carina).
Images: NASA, STScI, Caltech/IPAC.

The page loads only the tiles that are on screen, so a multi-gigapixel image opens on a phone.

## How it builds

GitHub Actions (`.github/workflows/site.yml`) downloads the images from science.nasa.gov,
cuts them into Deep Zoom tiles with libvips and publishes the site to GitHub Pages.

- No secrets: 50% resolution (default), tiles live on GitHub Pages (1 GB limit).
- With R2 secrets: full resolution, tiles live in Cloudflare R2.

## Full resolution via Cloudflare R2

Secrets (Settings → Secrets and variables → Actions → Secrets):
`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`

Variables (same page → Variables):
`R2_PUBLIC_URL` (public bucket URL), `RES` = `100`, optional `R2_BUCKET` (default `nebula-tiles`)

Then Actions → Site → Run workflow.
