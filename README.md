# Mohd Alim — portfolio & resume site

A dark, editorial one-page portfolio with scroll-driven animation (GSAP + ScrollTrigger + Lenis), plus a `/admin` dashboard for editing it without touching code.

## What's in here

```
index.html              the site
assets/css/style.css    all styles (tokens at the top)
assets/js/main.js       renders content + all animation
assets/img/             logo, favicon, social share image
assets/Mohd_Alim_Resume_2026.pdf
data/content.json       ALL the text on the site lives here
admin/                  the dashboard (index.html, admin.css, admin.js)
netlify.toml            hosting config
```

Every word on the site comes from `data/content.json`. Edit it there, or in the dashboard.

## Run it on your Mac

The site loads `content.json` with `fetch`, so open it through a local server (double-clicking `index.html` will not work):

```bash
cd "/Users/mohdalim/Desktop/Ali Online Work/Job Hunting/Resume /mohd-alim-portfolio"
python3 -m http.server 8080
```

Then open http://localhost:8080 (site) and http://localhost:8080/admin/ (dashboard).

## Put it live (GitHub + Netlify)

1. **Create a GitHub repo.** On github.com → New repository → name it e.g. `mohd-alim-portfolio` → Create.
2. **Push this folder:**
   ```bash
   cd "/Users/mohdalim/Desktop/Ali Online Work/Job Hunting/Resume /mohd-alim-portfolio"
   git init
   git add .
   git commit -m "Portfolio site"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/mohd-alim-portfolio.git
   git push -u origin main
   ```
3. **Connect Netlify.** app.netlify.com → Add new site → Import an existing project → GitHub → pick the repo. Leave the build command empty and the publish directory as `.` (`netlify.toml` already sets this). Deploy.
4. **Rename the site** (Site configuration → Change site name), e.g. `mohdalim` → `https://mohdalim.netlify.app`. Put the final URL in the dashboard under **SEO → Site URL**.

From now on every push to `main` redeploys automatically.

## Using the dashboard

Open `https://YOUR-SITE.netlify.app/admin/` (or `/dashboard`).

1. **Connect GitHub once.** Go to GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate. Pick *Only select repositories* → your portfolio repo, and under Repository permissions set **Contents: Read and write**. Copy the token.
2. In the dashboard open **GitHub & publish**, fill in your username, repo name and the token, then **save & test**.
3. Edit any section. Changes are saved as a draft in your browser. Click **preview** to see the real site with your draft.
4. Click **publish** (or ⌘S). This commits `data/content.json` to GitHub, and Netlify redeploys in about a minute.
5. To swap the resume PDF, use **Replace resume PDF** on the publish page.

**Security notes**
- The token is stored only in your browser (session only, unless you tick *remember*). It is sent only to `api.github.com`.
- Anyone can open `/admin`, but nobody can publish without a token for your repo. Don't tick *remember* on shared computers.
- The token only needs access to this one repo. Give it an expiry date and regenerate it when it expires.

## Adding a new reel

Reels live in `assets/video/`. Compress a clip first so the site stays fast (540×960, 12 seconds, no sound, about 1 MB):

```bash
ffmpeg -i "my-reel.mp4" -t 12 -an -vf "scale=540:960:force_original_aspect_ratio=increase,crop=540:960,fps=30" -c:v libx264 -preset slow -crf 28 -pix_fmt yuv420p -movflags +faststart assets/video/my-reel.mp4
```

```bash
ffmpeg -ss 1.5 -i "my-reel.mp4" -frames:v 1 -vf "scale=540:960:force_original_aspect_ratio=increase,crop=540:960" -q:v 5 assets/video/my-reel.jpg
```

Commit both files, then add the reel in the dashboard under **Reels** (title, brand, `assets/video/my-reel.mp4`, `assets/video/my-reel.jpg`).

## The portfolio gallery

Pieces live in `assets/work/<category>/` (`statics`, `ui`, `aplus`, `ai`, `motion`). Each one has a small `-t.webp` thumbnail for the grid and a larger file that only loads when a visitor opens it, so the page stays light. The list itself is `work` in `data/content.json`, editable in the dashboard under **Portfolio items**; tabs are under **Portfolio categories**.

To add a piece: export a WebP thumbnail (about 760px wide) plus a full-size WebP (max 2000px), or a short MP4 like the reels above, commit them into the right folder, then add the item in the dashboard. Keep every file well under GitHub's 100 MB limit (current biggest is about 1.2 MB).

## Customising the look

- Colours and fonts: the `:root` block at the top of `assets/css/style.css`.
- Project card colours: per project in the dashboard (**Projects → Card colour**).
- Animations: `assets/js/main.js`, section by section (hero, manifesto, experience, projects, contact…).
- Visitors who turn on "reduce motion" on their device get the full content without animations.
