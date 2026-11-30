# Working on this project

@PROGRESS.md

## Always start the full dev environment automatically

Whenever VS Code is opened for this project (`code .` / `code <path>`),
immediately start everything needed to see changes live — **do not** ask
the user to run commands manually or tell them what to run themselves.
Run it yourself, then tell them what you started (one line per process is
enough, e.g. "Started: backend on :5000, frontend on :5501, sass watcher").

Required processes, all run in the background:

1. **Backend API** — `npm run dev` from `back/` (nodemon, port 5000, needs `back/.env` to exist)
2. **Frontend static server** — serves `front/` on port 5501, e.g. `npx serve front -l 5501`
3. **SCSS watcher** — `npx sass --watch front/assets/scss/main.scss:front/assets/css/main.css --style=expanded --no-source-map`
   run from the repo root. **This one is easy to forget and silently breaks
   everything** — SCSS files are never read directly by the browser; only
   `front/assets/css/main.css` is linked from the HTML. Without an active
   watcher, edits to any `.scss` file do nothing and it looks like "my
   changes aren't working" with no error anywhere.

Verify each is actually up (don't just assume the background command
started cleanly) — e.g. `curl http://127.0.0.1:5000/api/health` and check
the sass watcher's output for a compile confirmation — before telling the
user it's ready.

## Duplicate dev servers silently hold the ports

Before starting anything, check whether it is already running. Both dev
servers fail in a way that *looks* fine in the logs:

- **Backend / port 5000.** If an earlier `npm run dev` (a previous session,
  or the user's own terminal) still holds :5000, a second nodemon starts
  happily and prints "Server is running successfully" — but the process
  actually answering requests is the **old** one, running the **old** code.
  The symptom is maddening: you add a route, nodemon logs a restart, and the
  new endpoint still 404s while everything else works. This happened
  building the Rankings API (Aug 2026) — `/api/rankings` 404'd for several
  minutes against a server whose `server.js` on disk clearly mounted it.
- **Frontend / port 5501.** `npx serve front -l 5501` does *not* fail when
  5501 is taken — it quietly binds a random high port instead and prints
  that port. Read the actual line; don't assume you got 5501.

Diagnose with:

```bash
netstat -ano | grep ":5000" | grep LISTEN
```

then match the PID against the node process list
(`Get-CimInstance Win32_Process -Filter "Name='node.exe'"`). Kill the stale
PIDs — including their parent nodemon, which will otherwise not restart the
child — and start exactly one.

## The Live Sass Compile VS Code extension — known trap

`front/.vscode/settings.json` configures the Live Sass Compile extension
to save output to `front/assets/css/`. **That file only takes effect if
`front/` itself is the opened VS Code workspace root.** This project is
normally opened at the repo root (`nft-marketplace/`, so both `back/` and
`front/` show in the sidebar) — in that case `front/.vscode/settings.json`
is inert, and if the extension's "Watch Sass" is clicked, it falls back to
its default behavior: compiling `main.css`/`main.css.map` right next to
`main.scss` inside `front/assets/scss/`. This already happened once
(Aug 2026) and produced stray, wrong-location CSS files that had to be
deleted.

Root-level `.vscode/settings.json` now also declares the same
`liveSassCompile.settings.formats` (with a root-relative `savePath`) so
this can't happen again regardless of which folder is opened as root. If
stray `front/assets/scss/main.css` / `main.css.map` files ever reappear,
that's the symptom — delete them and prefer the CLI `sass --watch` process
over the editor extension.

## The user's own VS Code Live Server — port 5500, not 5501

The user opens the frontend themselves via VS Code's Live Server status-bar
button ("Go Live") independently of whatever frontend server I start. Live
Server's **default port is 5500**, not 5501, and its default root is
whichever folder was opened (often the repo root, producing URLs like
`127.0.0.1:5500/front/marketplace.html` rather than rooted at `front/`) —
`front/.vscode/settings.json`'s port/root config doesn't reliably apply for
the same "which folder is the actual workspace root" reason as the Live
Sass trap above. Don't assume it'll use 5501.

Because of this, the backend's CORS in `back/server.js` accepts any
`127.0.0.1`/`localhost` origin on ports 5500, 5501, 5502, or 3000 in
development (see `DEV_ORIGIN_PATTERN`), instead of a single hardcoded
`FRONTEND_URL`. If a future CORS error shows a dev port not in that list,
add it there rather than trying to force the user's Live Server onto 5501.

## Cross-page links carrying data: use a #fragment, not a ?query string

`front/` is served by whatever's running locally — our own `npx serve`, or
the user's VS Code Live Server. `serve` has a "clean URLs" feature on by
default that 301-redirects `page.html` → `page`, and **that redirect
silently drops the query string** (`page.html?id=X` → `page`, not
`page?id=X`). Any link built with a query string for another static page
(e.g. `nft.html?id=...` from an NFT card) loses that value the moment it's
clicked, with no error anywhere — the destination page just looks like it
got no id. This actually happened building the NFT detail page (Aug 2026).

The fix in use: pass such values as a **URL fragment** instead —
`nft.html#id=...`, read via `location.hash` (see
`components/nft-card.js` / `nft-detail.js`). A fragment is never sent to
the server at all, so the browser preserves it locally across the redirect
regardless of what `serve` does to the path. Do this for any future
page-to-page link that needs to carry an id/param — don't reach for a
`?query` string for that purpose in this project.

Do **not** "fix" this by adding a root `serve.json` with `"cleanUrls":
false` — that was tried first and broke something worse: it also disables
`serve`'s default resolution of `/` → `index.html`, so the homepage starts
showing a raw directory listing instead. If a `front/serve.json` ever
reappears, that's almost certainly why — delete it.

## The API URL lives in one place: front/assets/js/config.js

Never hardcode `http://127.0.0.1:5000/api` in a page script again (nine
files used to, under different variable names). `config.js` defines the
globals `API_BASE` and `apiFetch(path, options)`; it must be the first
`<script>` after `page-loader.js` on every page, including any new one.
Locally it uses port 5000 on the page's own hostname (127.0.0.1 vs
localhost matters for the SameSite=Strict cookie); in production it is a
relative `/api` that Netlify proxies to Render (`netlify.toml`). Don't
"fix" a production login problem by pointing the frontend at the
onrender.com URL directly: the cookie would become third-party and login
would break in Safari/Firefox. See docs/DECISIONS.md #4.

