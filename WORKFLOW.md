# Workflow — editing from any laptop

Your code and content live on GitHub:
`https://github.com/joyrambhattacharjee/lavendermichigan`

Pushing to GitHub is what backs up your files and keeps every laptop in sync.
Deploying to Cloudflare Pages happens automatically via GitHub Actions on every
push to `main`.

---

## One-time setup on a new laptop

1. Install **Git** and **Node.js** (v20 or newer).
2. Clone the repo:
   ```powershell
   git clone https://github.com/joyrambhattacharjee/lavendermichigan.git
   cd lavendermichigan
   ```

That's all — you now have the full project (source + content) on that laptop.

---

## Every work session (on ANY laptop)

### 1. Pull the latest first
Grabs anything you pushed from another laptop:
```powershell
git pull
```

### 2. Edit your content
Content lives in the `data/` folder:
- `data/farms.json`   — farm listings
- `data/cities.json`  — cities
- `data/regions.json` — regions
- `data/site.json`    — site-wide settings

### 3. Preview locally (optional)
Rebuild the site and view it in your browser:
```powershell
node src/build.mjs
node src/serve.mjs
```
Open the local URL it prints.

### 4. Save to GitHub (this also publishes the live site)
```powershell
git add -A
git commit -m "Describe your change"
git push
```
The push triggers GitHub Actions, which rebuilds and deploys to Cloudflare.
Your live site updates a minute or two later.

---

## The one rule for multiple laptops

- **`git pull` BEFORE you start editing.**
- **`git push` when you FINISH.**

Do this and all your laptops stay in sync automatically. If you ever edit on two
laptops without pulling first, Git will flag a "conflict" — your work is not lost,
but pull-first / push-after avoids the hassle.

---

## Notes

- `dist/` (the built site) is **not** stored in Git on purpose. It is regenerated
  anytime by running `node src/build.mjs`, so nothing is lost.
- If a fresh Cloudflare build ever fails on Node version, set an environment
  variable in the Pages project: `NODE_VERSION = 20`.
- Recover everything on a wiped PC by cloning the repo again (step: One-time setup).
