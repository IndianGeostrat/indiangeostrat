# Indian Geostrat — Free Domain, Structure & Unlimited Daily Publishing Guide

## 1. Free Domain & Hosting Options (All \$0/month)

1. **Already Live (Free HTTPS):**
   - `https://indiangeostrat.github.io/indiangeostrat/` (GitHub Pages on your public repo `IndianGeostrat/indiangeostrat`).
   - Public GitHub repos get **unlimited free GitHub Actions minutes**, so updating your newspaper every day costs nothing.
   - Tip: In your repo's `.github/workflows/`, you currently have both `jekyll-gh-pages.yml` and `static.yml`. Since `.nojekyll` is now included, keep only `static.yml` (delete `jekyll-gh-pages.yml`) so deploys are fast and never conflict.

2. **Cloudflare Pages Backup / Alternate Free Domain:**
   - Drag and drop this folder in **Cloudflare Dashboard → Workers & Pages → Create → Pages → Upload assets** to get a free `https://indiangeostrat.pages.dev` URL with **unlimited bandwidth**.

3. **Attach a Free Custom Domain (Optional):**
   - You already use `geostratai.dpdns.org` (DigitalPlat). Register a free domain such as `indiangeostrat.dpdns.org` (or `eu.org` / working `work.gd` — note `indiangeostrat.work.gd` is currently timing out).
   - **On GitHub Pages:** Rename `CNAME.example` to `CNAME`, put your domain name on line 1, add a DNS `CNAME` record pointing to `indiangeostrat.github.io`, and enable *Enforce HTTPS* in repo Settings → Pages.
   - **On Cloudflare Pages:** Add the domain under *Custom domains* — HTTPS is configured automatically.
   - Then update **Canonical URL** inside `publish.html → 3. Daily Banner & Site Settings`.

---

## 2. How to Edit & Publish Daily (Unlimited, Zero Cost)

Upload these new/updated files from `c:\Web\Newspaper\New folder` into your `IndianGeostrat/indiangeostrat` repository (drag & drop in GitHub → **Add file → Upload files**):
- `index.html` (upgraded: reads `editions.json`, per-language PDF picker, daily headline/ticker, permanent `?edition=today` & `?date=YYYY-MM-DD` links, midnight IST auto-refresh, remote Christmas theme toggle, SEO/Open Graph tags)
- `publish.html` (new: Daily Publisher Studio CMS)
- `editions.json` (new: clean editable database with all 23 existing seed links preserved)
- `Code.gs` (updated: pre-filled with your Drive folder ID `1U1QpLOE2BYQ7E00MIEyGSkva1Z5CxGCc` + individual language detection)
- `manifest.webmanifest`, `robots.txt`, `sitemap.xml`, `404.html`, `.nojekyll`, `CNAME.example`
- `newsroom/index.html` (fixed relative favicon path & added Home link)

### Method A — 1-Click Publish from Phone or PC (`publish.html`)
1. Open `https://indiangeostrat.github.io/indiangeostrat/publish.html` (or open `publish.html` locally).
2. Create a free Fine-Grained GitHub Token once:
   - GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**
   - **Repository access:** Only `IndianGeostrat/indiangeostrat`
   - **Permissions:** Repository → **Contents → Read and write**
3. Paste the token in `publish.html → 4. Publish Live (Free)` (it stays **only** in your own browser, never on the website).
4. Every morning: paste today's Google Drive / PDF link (or separate ENG / HIN / BEN links), optional title/notes/ticker message → click **Save & Go Publish Live** → **Publish Live to Website Now**.
   - Live in ~30–60 seconds!
   - GitHub API allows **5,000 requests/hour** (effectively unlimited daily publishing).

### Method B — Zero-Click Google Drive Auto-Sync (`Code.gs`)
1. Open [script.google.com](https://script.google.com) → **New Project** → paste `Code.gs`.
   - `ROOT_FOLDER_ID` is already set to `1U1QpLOE2BYQ7E00MIEyGSkva1Z5CxGCc`.
2. **Deploy → New deployment → Web app** (*Execute as:* **Me**, *Who has access:* **Anyone**).
3. Copy the `/exec` URL and paste it into `publish.html → 3. Daily Banner & Site Settings → Google Apps Script Auto-Sync URL`, then publish `editions.json`.
4. Every dated folder/PDF you drop into Google Drive appears on the website automatically!

### Method C — Zero-Token Manual JSON Export
1. Edit visually in `publish.html`.
2. Click **Download `editions.json`** and upload it directly on GitHub or Cloudflare Pages.

---

## 3. Permanent Daily Links to Share
- **Always Today's Edition:** `https://indiangeostrat.github.io/indiangeostrat/?edition=today`
- **Specific Date Permalink:** `https://indiangeostrat.github.io/indiangeostrat/?date=2026-12-19`
- **Publisher Studio (Owner):** `https://indiangeostrat.github.io/indiangeostrat/publish.html`
- **Note:** Your `reader/` folder on GitHub matches your local `newsroom/` folder (with its favicon fixed here in `newsroom/index.html` as `../favicon.ico`). If you also deploy `reader/`, apply the same `../favicon.ico` fix there.