## Tests

`cd back && npm test`: node:test + supertest against an in-memory mongod
(mongodb-memory-server), ~30 s, no `.env` needed. `app.js` builds the app;
`server.js` only connects and listens, so keep new middleware/routes in
`app.js` or the tests won't see them. The first run on a new machine
downloads a mongod binary (~100 MB).

## Running the backend with NODE_ENV=production locally

`config/db.js` only applies the 1.1.1.1/8.8.8.8 DNS workaround in
development. This network's resolver fails the `mongodb+srv` SRV lookup, so
`NODE_ENV=production node server.js` here dies with `querySrv
ECONNREFUSED` unless you also set `DNS_SERVERS=1.1.1.1,8.8.8.8`. That's a
local network issue, not a production bug: Render's DNS works.

## Seed data facts

- `npm run seed` gives demo creators a random password on every run (the
  repo is public). Set `DEMO_PASSWORD` in `back/.env` to log in as one
  locally. Never set it when seeding production.
- The sale history is relative to when the seed ran, and the DB was last
  seeded in Aug 2026, so Rankings' 7d/30d/90d tabs are empty until it is
  re-seeded. Homepage sections use `period=all` on purpose. Re-seeding
  changes the demo NFT ids.

## Git Bash `sed -i` rewrites line endings

On this Windows checkout, `sed -i` on a file it doesn't actually change
still converts CRLF to LF, and the file then shows up as modified. After a
bulk `sed`, run `git diff --stat` and `git checkout --` any file with no
real change.

## Motion layer (assets/js/motion/, vendor/)

- `ocean.js` is a raw-WebGL particle background, `reveal.js` uses the vendored
  GSAP + ScrollTrigger. Both load `defer` at the end of every page, after the
  page scripts. A new page needs the same four `<script defer>` tags.
- **Don't use `gsap.from()` on elements with a CSS `transition: all`** (e.g.
  `.hero__cta`). from() reads the mid-transition value as its end state, and
  the element stays invisible. Use `fromTo()` with explicit end values plus
  `clearProps`. This happened on the hero CTA (Nov 2026).
- The in-app Browser pane pauses `requestAnimationFrame` while it's hidden, so
  GSAP looks frozen there (opacity 0). Verify motion in headless Chrome over
  CDP instead (`chrome --headless=new --remote-debugging-port=...`, then
  `Page.captureScreenshot`), not in a hidden pane.
- The Figma MCP (Starter plan) has a monthly call limit; it ran out after
  ~10 calls on 2026-11-30. Download a frame once (`get_screenshot` →
  curl) and compare locally rather than calling it again per section.
  Gap list: docs/FIGMA-GAPS.md.

## Measuring against Figma below desktop

- `node tools/figma-layout.mjs <nodeId> [depth]` prints a frame's layers with
  exact x / y / size, auto-layout gaps and padding, and text styles (Figma
  REST API, cached in `design/figma/nodes-*.json`; node ids in
  `design/figma/README.md`). Measure the site's boxes with
  `getBoundingClientRect()` in headless Chrome and compare numbers, instead
  of eyeballing PNGs.
- `.container-section` sets `padding: 40px 72px !important` (tablet) and
  `padding-inline: 30px !important` (mobile). A component that is also a
  `.container-section` can't change its padding below desktop without
  `!important` and an equal-or-higher selector; a plain `padding` rule
  silently loses (Connect Wallet overflowed by 67 px that way). Sections that
  add their own `padding-block` on top of it double the gap (Top Categories,
  Marketplace grid did).
- The Figma tablet homepage frame contains "Discover more NFTs" twice; that
  is a leftover in the file, not a section to build.

## Stack quick reference

- **Backend**: Node/Express 5, MongoDB via Mongoose, JWT in an httpOnly
  cookie, Google OAuth. Entry point `back/server.js`. Full details: [back/README.md](back/README.md)
- **Frontend**: static HTML + SCSS + vanilla JS, no build tool/framework.
  Full details: [front/README.md](front/README.md)
- Project overview, tech stack, roadmap: [README.md](README.md)
- Deploy (Netlify + Render + Atlas): [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- Why things are the way they are: [docs/DECISIONS.md](docs/DECISIONS.md)
