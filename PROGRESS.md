# Progress

## Current step

**Live.** https://komilov-nft-marketplace.netlify.app runs end to end:
Netlify (frontend, linked to GitHub `main`) → `/api` proxy → Render
service `komilov-nft-api-6bjd` (Blueprint `nft-marketplace`, auto-deploys
on push) → Atlas database `nft-marketplace-prod`. The tablet / mobile
Figma pass is done and committed locally; next is the owner's OK to push
(which redeploys Netlify and Render), then refresh
`docs/showcase/home-mobile.png` from the live site. After that, optional:
the possible-later items below, or an uptime ping.

## Roadmap

| Step | Status |
|---|---|
| Pages: Homepage, Auth, Profile, Marketplace, NFT, Artist, Rankings, Connect Wallet | ✅ done |
| Backend: auth, NFT CRUD, users, Sale model, rankings | ✅ done |
| Homepage on real data (stats, Top Categories, Spotlight, footer) | ✅ done 2026-11-26 |
| Backend integration tests + CI | ✅ done 2026-11-26 |
| Production config (netlify.toml, render.yaml, config.js, CORS) + deploy guide | ✅ done 2026-11-26 |
| Push to GitHub | ✅ done 2026-11-26 |
| Netlify project + first frontend deploy | ✅ done 2026-11-26 |
| Atlas prod DB + seed, Render API, Google OAuth origin | ✅ done 2026-11-27 |
| Netlify linked to GitHub (auto-deploy on push) | ✅ done 2026-11-27 |
| Live link in the README | ✅ done 2026-11-27 |
| Showcase assets (cover, walkthrough video, screenshots, portfolio texts) in `docs/showcase/` | ✅ done 2026-11-30 |
| Figma desktop fidelity pass + motion layer (WebGL ocean, GSAP) | ✅ done 2026-11-30 |
| Figma tablet (834) / mobile (375) pixel pass | ✅ done 2026-11-30 (local; deploy waits on the owner's OK to push) |
| Live link in the owner's portfolio / freelance profiles (texts ready in `docs/showcase/portfolio.md`) | ⬜ owner |

Possible later: a create-listing form, a buy flow that writes `Sale`
documents, rate limiting on auth.

## Decisions

Full reasoning in [docs/DECISIONS.md](docs/DECISIONS.md).

- "Trending Collection" → **Top Categories** and "Auction" → **Spotlight**
  (most traded NFT), both aggregated from existing `Sale` data. No
  Collection or Auction model. (2026-11-26)
- Hosting: Netlify (static + `/api` proxy) + Render free + Atlas M0. The
  proxy keeps the SameSite=Strict cookie first-party. (2026-11-26)
- Live URL: the free Netlify subdomain `komilov-nft-marketplace.netlify.app`.
  The owner's own domain (islomkomilov.uz) is not to be touched for this
  project. Render service name `komilov-nft-api` (Render made it
  `komilov-nft-api-6bjd`), because `nft-marketplace-api` on onrender.com
  belongs to someone else. (2026-11-26)
- Production DB `nft-marketplace-prod` on the existing Atlas cluster, using
  the same database user as development (fine for a portfolio demo; a
  separate prod-only user is a possible hardening step). The prod URI lives
  locally in the gitignored `back/.env.production.local`. (2026-11-27)
- Tests: node:test + supertest + mongodb-memory-server. (2026-11-26)
- Seeded demo creators get random passwords, because the repo is public. (2026-11-26)
- Newsletter forms stay but say they aren't connected; the Marketplace
  "Collections" tab and the footer's dead social icons were removed. (2026-11-26)

## Open questions

- Keep the Render service awake with an uptime ping (one service fits the
  750 free hours), or accept a ~1 min cold start?

## Done

- 2026-11-30 (evening): tablet / mobile Figma pass on all seven pages,
  measured against the frames' exact layer geometry (`tools/figma-layout.mjs`,
  Figma REST API). 54 px header, Figma section spacing and 38 / 28 px type
  below desktop, Create Account / Connect Wallet side by side on tablet, NFT
  page price card beside the text (tablet) / under the title (mobile),
  compact mobile Rankings, visible form icons. List in docs/FIGMA-GAPS.md.
  Desktop checked unchanged apart from the intended fixes; 35 tests pass.

- 2026-11-30 (later): desktop Figma fidelity pass (container 1050, hero 510
  columns, Top Creators 12 in a 4/2/1 grid, Marketplace spacing, NFT "Go To
  Artist Page", artist cover + avatar overlap, Rankings card rows, auth form),
  documented in docs/FIGMA-GAPS.md. Motion: WebGL ocean (ocean.js), GSAP
  ScrollTrigger reveals + 360° hero card (reveal.js), reduced-motion safe.
  Showcase cover and 35 s video re-made with a real screen recording.

- 2026-11-30: showcase kit in `docs/showcase/` (1600×1200 cover, 32 s
  walkthrough MP4 at 4.7 MB, six live-site screenshots, portfolio texts for
  Upwork / Contra / Behance / hh.uz). README gained a "Tech stack and
  engineering" section. Removed the template's "more than 50k NFTs" claim
  from the Marketplace page. Screenshots hide Netlify's injected free-tier
  "Powered by Netlify" badge (host UI, not part of the app).

- 2026-11-27: live. Render Blueprint created (komilov-nft-api-6bjd), prod DB
  seeded, Netlify proxy pointed at it, Google OAuth origin added, Netlify
  linked to GitHub. Checked live: all pages 200, /api/health, stats,
  trending, rankings (7d/30d populated), search, category filter,
  /auth/me 401 for guests, CORS rejects foreign origins.

- 2026-11-26: homepage fake sections replaced with real data; one API config
  (`config.js`) with cold-start retries; 35 backend integration tests + GitHub
  Actions; Netlify/Render/Atlas production setup verified locally behind a
  Netlify-style proxy; footer template text removed; README, deploy guide,
  decisions doc, screenshots. Pushed to GitHub.
- Aug 2026: Rankings API + page, Sale model, Connect Wallet, Artist page, NFT
  page, Marketplace on the API, NFT model + CRUD, auth incl. Google.
