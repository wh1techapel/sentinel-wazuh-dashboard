# SENTINEL website

Marketing site and documentation for SENTINEL, a self-hosted monitoring
dashboard for Wazuh, in Indonesian (`/id`) and English (`/en`): a landing page,
one page per feature, and the documentation (`/id/docs`, `/en/docs`), built with
Next.js 16 (App Router), TypeScript, and Tailwind CSS 4. Fully static: no backend,
no forms, no tracking.

## Run locally

```bash
npm install
npm run dev -- --port 3200
```

Open http://localhost:3200. Port 3000 is avoided because it is taken on the
development machine.

| Script | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run dev:lan` | Development server on `0.0.0.0:3200`, reachable from the LAN |
| `npm run build` | Production build (static prerender) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (Next core-web-vitals + TypeScript rules) |
| `npm run typecheck` | Generate route types, then `tsc --noEmit` |

`dev:lan` only loads dev assets for hostnames listed in `DEV_ORIGINS`
(comma-separated, in `.env.development.local`), e.g. `DEV_ORIGINS=10.10.10.5`.

## Deploy (Ubuntu Server, e.g. the lab mini PC)

`deploy/setup-web.sh` does everything: packages, Node.js check, workspace,
build, systemd service, nginx on port 8080, and ufw rules for `10.0.0.0/8`.
Run it as your normal user; it asks for sudo.

```bash
bash setup-web.sh                                   # first install, zip next to it
bash ~/sentinel-website/deploy/setup-web.sh --redeploy   # after editing the code
bash ~/sentinel-website/deploy/setup-web.sh --rollback   # previous release
bash ~/sentinel-website/deploy/setup-web.sh --status
```

Each deploy builds a new release under `/opt/sentinel-website/releases` and
only switches the live site when the build succeeds and the app answers; a
failed start rolls back automatically. The last three releases are kept.
Ports and the site URL are stored in `/opt/sentinel-website/deploy.conf`;
override once with `WEB_PORT=…`, `APP_PORT=…`, `SITE_URL=…` before the command.

## Where things live

```
src/
  proxy.ts             "/" → /id or /en and "/docs[/page]" → /id/docs… or /en/docs… (cookie
                       sentinel_lang, else browser language); unknown first segments and
                       unknown feature or docs slugs → 404
  app/
    [lang]/            the only root layout (html lang per language), home page,
                       features/[slug]/ (one page per dashboard feature),
                       docs/ (docs layout, home, [slug]/ for every other page)
    global-not-found.tsx  bilingual 404 (unknown addresses have no language yet)
    fonts.ts, icon.svg, opengraph-image.png, globals.css
  components/
    sections/          home sections in page order, Navbar, Footer, FeatureDetail
    features/meta.ts   per-feature screenshot and docs link
    docs/              sidebar, mobile nav, table of contents, screenshot
                       lightbox, code block, callouts and other page pieces; they
                       read the page language themselves (page-locale.ts on the
                       server, use-page-locale.ts in client components)
    media/             DashboardVideo (muted loop), FilmPlayer (the 90 s film)
    ui/                small shared pieces: ButtonLink, SectionHeader, StatusPill, Wordmark
    motion/            client pieces: RevealObserver, SmoothAnchors, Accordion
  lib/                 motion.ts (reveal attributes), scroll.ts (eased in-page scroll)
  content/
    site.ts            contact email, site URL, section anchors, film files, mailto helper
    types.ts           Dictionary type: the shape of all copy
    id.ts, en.ts       all home-page copy, one file per language (same shape)
    locale.ts, features.ts  plain constants safe for client components and the proxy
    docs/              routes.ts (slugs, URLs), nav.ts (helpers, documented build),
                       ui.ts (words of the docs frame in both languages),
                       installer.ts (setup.sh numbers), pages.ts (all bodies);
                       en/ and id/: nav.ts (titles), one page body per slug,
                       installer.ts (wording), generated search-index.ts
  assets/screenshots/  dashboard captures used by the docs
  assets/web/          stills for the feature pages (lab recording, build 2e59b5f-13)
public/brand/          SENTINEL wordmark, school logo (reversed for dark UI)
public/media/          versioned video files (served immutable): dashboard loop, film, subtitles
```

**Editing copy:** change `src/content/id.ts` and `src/content/en.ts` together; the
`Dictionary` type keeps them in step. Components never contain user-facing text.
Documentation prose lives in `src/content/docs/en` and `src/content/docs/id`, one
module per page and language with the same headings, ids and code samples (check with
`python3 ~/sentinel-migration/web-qa/docs_parity.py`). In Indonesian pages, dashboard
labels go in `<Ui>` without the `en` meaning (it is shown on English pages only).

**Writing style (home):** whole sentences, "Anda"/"you", technical words explained
the first time. Lengths follow the matoaka.tech study of 2026-11-11: titles 3–7 words,
hero sub-text two sentences, one statement plus one paragraph of about sixty words per
section, cards of two sentences opening with a short claim, buttons of one or two words.
Facts must match the docs: SENTINEL neither detects nor blocks, JAGAD is rule-based,
the project is lab-tested only.

**Adding a feature page:** add the slug to `src/content/features.ts`, its card and page
copy to both dictionaries, and its still and docs link to `components/features/meta.ts`.

**Adding a docs page:** add the slug to `docSlugs` in `src/content/docs/routes.ts`
(reading order), its title to `en/nav.ts` and `id/nav.ts`, write the body in
`en/<slug>.tsx` and `id/<slug>.tsx`, and register both in `en/pages.ts` and
`id/pages.ts`; the route `app/[lang]/docs/[slug]` and the proxy pick it up. Heading
ids must be unique across all docs pages of one language, not only within one page:
Next keeps recently visited pages mounted but hidden, so a repeated id can resolve to
a hidden heading and break anchor links. `npm run build` (prebuild) checks both.

**The film:** files are produced in `~/SENTINEL-Solo-Commercial` (master 2K60 → 1080p60
MP4 + VP9 WebM, poster, `tools/v90/make_web_vtt.py` for the subtitles). New versions get
new file names (`-v2`) because `/media/*` is cached as immutable.

**Changing contact details:** `src/content/site.ts` (`contactEmail`).

## Design language

A calm editorial look with console accents: one monospace label per section,
hairline grids, prose in a readable measure. On 2026-11-11 the owner found the
earlier console layout too fragmented for non-technical readers, so the home page
now tells one story in eight sections (no numbered index bars, no spec panels,
no radar) and each feature has its own short page. The identity is SENTINEL's
own: navy surfaces, amber as the one signal colour, square status marks,
shield-cut buttons and the owner's wordmark. Solid colours only: no gradients,
glows or shadows (owner's rule).

- **Tokens** (top of `src/app/globals.css`): surfaces `ink` → `surface`,
  text `fg` / `fg-muted` / `fg-subtle`, `amber` (signal), `amber-deep` (amber
  text on paper), severity `sev-critical|high|medium`, `--radius-frame: 3px`.
- **Pieces:** `SectionHeader` (label, title, optional lead), `.prose-flow`
  (paragraphs at reading size and measure), the `.hud` / `.hud-bar` classes
  (the dashboard loop's frame), `.btn-cut` (the fill is clipped on a
  pseudo-element so the focus outline is never clipped), `.sq` (status square),
  `.mono-label` / `.mono-label-sm`, `.wordmark-mask` (footer sign-off; the
  1438 px master `public/brand/sentinel-wordmark-1438.png` used as a mask).
- **Film** (`components/media/FilmPlayer.tsx`): poster and a large play button;
  nothing downloads before play; native controls without JavaScript.
- **Grids:** `.grid` defaults to one `minmax(0, 1fr)` column, so no-wrap text
  in panel bars cannot widen the page on phones; `grid-cols-*` overrides it.
- **Clip-path reveals** (`mask`, `.intro-frame`) end at negative insets so
  the viewfinder corners outside a panel are not cut off.

## Motion

No animation library. Motion is CSS (transforms, opacity, clip-path) driven by
data attributes, plus three small observers. Tokens (easing, durations,
distances) are at the top of `src/app/globals.css`.

- **Load sequence** (`.intro`, `.intro-line`, `.intro-frame`, `.scan-title`):
  CSS keyframes for the navbar and hero, so it plays without waiting for
  JavaScript. The hero headline is uncovered by an amber scan line.
- **Scroll reveals**: spread `reveal(variant)` on a standalone element, or
  `revealGroup()` on a container and `revealItem(variant, index)` on its
  children for a stagger. Variants: `up`, `down`, `left`, `right` (vertical on
  phones), `scale`, `fade`, `mask` (images), `wipe` (headings), `draw`
  (connectors), `rule` (rules, always left to right). Hidden states only apply after `RevealObserver` sets
  `:root[data-motion]`, so content is visible without JavaScript, and anything
  already on screen when the page loads is shown immediately. Reveals play once.
- **Eased in-page links** (`SmoothAnchors` + `lib/scroll.ts`): links to a section
  of the same page scroll with a cubic ease-in-out over 0.6–1.3 s (by distance),
  stop when the visitor scrolls or presses a key, update the URL hash, and move
  focus to the section. Instant with reduced motion. No wheel-scroll hijacking.
- **Reduced motion**: every effect falls back to a short opacity fade or an
  instant state change (`prefers-reduced-motion: reduce`).

Keep reveal attributes on wrappers, not on links or buttons: the reveal
transition replaces the element's own hover transition.

## Before publishing

- Set `NEXT_PUBLIC_SITE_URL` to the real domain. It feeds canonical URLs and
  Open Graph metadata; the fallback is `http://localhost:3200`.
- Replace `public/brand/sentinel-wordmark.png` with a vector master. The
  current file is an 840 px raster resized from the wordmark in the dashboard;
  `sentinel-wordmark-1438.png` is the dashboard's full-size master.
- Replace `src/app/icon.svg` with the official product icon if one exists.
- The contact email is published in the page and in `mailto:` links.

## Content rules

Product claims follow three status levels, shown with `StatusPill`:

- **Available**: in the current dashboard build.
- **Lab-tested**: exercised in the IoT Shield laboratory only (Wazuh active
  response, manual installation).
- **In development / Planned**: `setup.sh` installer and all services.

Do not add customer logos, partner logos, prices, or statistics without
evidence. The hero shows the Wazuh and SMK Telkom Purwokerto logos at the owner's
request, each next to wording that states the relationship. SENTINEL is not
affiliated with Wazuh, Inc. or SMK Telkom Purwokerto as an organization; keep
that wording and the footer's.

## Assets

Screenshots in `src/assets/screenshots` are browser captures of dashboard build
`2e59b5f-11` at 2x device scale (WebP, full resolution). They come from a
throwaway instance reading a demonstration `alerts.json`; public addresses in
them are from the RFC 5737 documentation ranges. Replace them with new captures,
never with crops of an existing image or with mockups. When the dashboard
changes, update `documentedBuild` in `src/content/docs/nav.ts` too. The SMK
Telkom Purwokerto logo is the school's official PNG with
the white background removed and the grey type lightened for dark backgrounds.
`public/brand/wazuh-wordmark.svg` is the wordmark served by the Wazuh dashboard
4.14.8, with its viewBox tightened. Tech stack icons in
`src/components/ui/TechIcon.tsx` are from Simple Icons (CC0).
