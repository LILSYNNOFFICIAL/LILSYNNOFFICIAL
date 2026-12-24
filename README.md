# 🌐 LIL SYNN OFFICIAL

**The official digital home of LIL SYNN — music, releases, visuals, the LIL SYNN Universe, video, special access, and the complete Suno V6 creator knowledge base.**

[Open the GitHub Pages preview →](https://lilsynnofficial.github.io/LILSYNNOFFICIAL/)

🎮 **Game: LIL SYNN - ROAD TO HER** — play at [lilsynn.com/game](https://lilsynn.com/game/) · [game README, controls and work list →](game/dev/README.md)

## 🎵 Sync music now

[![Sync music](https://img.shields.io/github/actions/workflow/status/LILSYNNOFFICIAL/LILSYNNOFFICIAL/sync-music.yml?label=Sync%20music&logo=googledrive&style=for-the-badge)](https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/actions/workflows/sync-music.yml)

Pulls new or changed songs from the Google Drive music folder (ACOUSTIC / SINGLES / ALBUMS) into the game (96 kbps, loudness-normalized) and updates `game/audio/tracks.json`. It also runs by itself every night at midnight Pacific.

1. Open **[Actions → Sync music](https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/actions/workflows/sync-music.yml)** (you must be signed in to GitHub with write access).
2. Click **Run workflow**.
3. Enter the **passcode**.
4. Click **Run**. A wrong passcode stops the run immediately; if nothing changed on Drive, nothing is committed.

Setup and schema: [game/README.md → Music sync](game/dev/README.md#music-sync-google-drive--game).

---

<!-- MAIN-SURFACE-QA:START -->
## 🩺 MAIN SURFACE QA

[![Main Surface QA](https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/actions/workflows/main-surface-qa.yml/badge.svg?branch=main)](https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/actions/workflows/main-surface-qa.yml)
[![Site Doctor](https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/actions/workflows/site-doctor.yml/badge.svg?branch=main)](https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/actions/workflows/site-doctor.yml)

The badges are the live status for `main`. Each run writes its Main / Command / Admin / Suno table, the Site Doctor output and the browser QA lines (including the menu-above-header, single-background-video and release-catalog checks) to the run's **Summary** page. Click a badge, open the latest run, and read the summary. Nothing writes QA results back into this README; Main Surface QA is read-only (`contents: read`).

<!-- MAIN-SURFACE-QA:END -->

> **Current source-of-truth note:** `main` is the production source tree. The current root homepage is `index.html`, which is the former `index2.html` design. The previous homepage is preserved only as `backup/index3.html` (protected; there is no root `index3.html`). `index2.html` is no longer present.

---

# 📌 What This Repository Is

This repository is the source of truth for the LIL SYNN website and its supporting creator knowledge systems.

It contains:

- The public LIL SYNN artist website
- The current production homepage
- The Releases system (old `/archive` URLs redirect to `/releases`)
- Visual Gallery and LIL SYNN Universe systems
- Signal/transmission behavior
- THE CALM ambient audio file (kept in the repo; not currently wired to any page)
- Shared global navigation and shell
- Command and Admin surfaces
- Vercel routing and deployment configuration
- Automated repository and browser QA
- The versioned Suno model library at `/suno/`, preserving the complete V6 guide at `/suno/v6/` and adding the V6.1 / V6.1-Wild guide at `/suno/v6.1/`
- Suno creation, control, production, repair/testing, research, and master-reference material
- Media, artwork, structured data, JSON catalogs, scripts, and supporting tools

The project is intentionally browser-native and primarily static: HTML + CSS + JavaScript + canonical JSON + media, with GitHub Actions providing automated structural/browser verification and Vercel providing deployment.

---

# 🧭 Current Production State

## Homepage

```text
/              → index.html
/index.html    → current NEW homepage design
/index3.html   → not at root; the previous homepage is kept as backup/index3.html (protected)
/index2.html   → removed
```

The new design formerly stored as `index2.html` has been promoted to the production root. Do not describe `index2.html` as an existing production file; it is not.

The current homepage includes the established LIL SYNN identity, cinematic hero treatment, the shared background video, navigation, Buttondown signup, the PRE-SAVE destination and mobile-responsive behavior.

The only background video is the template's `#ls-bg-layer` (`/assets/mov/LS_BG_STARS.webm`), on every page. `HERO_BG_WEBM.webm` is no longer played; the file stays because a legacy `vercel.json` rewrite points at it.

---

# 🏗️ Main Site Architecture

```text
CANONICAL DATA
├── release-catalog.json
├── latest-videos.json
└── transmissions.json
        │
        ▼
GLOBAL SHELL / BEHAVIOR
├── template.html          (header, menus, footer, background layer, shared head tags, tokens)
├── site-shell.js          (injects the template on every normal page; owns the cache key)
├── site-shell.css         (shared shell styling, loaded once by site-shell.js)
├── latest-videos.js       (homepage video grid)
├── index-enhancements.js  (homepage releases/about/orb)
└── homepage-final-fix.js  (homepage geometry layer and section order; deferred)

GENERATED FROM THE CATALOG (scripts/build-site-data.mjs)
├── release/<slug>.html    (static release pages with real social/SEO metadata)
└── sitemap.xml

Not loaded by any page (kept at root only because backup/ or suno tooling references them):
script.js, style.css, music-random.js, latest-releases.js, signal-engine.js, site-polish.js,
index2-refinement.js, index-under-construction-v2.js, index2-final-fix.js
        │
        ▼
EXPERIENCES
├── Releases
├── Release Detail (/release?id= and /release/<slug>)
├── Gallery
├── Universe
├── Videos
├── Special Access
├── Command
└── Admin
        │
        ▼
PRESENTATION
└── HTML + CSS + JavaScript + media assets
```

### Architectural doctrine

> **One shell. One source of truth. Explicit ownership. Deterministic rendering. Root-cause fixes. Real verification.**

Do not create a second system when an existing canonical system already owns the behavior.

---

# 👑 Universal Site Template / Global Shell

The production site uses **template.html as the canonical universal shell**. It is injected client-side by site-shell.js into every normal HTML page so the shared navigation, hamburger menu, CTAs, visual shell, and footer remain one source of truth.

```text
NORMAL HTML PAGE
      │
      ▼
site-shell.js
      │
      ├── loads /site-shell.css once (before DOMContentLoaded)
      ├── fetches /template.html?template=<SHELL_VERSION> (normal HTTP cache)
      ├── injects template styles (before site-shell.css, so the cascade order is fixed)
      ├── injects global header + navigation
      ├── injects hamburger menu
      ├── injects the PRE-SAVE action bar and the click-to-close menu scrim
      ├── creates #template-content
      ├── places the page's existing content inside #template-content
      └── injects the canonical footer
```

### Universal template contract

- template.html is the **single source of truth** for the shared site shell.
- Individual pages retain their own page-specific content, scripts, media, and feature logic.
- Page-specific content is placed inside #template-content rather than being duplicated into the shell.
- The template owns the global header, desktop category navigation, hamburger navigation, action buttons, shell styling, and footer.
- Existing legacy global headers/menus are removed when the universal shell is applied so duplicate navigation systems do not stack.
- The shell must not manufacture giant empty document height; #template-content is a normal content-flow container.
- Current labels. Header: MUSIC (dropdown), WATCH (dropdown), EXPLORE (dropdown), PRESS / EPK, MERCH, LISTEN (dropdown), plus the PRE-SAVE action bar. Hamburger drawer: PRE-SAVE and ALL RELEASES buttons, then RELEASES, VIDEOS, GALLERY, UNIVERSE, LORE, MERCH and a MORE section, the platform icons and PRIVACY / TERMS.
- The canonical PRE-SAVE destination is https://hyperfollow.com/lilsynnofficial.
- The hamburger button (`#ls-template-menu-open`) is mounted at **every** viewport width; only the horizontal category navigation hides at ≤900px. On desktop the drawer opens as the same right-hand panel as on mobile.
- Rules that must survive injection belong in `template.html`'s `<head>`: `site-shell.js` copies only `<head><style>` nodes, so a rule placed at the end of `<body>` is silently dropped on every page that uses the shell.
- One cache key: `SHELL_VERSION` in `site-shell.js` versions both `template.html?template=` and `site-shell.css?v=`. When the template, `site-shell.css` or `site-shell.js` changes, bump `SHELL_VERSION`, the `site-shell.css?v=` link inside `template.html` (raw `/template` view only) and every page's `site-shell.js?v=` together. Root `.js`/`.css` are served with `max-age=3600, must-revalidate`, so a page whose own key was not bumped (for example `special_access.html`) still gets the new shell within an hour.
- Pages do not link `site-shell.css` themselves; the shell adds it once.
- Shared `<head>` tags (favicon, apple-touch-icon, manifest, theme-color, canonical, og/twitter defaults) live in `template.html`, marked `data-ls-head`. `site-shell.js` copies each one into a page's head only when the page has none of its own, so page-specific SEO always wins. The template never adds robots/noindex.
- The template's `#ls-bg-layer` is the single background video on every page. Pages must not add their own `<video>` backgrounds.
- MERCH links in the header, drawer and footer all point at `/merch`, a `vercel.json` redirect. That redirect is the one place the store URL lives.

### Protected surfaces

```text
/suno/*        → COMPLETELY EXCLUDED
/backup/*      → COMPLETELY EXCLUDED
/template      → SHELL SOURCE ONLY; NO SELF-INJECTION
/template_bu   → redirects to /template (the old copy now lives in legacy/template_bu.html, not deployed)
```

**Do not modify /suno as part of universal-shell work.** The same protection applies to /backup. The shell still excludes `/template_bu` in case an old link reaches it.

### Page ownership

```text
template.html
   │
   ├── Global Header / Navigation
   ├── Hamburger Menu
   ├── Global CTAs
   ├── Shared Visual Shell
   └── Global Footer
            │
            ▼
      #template-content
            │
            ├── Releases
            ├── Release Detail
            ├── Gallery
            ├── Videos
            ├── Universe
            ├── Lore
            ├── Press / EPK
            ├── Special Access
            └── other normal site-page content
```

site-shell.js is responsible for applying this contract. Do not build another global navigation/header/footer system when the template already owns that responsibility.

### Legacy shell migration rule

If a normal page contains an older page-specific global header, navigation panel, or footer, migrate/remove that duplicate rather than layering it beneath the universal template. Page-specific content inside the main content area should be preserved.

### Single background

The template owns the one background video: `#ls-bg-layer` in `template.html`, styled in `site-shell.css`. Pages must not add their own `<video>` backgrounds (the homepage and 404 used to stack a second copy). Under `prefers-reduced-motion: reduce` the shell holds the video on a still frame. `scripts/test-site-shell.mjs` and the browser QA both fail if a page ships its own background video.

### Layering: z-scale tokens

Stacking uses the tokens in the template head `:root`, never 2147483xxx values:

```text
--z-bg 0            #ls-bg-layer
--z-decor 1         decorative layers
--z-content 2       page content (#template-content / main is one stacking context)
--z-footer 3        footer
--z-header 1000     fixed header (its own stacking context)
--z-drawer-scrim 1090  click-to-close scrim behind the open drawer
--z-drawer 1100     hamburger drawer (always above the header)
inside the header:  --z-header-actionbar 1, --z-header-nav 2, --z-dropdown 3
```

If something is hidden behind a layer, find which stacking context it is in; do not raise a z-index to fix it. The tests reject any 2147483xxx value in the shell or the homepage.

### Design tokens and type

The same `:root` (in `@layer tokens`) carries the shared design tokens: `--ls-pink #ff008f` (the site accent), `--ls-pink-glow`, `--ls-gold #d4af6a` (hairlines, numbers and kickers only), `--ls-chrome`, `--ls-muted`, `--ls-line-gold`, spacing `--ls-s-1` to `--ls-s-8`, radius `--ls-r-1/2/3` (4 / 10 / 18 px), two shadows and `--ls-ease-out`. Names carry the `--ls-` prefix so page variables cannot collide.

Cascade layers are declared once as `@layer reset, tokens, shell, page, overrides;`. Tokens and base defaults (focus outlines) are layered; the existing shell rules stay unlayered on purpose, because layering them would let any page stylesheet outrank the shell. New page or override CSS should use the named layers.

Type roles: Orbitron is the brand mark and display face; Rajdhani is the label/UI face (labels 10-13 px, about .14em tracking). The shell adds the template's web-font stylesheet to pages that load none; Special Access is exempt so it renders exactly as it was built. No framework or component kit is used.

### Merch

MERCH links in the header, drawer and footer all point at `/merch`. The `/merch` and `/merch/` redirects in `vercel.json` are the one place the store URL lives; change it there only.

# 💿 Canonical Release Architecture

`release-catalog.json` is the single source of truth for:

- Release order
- Release identity
- Release type
- Album/EP track sets
- Track identity
- Spotify destinations
- Apple Music destinations
- SoundCloud destinations
- Platform availability restrictions

Latest Releases must derive from canonical catalog data rather than maintaining a competing hand-written release list.

Track URLs should resolve to their canonical parent release where applicable.

---

# Releases

```text
/releases.html            catalog grid with search (titles and tracks), type filters and sorting
/release.html?id=<title>  release detail, rendered from the catalog at runtime
/release/<slug>           static copy of the same page with real social/SEO metadata (generated)
```

`/archive.html` no longer exists; `vercel.json` sends `/archive*` to `/releases`.

## Adding or changing a release

`release-catalog.json` is the only file to edit:

1. Add the title at the top of `order` (position 0 is the newest release).
2. Add `spotify[title]` and `apple[title]`, or a `groups[title]` entry (`type` ALBUM / EP / SINGLE, `tracks`, links) for an album or EP.
3. Add `artwork[norm(title)]` (lowercase letters and digits of the title) and put the art file in `assets/images/icons/album_art/` (webp, new filename for new art).
4. Optionally add `stories[title]`, `trackSpotify` and `trackSoundcloud` entries.

What then updates on its own:

- Homepage: "New Releases" shows the first 3 entries of `order`, "Releases" the first 6, and the video grid up to 9 releases that have a YouTube video.
- `/releases`, `/release?id=` and `/universe` read the catalog directly.
- **Build Site Data** (`.github/workflows/build-site-data.yml`) runs `node scripts/build-site-data.mjs` and commits `release/<slug>.html` plus `sitemap.xml`. Existing sitemap entries are kept and the `/special_access` entry is never changed. Run it locally the same way; `node scripts/build-site-data.mjs --check` fails when the committed output is stale (the site tests run it).
- **Refresh Latest Videos** (`.github/workflows/update-latest-videos.yml`) rewrites `latest-videos.json`. If fewer than 9 releases have a matching video it publishes what matched and shows a warning instead of failing.

Not automatic: the artwork on `press.html`, `coming_soon.html` and the gallery.

Keep private notes out of `release-catalog.json`; it is public.

---

# 🖼️ Visual System

Reuse existing production assets before creating replacements. The repository contains multiple generations of LIL SYNN character imagery, release artwork, new visual studies, key art, and supporting media. The Visual Gallery is an artwork-first archive that consumes those real production assets rather than inventing replacement artwork.

The gallery intentionally excludes navigation icons, platform/social icons, utility graphics, and other non-artwork UI assets. It also does **not** use the 3D character model as gallery content. The current gallery is a static-artwork experience with:

- Character/model photography and character studies from `/assets/2/`
- Release and single artwork from `/assets/images/icons/album_art/`
- New visual studies from `/assets/art/visuals/` (moved from `/assets/images/icons/new_art/`, which still resolves through a `vercel.json` rewrite)
- Selected artwork-bearing key art from `/assets/img/`
- Lightbox viewing with keyboard and touch navigation
- Artwork filters for Characters, Release Art, New Art, and World/Key Art
- Lazy-loaded image cards so the large archive does not eagerly load every full-resolution image
- A gallery-specific animated visual core and ambient field that is independent of the homepage orb

The gallery inherits the universal shell through `site-shell.js`; the page owns only its artwork archive, visual treatment, filters, and lightbox.

Known core assets include:

```text
/assets/images/icons/LS_LOGO.png
/assets/images/icons/UP_ARROWS.png
/assets/images/icons/LS_HEADPHONES.png
/assets/img/LS.png
/assets/images/icons/album_art/
/assets/mov/LS_BG_STARS.webm
/assets/icons/ui/siqa-verified.webp
/assets/other/sound/Background.mp3   (THE CALM; not wired to any page)
```

The repository already contains established release artwork and LIL SYNN visual assets. Audit the repository before requesting or generating a replacement.

Gallery page uses the canonical shell but owns its own artwork presentation. The page should remain content-only from the universal-shell perspective: no duplicate header/footer, no legacy 3D-model stage, and no competing global navigation.

**Do not ask the owner to recreate or re-upload an asset that already exists in the repository.**

---

# 📡 Signal / Transmission / Universe

`transmissions.json` is the canonical source for Signal-related transmission history and Universe narrative data.

It supports the site's Signal/easter-egg layer, Universe history, transmission discovery, and related Oracle behavior.

Transmission copy must not claim that something is the latest release unless the canonical release catalog establishes that ordering.

---

# 🎧 Music Discovery

The site does not use the previously proposed persistent personal/native music player architecture.

The intended journey is:

```text
DISCOVER → ENGAGE → OFFICIAL PLATFORM → STREAM / WATCH
```

Primary discovery surfaces include:

- Latest Releases
- Randomize
- Releases
- Archive Explorer
- Release Detail
- Spotify
- Apple Music
- SoundCloud
- YouTube

THE CALM is intentionally separate from foreground music discovery.

---

# 🎬 Global Motion

The template's `#ls-bg-layer` owns global background-video behavior (markup in `template.html`, styling in `site-shell.css`, reduced-motion handling in `site-shell.js`). `script.js` is not loaded by any page.

Primary background asset:

```text
/assets/mov/LS_BG_STARS.webm
```

Layering law:

```text
Background Video
      ↓
Overlay
      ↓
Global Shell / Page Content
```

Reduced-motion and low-power behavior should reduce visual intensity instead of creating duplicate rendering systems. Today, reduced motion holds the background video still and turns off shell transitions.

---

# 🌙 THE CALM

**Status:** not currently wired. No page or script plays the file below; it is kept for when THE CALM returns. THE CALM is meant as an ambient layer separate from foreground music discovery.

Source file:

```text
/assets/other/sound/Background.mp3
```

Foreground playback may pause or mute THE CALM to avoid competing audio ownership.

---

# 🧠 DOM / Ownership Rules

```text
HTML PAGE
   ↓
GLOBAL SHELL
   ├── header
   ├── navigation
   ├── footer
   ├── global top art
   ├── shared controls
   ├── latest releases
   ├── random discovery
   └── shared behavior
          ↓
     FEATURE MODULES
       ├── Music
       ├── Videos
       ├── Signal
       ├── Releases
       ├── Archive
       ├── Release Detail
       ├── Visual Gallery
       ├── Universe
       └── Special Access
```

When a duplicate or regression appears, identify the canonical owner before adding another patch layer.

---

# 🩺 Automated QA

The repository has multiple QA layers. They are intentionally different.

## Site Doctor

```text
.github/workflows/site-doctor.yml
          ↓
Node 22
          ↓
node tools/site-doctor.mjs
```

Site Doctor validates repository structure and source integrity, including JavaScript, HTML inline JavaScript, CSS variables, required assets, release-catalog integrity, transmission JSON, discovery modules, and duplicate shell/metadata conditions.

Site Doctor is repository QA. It does **not** pretend to be real browser verification.

## Main Surface QA

```text
.github/workflows/main-surface-qa.yml
          ↓
node tools/main-surface-qa.mjs
```

The Main Surface QA system checks four major surfaces:

```text
MAIN     🟢 / 🔴
COMMAND  🟢 / 🔴
ADMIN    🟢 / 🔴
SUNO     🟢 / 🔴
```

It checks:

- Site Doctor
- Required source files
- Important `vercel.json` routing contracts
- HTTP failures
- Empty/broken pages
- Browser console errors
- Browser page errors
- Failed same-origin requests
- Command source existence
- Admin source existence
- Suno source existence
- Core Suno routes

The detailed logs and Playwright results are uploaded as workflow artifacts when the Action runs.

---

# 🔒 Main Surface QA — Anti-Recursion Contract

**This is an intentional architecture. Do not weaken or replace it with a commit-message loophole.**

The workflow trigger is:

```yaml
on:
  push:
    branches: [main]
    paths-ignore:
      - 'README.md'
  workflow_dispatch:
```

Therefore:

```text
README-only user edit
        ↓
       NO QA

QA edits README only
        ↓
       NO QA

Code + README edit
        ↓
       QA

Code-only edit
        ↓
       QA
```

The Action no longer writes to `README.md` (that step was removed in `9323958`). QA status lives in the workflow badges at the top of this README and in each run's step summary. README-only edits stay excluded from the push workflow.

### Why this matters

The recursion protection is based on **changed paths**, not a fragile commit-message convention.

Do not remove:

```yaml
paths-ignore:
  - 'README.md'
```

unless the entire recursion design is deliberately redesigned and re-verified.

---

# ☀️ `/suno/v6` — Complete Suno V6 Knowledge Base

`/suno/v6/` is a full browser-native knowledge base for Suno music creation and production. It is not merely a pasted README or badge wall. It is organized as a working creator reference with dedicated topic pages, research material, production guidance, testing methodology, and a complete master reference.

**Live entry point:**

```text
/suno/v6/
```

**Legacy aliases:**

```text
/Suno
/Suno/Suno_Guide
/Suno/Suno_Guide/
        ↓
     /suno/v6/
```

These aliases are routed to `/suno/v6/` by `vercel.json`.

The `/suno/v6/` entry page identifies the knowledge base as:

```text
THE COMPLETE CURRENT GUIDE
SUNO V6 GUIDE
```

and organizes the system into Create, Control, Produce, Fix/Test, Research, 00 Master, and the dedicated Fix Audio Quality module.

---

# 🎛️ Suno Guide Architecture

```text
/suno/v6/
├── create/          → CREATE
├── control/         → CONTROL
├── produce/         → PRODUCE
├── fix-test/        → FIX / TEST
├── research/        → RESEARCH
├── master/          → 00 MASTER REFERENCE
├── audio_fix_v6/    → PRIORITY AUDIO QUALITY MODULE
├── content/         → canonical guide content
├── assets/          → Suno-specific presentation assets/scripts
└── index.html       → guide entry point
```

### Six major knowledge areas

**01 / CREATE** — Build the song correctly from the beginning.

**02 / CONTROL** — Shape an existing generation without unnecessarily throwing away good information.

**03 / PRODUCE** — Move from generation into production, mixing, automation, editing, workspaces, and export.

**04 / FIX / TEST** — Diagnose failures, test variables, repair surgically, and document evidence.

**05 / RESEARCH** — Rights, ecosystem, official resources, audits, expansions, experiments, and the evidence boundary.

**00 / MASTER REFERENCE** — The complete unbroken reference across the knowledge base.

**PRIORITY / FIX AUDIO QUALITY** — Dedicated audio-quality rescue and diagnosis material.

---

# ✍️ Suno — CREATE

The Create section covers the complete generation pipeline.

Core topics include:

- Current V6 model family
- V6 fundamentals
- V6-WILD experimental behavior
- V6-MINI lighter/faster generation behavior
- Prompt engineering
- Lyrics engineering
- Style-box engineering
- Creative sliders
- References and multimodal creation
- Genre and identity
- Vocal identity and presentation
- Tempo and feel
- Instruments and roles
- Emotional and energy arcs
- Mix direction
- Exclude instructions
- Section-level control
- Experimental level
- Prompt variants
- LLM-ready prompt rewriting

## Prompt Lab

```text
/suno/v6/create/prompt-lab.html
```

The Prompt Lab provides structured controls for:

- Model selection
- Genre/identity
- Vocal definition
- Tempo/feel
- Instrument roles
- Emotional/energy arc
- Mix direction
- Exclusions
- Sections
- Experimental level
- Variants
- Generation/copy workflows
- LLM-ready rewrite briefs

## Lyrics as a Control Surface

The creation material treats lyrics as more than words. It documents how lyric geometry can influence generation through:

- Structure
- Phonetics
- Punctuation
- Capitalization
- Whitespace
- Repetition
- Performance cues
- Backing vocals
- Breaths
- Chorus architecture
- Section labels
- A/B testing
- Repair versus regeneration
- Experiment records
- Evidence rules

The practical principle is to change the smallest control surface that addresses the actual failure instead of destroying a useful generation unnecessarily.

---

# 🎤 Suno — VOCAL ENGINEERING

```text
/suno/v6/create/vocal-engineering.html
```

The vocal-engineering material covers:

- Vocal identity
- Gender presentation
- Register and tessitura
- Chest/head/mix behavior
- Breathiness
- Rasp and grit
- Articulation
- Vibrato
- Melisma
- Sustain
- Conversational delivery
- Intimate delivery
- Aggressive delivery
- Whispered delivery
- Spoken delivery
- Backing-vocal density
- Harmony density
- Call-and-response
- Vocal placement
- Consistency
- Late-song drift
- Ad-lib control
- Vocal failure taxonomy
- A/B testing

The goal is to define the desired performance clearly enough to test what changed instead of relying on vague descriptions.

---

# 🎚️ Suno — CONTROL

```text
/suno/v6/control/
```

Control covers ways to work with an existing generation while preserving useful information.

Major areas include:

- Editing
- Extend
- Crop
- Replace
- Reuse
- Adjust
- Song Editor
- Natural-language editing
- Remaster
- Stem separation
- Studio 2.0
- MIDI

The control philosophy is surgical: diagnose first, preserve what already works, then make the smallest meaningful intervention.

---

# 🎚️ Suno — PRODUCE

```text
/suno/v6/produce/
```

Produce covers the transition from generation to actual production.

Major areas include:

- Effects
- Custom plugins
- Automation
- Recording
- Editing
- Take lanes
- Library/workspaces
- Studio export
- Vocal engineering
- Mixing considerations
- Production workflow

The production material distinguishes problems that can be repaired inside the generation/editing environment from problems that belong in conventional post-production.

---

# 🔊 Suno — AUDIO QUALITY / FIX-TEST

```text
/suno/v6/audio_fix_v6/
/suno/v6/fix-test/
/suno/v6/produce/audio-engineering.html
```

The audio-quality material is a dedicated diagnostic system rather than a generic “make it sound better” checklist.

It covers:

- Low-end problems
- Mud
- Midrange congestion
- Hiss
- Harshness
- Dynamics
- Compression
- Vocal masking
- Reverb/depth
- Stereo width
- Mono compatibility
- Phase issues
- Transients
- Artifacts
- Timestamped diagnosis
- Reference audio
- Edit / Replace / Remaster decisions
- Stems
- Arrangement density
- Loudness versus quality
- Post-production boundaries

### Audio rescue decision model

```text
HEAR THE FAILURE
      ↓
DESCRIBE THE FAILURE
      ↓
IDENTIFY THE CONTROL SURFACE
      ↓
CHANGE THE SMALLEST VARIABLE
      ↓
TEST AGAIN
      ↓
KEEP / REJECT WITH EVIDENCE
```

A louder result is not automatically a better result. A cleaner result is not automatically a better musical result. Diagnosis and evidence come before broad destructive changes.

---

# 🔬 Suno — RESEARCH

```text
/suno/v6/research/
```

Research is the evidence and methodology layer of the knowledge base.

It covers:

- Rights
- Credits
- Downloads
- Current Suno ecosystem
- Mobile/web ecosystem
- Master workflow
- Official resources
- Current documentation audits
- Deep-dive addenda
- Coverage audits
- Gap closure
- Controlled experimentation
- Accuracy boundaries

## V5 → V6 Translation

```text
/suno/v6/research/v5-to-v6/
```

This material documents how legacy V5/V4.5-era inputs should be interpreted when working with current models, including:

- Legacy input translation
- Style translation
- Lyric translation
- Vocal translation
- What should not be blindly ported forward
- Comparison scorecards

Historical behavior is not automatically treated as current behavior.

## Controlled Experimentation

```text
/suno/v6/research/controlled-experimentation/
```

The experimental framework treats prompt engineering as a testable system.

It covers:

- Control versus test
- Experiment records
- Sample size
- Randomization
- Scoring
- Variables
- Model comparisons
- Slider sweeps
- Prompt density
- Minimalism
- Lyric geometry
- Structure tags
- Symbols and gibberish
- Reference audio
- Edit versus regenerate
- Chorus consistency
- Failure-first testing
- Confidence
- Evidence labels
- Community prompt research

### Evidence hierarchy

```text
CURRENT OFFICIAL SOURCE
        ↓
DIRECT CURRENT OBSERVATION
        ↓
REPRODUCIBLE CONTROLLED TEST
        ↓
DOCUMENTED COMMUNITY EXPERIENCE
        ↓
OLD TUTORIAL / OLD SCREENSHOT
        ↓
MEMORY / ASSUMPTION
```

Lower levels can be useful clues, but they should not silently outrank current official information or reproducible evidence.

---

# 🧪 Suno Experimental Lab

The experimental material explicitly includes symbol/gibberish experiments, structure-tag experiments, prompt-density experiments, conflict testing, whitespace/punctuation/capitalization tests, randomness/variety/weirdness testing, V6/WILD/MINI A/B comparisons, reference-audio tests, edit-versus-regenerate tests, and chorus-consistency tests.

These are documented as experiments rather than guaranteed commands.

A prompt feature should not be described as deterministic merely because it appeared to influence one generation.

Useful experiment records should capture:

```text
MODEL
INPUT
VARIABLE CHANGED
CONTROL
TEST
GENERATION COUNT
OBSERVATION
FAILURE MODE
RESULT
CONFIDENCE
EVIDENCE TYPE
```

---

# 📖 Suno — 00 MASTER GUIDE

```text
/suno/v6/master/
```

The 00 Master Guide is the unbroken reference layer. It exists so the knowledge base can be consumed as one coherent system rather than forcing the reader to reconstruct the methodology from disconnected pages.

It consolidates:

- Creation
- Prompting
- Lyrics
- Style
- Vocal engineering
- Control
- Production
- Audio quality
- Research
- Experiments
- Failure modes
- Evidence rules
- Current-source boundaries
- Deep-dive additions

The master reference is not a replacement for the dedicated topic pages; it is the complete reference layer across them.

---

# 📦 Suno Canonical Source Map

Important repository areas include:

```text
suno/v6/index.html
suno/v6/assets/
suno/v6/content/
suno/v6/create/
suno/v6/control/
suno/v6/produce/
suno/v6/fix-test/
suno/v6/research/
suno/v6/master/
suno/v6/audio_fix_v6/
suno/v6/health.html
```

Known important content/source files include:

```text
suno/v6/assets/suno-topic.js
suno/v6/content/manifest.json
suno/v6/content/master-guide.html
```

The Suno site is intentionally maintained as a real website with dedicated pages rather than forcing the entire knowledge base into a single GitHub README.

The **root README is now the unified project reference**, while `/suno/v6/` remains the actual browser-based knowledge base.

---

# 🔗 Suno Routing Contract

`vercel.json` owns the important Suno entry aliases.

```text
/Suno                  → /Suno/ → /suno/v6/
/Suno/Suno_Guide       → /Suno/ → /suno/v6/
/Suno/Suno_Guide/      → /Suno/ → /suno/v6/
```

The `/suno/v6/` entry page also normalizes its own browser history so relative assets and links resolve correctly from the canonical trailing-slash route.

The important distinction is:

```text
/suno/v6/              = canonical V6 guide entry
/Suno/                 = compatibility entry
/Suno/Suno_Guide       = legacy alias
/Suno/Suno_Guide/      = legacy alias
```

Do not create a duplicate `Suno_Guide` website to solve a routing problem that already has a canonical target.

---

# 🚦 Suno Browser QA

The dedicated Suno browser QA system exercises the Suno knowledge base with Playwright and Chromium.

Canonical browser surfaces include:

```text
/suno/v6/
/suno/v6/create/
/suno/v6/create/prompt-lab.html
/suno/v6/create/vocal-engineering.html
/suno/v6/control/
/suno/v6/produce/
/suno/v6/produce/audio-engineering.html
/suno/v6/fix-test/
/suno/v6/research/
/suno/v6/research/v5-to-v6/
/suno/v6/research/controlled-experimentation/
/suno/v6/master/
/suno/v6/audio_fix_v6/
```

The QA system checks HTTP success, meaningful page content, console/page errors, request failures, responsive/mobile behavior, horizontal overflow, internal crawling, and public-surface integrity.

Main Surface QA additionally verifies the Suno source/routing contracts so the top-level repository health signal cannot silently ignore the knowledge base.

---

# 🌐 Vercel Routing / Deployment

The deployment topology is:

```text
GitHub main
     ↓
GitHub Actions
     ↓
Vercel
     ↓
lilsynn.com
```

Important source/runtime distinction:

```text
SOURCE ≠ CI ≠ DEPLOYMENT ≠ CACHE ≠ RUNTIME DOM
```

A source-code change, a failed CI check, a failed deployment, a stale cached asset, and a runtime browser failure are different classes of problem and should be diagnosed separately.

Important `vercel.json` responsibilities include:

- `/command` normalization
- `/command/admin` rewrites
- `/suno/v6` aliases
- `/suno` routing compatibility
- Deep-dive Suno redirects
- Static media rewrites
- Long-lived immutable asset caching
- No-store behavior for HTML/JS/CSS and sensitive Admin/API paths
- Security headers on Admin/API paths

---

# 🧬 Cache & Versioning

There is one shared-shell key: `SHELL_VERSION` in `site-shell.js`.

```js
const SHELL_VERSION='20261120-p4';   // example; read the file for the current value
// template.html?template=SHELL_VERSION and site-shell.css?v=SHELL_VERSION
```

Every page loads the shell as `<script src="/site-shell.js?v=<same key>">`. Bump all of them in the same commit when the template, `site-shell.css` or `site-shell.js` changes.

Assets under `/assets/` are served `max-age=31536000, immutable`. A changed image must ship under a **new filename**, or returning visitors keep the old bytes for a year.

---

# 🧰 Maintenance Rules

## 1. Inspect before creating

Before asking for an asset, link, content block, or replacement file, inspect the repository. Existing source is the authority.

## 2. Fix the owner, not the symptom

If shared behavior is wrong, fix the canonical shared module rather than stacking page-specific overrides.

## 3. Preserve working information

Especially in Suno generation/production work: do not regenerate, replace, or rewrite everything when the actual failure is narrower.

## 4. Separate facts from experiments

A tested observation is not automatically a universal rule. A community claim is not automatically official behavior. Experimental prompt behavior should be labeled accordingly.

## 5. Current information outranks stale information

Current official Suno documentation and current product behavior outrank old screenshots, old tutorials, and remembered behavior.

## 6. QA must be real

Repository inspection is useful, but browser verification is different. Production verification is different again. Do not report one as the other.

## 7. Do not weaken anti-recursion protection

README-only changes must remain excluded from Main Surface QA unless the workflow architecture is deliberately redesigned and tested.

---

# 🧪 Verification Matrix

### Main site

- Homepage root resolves to `index.html`
- The previous homepage is preserved as `backup/index3.html` (not at root)
- `index2.html` is absent
- Shared main shell is present on applicable main pages
- `/suno/v6/` remains outside the main shell
- Desktop dropdowns open above the action bar and page content; the drawer opens above the header and closes with CLOSE, Escape and a click on the scrim
- There is no VOTE link or `/vote` route at present (`vote.html` is not in the repo)
- Homepage section links use `/#section` form when the section exists on the homepage
- Footer platform icons and destinations are present
- Releases on the homepage derive from `release-catalog.json`
- Homepage "New Releases" uses the first 3 catalog entries, "Releases" the first 6, and the video grid up to 9
- Coming Soon contains the requested upcoming artwork in catalog-card sizing
- Follow The Signal uses the Buttondown subscription form
- Sacred geometry and particles animate smoothly
- Universe orb includes the transparent galaxy treatment
- About Artist popups retain their links and support scrolling

### Release system

- Canonical catalog order preserved
- Album/EP track sets preserved
- Track URLs resolve to parent release sets
- Selected track highlighting works
- Release artwork resolves
- Streaming destinations remain canonical
- Latest Releases derives from canonical data

### Releases / Archive

- Search works
- Filters work
- Sorting works
- Artwork resolves
- Release-set context is correct
- Direct navigation works
- Shareable query state works

### Visuals / Universe

- Fullscreen viewer works
- Previous/next works
- Keyboard controls work
- Mobile swipe works
- Reduced-motion behavior works
- Universe timeline works
- Transmission history works
- Signal/Oracle behavior works

### Suno

- `/suno/v6/` entry loads
- Legacy aliases route correctly
- Create, Control, Produce, Fix/Test, Research, Master, and Audio Quality surfaces load
- Internal navigation remains coherent
- Responsive/mobile behavior remains usable
- No browser console/page errors on tested surfaces

### Production

- Site Doctor status is checked separately
- Main Surface QA status is checked separately
- Suno Browser QA status is checked separately
- Vercel deployment status is checked separately
- Production browser verification is not inferred from source inspection alone
# 🧑‍🎤 Owner Action Queue

This is the handoff area for things that genuinely require LIL SYNN's input, approval, source material, or creative direction.

The assistant should inspect the repository first.

Owner input may be required for:

- New releases not yet represented in `release-catalog.json`
- New tracks, album/EP tracklists, dates, types, or platform destinations
- New official streaming/video links that are missing
- Updated artist bio/about copy
- New lyrics or release-specific lyric content
- New merch information
- New Special Access material
- New Universe/transmission story material
- Materially changed legal/business copy
- Credentials required for authenticated production verification

Do **not** re-send existing repository assets merely because a task mentions them.

---

# 🎨 LIL SYNN Visual Identity

The established LIL SYNN persona is a mysterious faceless figure.

Signature appearance:

- Black long-sleeve hoodie with hood fully up
- Skin-tight black face covering/balaclava with the face and eyes concealed
- No exposed facial skin or facial features
- Reflective pink sunglasses
- Black leather gloves
- Dark blue jeans
- Black and silver belt
- Black combat boots
- Small gold cross necklace when applicable to the artwork direction

Visual language commonly uses:

- Black
- Silver/chrome
- Hot pink
- Magenta
- Cosmic/star-field elements
- Metallic geometry
- Cinematic darkness
- Mysterious rather than generic horror styling

Existing artwork remains authoritative unless a specific new visual has been requested.

---

# 🗂️ Repository Working Map

```text
/
├── index.html                     # CURRENT homepage
├── template.html                  # canonical main-site shell (header, menus, footer, tokens)
├── site-shell.js                  # injects the shell; owns SHELL_VERSION (stays at root: SITE_BASE is derived from its path)
├── site-shell.css                 # shared shell styling, loaded once by site-shell.js
├── index-enhancements.js          # homepage releases/about/orb enhancements
├── homepage-final-fix.js          # homepage geometry layer and section order (deferred)
├── latest-videos.js               # homepage video grid
├── index2-final-fix.js            # no-op on /; stays at root because suno tooling references it
├── release-catalog.json           # canonical release order/data
├── latest-videos.json             # written by Refresh Latest Videos
├── transmissions.json
├── releases.html
├── release.html                   # release detail (also the body of every release/<slug>.html)
├── release/                       # GENERATED by scripts/build-site-data.mjs; do not edit by hand
├── sitemap.xml                    # existing entries + a generated release-page block
├── gallery.html                   # artwork-first visual archive; inherits template shell
├── universe.html, lore.html, press.html, videos.html, coming_soon.html
├── special_access.html
├── privacy.html, terms.html, 404.html, site-health.html
├── syntient_records/, SynovaMedia/
├── command/                       # Command Center and Admin
├── api/                           # Vercel functions
├── assets/
│   ├── art/visuals/               # visual studies (was assets/images/icons/new_art/)
│   ├── icons/ui/                  # UI art (siqa-verified.webp)
│   ├── images/icons/              # album_art/, favicon/, social SVGs, LS_* UI art
│   ├── 2/  img/  mov/  other/     # character art, key art, background video, Special Access audio
├── docs/                          # DEPLOYMENT-REVISION.md, SITE-HEALTH.md, research and plans
├── legacy/                        # retired root files, excluded from deploy by .vercelignore
├── scripts/                       # build-site-data.mjs, tests
├── tools/                         # Site Doctor, QA server, browser QA
├── suno/v6/  suno/                   # separate, do not modify for main-site shell work
├── backup/                        # protected
├── .github/workflows/
└── vercel.json
```

Files that look dead but stay where they are because `backup/` or suno tooling references them: `script.js`, `style.css`, `signal-engine.js`, `music-random.js`, `latest-releases.js`, `site-polish.js`, `index2-refinement.js`, `index-under-construction-v2.js`, and the asset folders `album_art/`, `assets/2/`, `assets/img/`, `assets/mov/`. Moving them needs the owner of those areas.

## Asset rules

- Prefer webp. Keep masters out of page references; pages use the `-web.webp` derivatives.
- Budget about 400 KB per page image.
- `/assets/` is cached for a year (`immutable`): a changed file gets a new filename.
- File names for new assets: lowercase, hyphens, no spaces or parentheses.
- Moving an asset: update every reference (HTML, CSS, JS, JSON, workflows, `vercel.json`, tools) and add a `vercel.json` rewrite from the old path so hotlinks keep working.

# 📜 Project Status / History

The original five major site architecture phases are complete at the architecture level:

```text
PHASE 1  FOUNDATION                         ✓
PHASE 2  MUSIC DISCOVERY + CONVERSION      ✓
PHASE 3  LIL SYNN UNIVERSE                 ✓
PHASE 4  VISUAL GALLERY                    ✓
PHASE 5  ABSOLUTE POLISH + INTEGRITY       ✓ BASELINE
```

There is intentionally no numbered Phase 6. Future work is maintenance, correction, content/media updates, refinement, optimization, verification, and optional evolution of existing systems.

The Suno knowledge base is a parallel living documentation/creator system rather than a numbered site phase.

---

# 🧾 Important Recent Repository State

**2026-11-20 shell clean-up (phases 2-6).** The z-index stack is replaced by z-scale tokens, dead shell CSS/JS is gone, `site-shell.css` loads once under one cache key, the template fetch uses the HTTP cache, the drawer has a click-to-close scrim, shell labels are larger and hairlines gold, retired root files moved to `legacy/`, and `scripts/build-site-data.mjs` generates the sitemap release block and `release/<slug>.html`.

**2026-11 homepage / release pass.** The hero block and the section heads (NEW RELEASES, WATCH, RELEASES, VISUAL ARCHIVE) are centered. The SIQA verification badge — a wide `SIQA VERIFIED ARTIST` lockup, now at `assets/icons/ui/siqa-verified.webp` — renders as artwork at 260px wide (210px at ≤560px) with no button chrome. `Echoes of Us` is in the canonical catalog with its own artwork (`assets/images/icons/album_art/Echoes of Us.webp`) plus Spotify, Apple Music and YouTube destinations; release cards and `release.html` fall back to the channel when a release has no video of its own. The hamburger was restored at every width after a leftover `min-width:901px` rule kept hiding it.

The Main Surface QA system was added and its detached-HEAD push behavior was corrected before the homepage promotion.

The current homepage promotion was completed on `main` by moving the former `index2.html` design into `index.html`; the old homepage is kept as `backup/index3.html`.

QA status is not written into this README. The badges at the top show it, and each run's Summary page has the details.

---

# 🧑‍💻 Development / Contribution Rules

When modifying this repository:

1. Read the relevant canonical source first.
2. Identify the existing owner of the behavior.
3. Make the smallest correct change.
4. Preserve existing working functionality.
5. Run the relevant repository/browser QA.
6. Check routing separately from source correctness.
7. Check production separately from CI.
8. Do not introduce duplicate systems to compensate for an ownership mistake.
9. Do not weaken the Main Surface QA anti-recursion contract.
10. Update documentation when the architecture materially changes.

---

# 🖤 LIL SYNN

```text
HEAR MORE.
SEE MORE.
KNOW MORE.
```

**Music · Releases · Archive · Visuals · Universe · Videos · Special Access · Suno V6 Knowledge Base**

---

## 🌐 GitHub Pages Preview

**Vercel remains the production deployment.** GitHub Pages is a parallel fallback preview for times when Vercel build/deployment capacity is temporarily rate-limited or unavailable.

[**Open the GitHub Pages Preview →**](https://lilsynnofficial.github.io/LILSYNNOFFICIAL/)

The preview is generated from `main` by GitHub Actions and is kept separate from the production Vercel configuration.


---

# 🛡️ LIL SYNN OFFICIAL — PROJECT OPERATING RULES

This section is the standing engineering, design, QA, and maintenance contract for work on the main LIL SYNN website.

## 1. Evidence Before Assertions

**Do not assume what the website looks like.**

Source inspection, a successful build, or a successful HTTP response does not prove rendered correctness.

For visual or interactive claims, actually render and test the affected page.

Report only what was observed.

> **Evidence before assertions.**

## 2. Root Cause Before Patch

Do not repeatedly compensate for an architectural problem with arbitrary CSS offsets, transforms, margins, padding, or z-index escalation.

When a layout or shell problem occurs, inspect:

- positioning
- containing blocks
- stacking contexts
- z-index
- header geometry
- margins/padding
- transforms
- overflow
- body/min-height behavior
- viewport calculations
- duplicate shell elements
- injected shell elements
- legacy navigation
- route-specific wrappers
- footer positioning

Fix the responsible system rather than stacking another patch.

## 3. Canonical Main-Site Shell

The main site should have one coherent canonical shell:

- one header contract
- one horizontal navigation system
- one separate hamburger navigation system
- one footer contract
- one global visual/background contract
- one responsive behavior contract

Page-specific content belongs inside the shell.

Do not create competing global headers, duplicated navigation systems, duplicated footers, or giant scripts that indiscriminately delete page content.

## 4. Two Navigation Systems Are Required

### Horizontal navigation

The main header must contain functional category navigation. Its current labels are:

- MUSIC (dropdown)
- WATCH (dropdown)
- EXPLORE (dropdown)
- PRESS / EPK
- MERCH
- LISTEN (dropdown)

Exact labels and destinations must follow the repository architecture (`template.html`).

Intended dropdown categories must actually open and close and must work appropriately with mouse, keyboard, and touch.

Dropdowns must not be clipped, hidden behind other layers, or create unexplained layout gaps.

### Hamburger navigation

The hamburger is a **separate** navigation system.

It must visibly exist, open, close, contain navigation, remain accessible, and work without replacing or destroying the horizontal navigation.

Do not simplify the site by removing one of the two required menus.

The hamburger must stay visible at **all** widths, desktop included. It may never be hidden by a `min-width` media query, and its drawer must still be able to open above 900px.

## 5. Navigation Typography

Navigation should be:

- compact
- refined
- readable
- premium
- futuristic
- consistent with LIL SYNN

Do not globally shrink the site's typography to compensate for oversized navigation.

Use the existing typography system and establish an intentional navigation scale.

## 6. Protected Routes

The following are protected and must not be modified without explicit authorization:

`/suno`

`/backup`

Do not redesign, normalize, migrate, refactor, or automatically modify these routes.

They must coexist with the main-site architecture without being swept into global changes.

## 7. Preserve Existing Creative Work

Do not replace the existing website with a generic template.

Preserve intended existing:

- cosmic atmosphere
- stars
- particles
- sacred geometry
- swirls
- visual effects
- branding
- artwork
- releases
- page content
- social links
- footer functionality
- Special Access
- existing routes

Before deleting or replacing an asset, search the repository and determine its role.

## 8. Gallery Rule

The Gallery is an artwork-first experience.

Inspect the repository's existing artwork before creating replacements.

Use real production artwork whenever available.

The gallery may include:

- featured visuals
- artwork grids/masonry
- album artwork
- EP artwork
- singles
- character visuals
- filters
- lightboxes
- visual archive
- an intentional 3D-model component

The 3D model must not dominate the gallery at the expense of the artwork archive.

## 9. Content Integrity

Never invent official:

- releases
- songs
- dates
- credits
- lyrics
- lore
- social accounts
- links
- artwork
- statistics
- statements

If authoritative information is missing, identify the gap rather than fabricating content.

Do not silently alter official content.

## 10. Asset Rules

Search the repository before requesting or creating an asset.

Do not ask the owner to re-upload an asset that already exists.

Before removing an asset, search:

- HTML
- CSS
- JavaScript
- JSON
- dynamic references
- configuration
- workflows

Do not remove an asset merely because it appears unused from one file.

## 11. Release/Data Rules

Prefer canonical structured sources over duplicated hand-written data.

`release-catalog.json` is the canonical source for release catalog information.

Do not create competing copies of release metadata when the canonical catalog already provides it.

The same principle applies to other repository-defined canonical data sources.

## 12. Accessibility

Accessibility is part of completion, not optional polish.

Verify:

- semantic HTML
- keyboard navigation
- visible focus
- accessible labels
- correct button/link semantics
- alt text
- contrast
- dropdown accessibility
- hamburger accessibility
- modal/lightbox behavior
- reduced-motion behavior

A UI that looks correct but cannot be operated correctly is not finished.

## 13. Performance

Preserve visual richness without allowing it to make the site unusable.

Watch for:

- oversized assets
- unnecessary JavaScript
- excessive DOM manipulation
- unoptimized media
- blocking resources
- expensive animation
- excessive network requests
- memory-heavy effects
- layout shifts

Optional visual effects should degrade gracefully.

## 14. Responsive Design

Desktop and mobile are both first-class experiences.

Verify:

- navigation
- hamburger
- dropdowns
- typography
- content positioning
- gallery
- images
- footer
- background effects
- overflow
- touch interaction

Do not rely on hover-only interactions for important functionality.

## 15. Security

Never commit or expose:

- API keys
- passwords
- private tokens
- credentials
- deployment secrets

Treat user-generated content and external URLs as untrusted.

Use safe handling for external links and third-party content.

## 16. Browser Verification

Browser verification is mandatory for changes affecting rendered behavior.

For `/template.html`, verify at minimum:

### Desktop

- horizontal navigation is visible
- dropdowns visibly open
- hamburger is visible
- hamburger opens and closes
- navigation typography is appropriate
- menus are not clipped
- content is not behind the shell
- no unexplained gap exists
- cosmic visual system is present
- relevant console errors are absent

### Mobile

- navigation remains usable
- hamburger works
- dropdowns work
- text does not overflow
- content remains visible
- header does not consume excessive viewport space
- touch interactions work

Repeat representative checks on other main-site routes.

A page loading successfully is **not** visual verification.

## 17. Vercel and GitHub Pages

Vercel is the primary deployment verification environment.

If Vercel fails because of build rate limits, capacity, quota, or deployment throttling:

1. inspect the deployment logs
2. distinguish infrastructure failure from application failure
3. do not rewrite application code to solve a rate-limit problem
4. use the GitHub Pages fallback when appropriate
5. actually render and inspect the fallback
6. accurately report the verification limitation

Fallback:

https://lilsynnofficial.github.io/LILSYNNOFFICIAL/

## 18. QA and Independent Review

Use repository QA, browser QA, deployment verification, and independent code review as separate evidence layers.

Where applicable, use:

- Codex Engineering Guardrails
- CodeRabbit
- browser automation
- Vercel verification
- TinyFish
- repository tests and workflows

Do not treat the implementation author's own reasoning as sufficient independent verification.

## 19. Git Discipline

For significant work:

1. inspect `main`
2. inspect recent commits
3. inspect open PRs
4. establish a clean baseline
5. use an isolated branch
6. make controlled changes
7. inspect the final diff
8. run fresh verification
9. create/integrate only after the applicable gates pass

Do not merge an old broken implementation merely because it already exists.

## 20. Change Scope

Every modification must have a reason.

Before changing a shared component, determine which routes depend on it.

Avoid unrelated cleanup during focused repairs.

Do not make broad automated replacements without understanding their consequences.

Protected routes must remain explicitly excluded.

## 21. Debugging Workflow

For bugs:

1. reproduce
2. gather evidence
3. identify the responsible system
4. form a hypothesis
5. test the hypothesis
6. make the smallest coherent correction
7. verify the result
8. run regression checks

If a previous fix failed, investigate why before stacking another fix on top.

## 22. Definition of Done

A task is not complete merely because code was written or a page loaded.

Completion requires the applicable combination of:

- architecture understood
- source inspected
- correct files changed
- protected routes untouched
- root cause addressed
- source validation passed
- browser verification passed
- responsive behavior checked
- deployment state understood
- independent review completed
- regression verification completed
- final diff reviewed

Anything not freshly demonstrated must be treated as **unverified**.

## 23. Communication Standard

When reporting work, state:

- what was inspected
- what changed
- why it changed
- what was tested
- what was actually observed
- which environment was tested
- what remains unverified
- any infrastructure limitations

Never report an interaction as tested when it was not tested.

Never call a visual issue fixed based only on source inspection.

---

# 🧭 Standing Engineering Doctrine

```text
SOURCE
  ↓
UNDERSTAND
  ↓
DIAGNOSE
  ↓
PLAN
  ↓
IMPLEMENT
  ↓
VALIDATE
  ↓
RENDER
  ↓
INTERACT
  ↓
INDEPENDENT REVIEW
  ↓
REGRESSION
  ↓
INTEGRATE
```

**ROOT CAUSE BEFORE PATCH.**

**EVIDENCE BEFORE ASSERTIONS.**

**VERIFY BEFORE CLAIMING.**

**PROTECT WHAT ALREADY WORKS.**

**PRESERVE THE LIL SYNN IDENTITY.**

**DIVINE PERFECTION IS THE STANDARD.**

---
## STATUS SNAPSHOT 2026-12-03 (renderer diagnostic pass; device confirmation pending)
- Main: J1 journal button in top HUD row (59ad79a, cache 20261202n). NOT yet verified on mobile 390x844. Next push must use cache > 20261202n.
- RE-LANDED (W1, cache 20261202o+): J2-J4 walk 3.8 / run (hold Shift, RUN toggle, L3) / dash (X or quick Shift tap) / headbutt-shove (Q, 🤕, D-pad right). Red screen cause found: the follow camera could sit inside the house's front stairs (visual-only carpet steps, no colliders) and fill the screen; camera.js now keeps out of stairs. Also added a NaN/Inf sanitize pass before bloom and player/animation NaN guards. J1 journal button verified at 390x844 (top HUD row).
- NEW: after training the cat picks up loose broken hearts within 3.5 m of the player (one at a time, line of sight, |dy|<2, 6 m leash). tests/cat_test.py.
- G WORLD part 1 (W5, cache 20261202s): textures.js PBR relief on the house, height fog, instanced wind grass (training + meadow chunks), sky horizon glow; MEDIUM+ only.
- G CHARACTERS (W5, cache 20261202q): all four rigs rebuilt to canon 1.0 (pink star/nebula aviators, cloth face, gloves, jeans+chain, boots, gold cross; Girl high-low dress/hair/hazel/flats/locket; Maine Coon cat; Shadow Man pen/LYRICS book/fedora feather/tailcoat). Procedural only, LOW lighter. Screens: /workspace/work/shots/w5_*.
- NOT DONE: camera views (HANDOFF 00, awaiting Jarred OK); per-world graphics (bh-graphics2, nothing pushed).

- SHOP (7.10) LIVE (W2, cache 20261202r): /game/shop/ storefront (What's hot / On sale / New / Available now; tabs SYN PACKS, ITEMS, MY ITEMS) + in-game 🛒 overlay #lsGameShop (title #btnShop, pause #btnShopP, merchant #btnShopM, O key) + game/shop/shop-core.js; LSAuth.client() added. Supabase migration supabase/migrations/20261202130000_shop.sql applied live (grants, new columns, shop_equip RPC, buy_item/credit_purchase service_role only, 20 classic items seeded). STRIPE_WEBHOOK_SECRET set. Public checkout = 'opening soon'; Stripe TEST links behind ?shoptest=1. Not done: end-to-end test purchase, in-game effects of equipped items.
- STRIPE (W3, 12:55 PT): TEST mode done: 16 SYN pack products + one-time prices + Payment Links (syn_5..syn_700, metadata pack_id/syn on product, price, link; redirect /game/shop/?paid=1; $100 pack syn=100000). Links in /workspace/work/team/pack_links.json (public, ok for PACK_LINKS). Test webhook we_1UiLCxH7LHuLomXt7i37LyEY -> Supabase stripe-webhook, checkout.session.completed; whsec only in Hark vault (not repo), still to set as Supabase STRIPE_WEBHOOK_SECRET. No live-mode products yet. Open: $100 deal end date.
- /game/ HUB (W3): Road To Her tab now shows only a COMING SOON panel (no story text, old chapter rail removed; #road-to-her and old #ch-0N links open it); Broken Hearts stays default, PLAY -> /game/classic/, 🛒 Shop + store link -> /game/shop/.
- G2 MENUS DONE (Worker 4, cache 20261202p): sleek dark neon glass UI matching lilsynn.com (Orbitron + Rajdhani self-hosted, magenta/pink/violet/cyan glow, animated galaxy title, focus ring for keys/pad) on every Broken Hearts screen + HUD; ids unchanged. Jarred may redirect the style. Held commit 86254d8 not used.


### 2026-12-02 16:20 PST — HANDOFF NOTE (Hark → next AI)
- **Game is UNPLAYABLE on Jarred's real devices:** canvas turns one colour that changes as he moves; world/characters invisible. Attempted fix 58895c7 did not work. See `game/classic/README.md` section 13.0 for hypotheses and the bisect plan.
- **2026-12-03 diagnostic work:** after pressing PLAY, desktop Chrome/WebGL2 on Apple M5 Pro rendered the level 0 world at LOW and HIGH with normal post-processing, no page/console errors; the reported color-shifting failure was not reproduced. Automation FPS was extremely low (LOW ~3.1; HIGH ~0.2–0.7), so performance remains separate. The first `?nopost=1` test exposed a null `bloom` dereference in `applyTheme`; null fog/bloom guards were added in `main.js` (commit `feccf832`) and the main script cache tag bumped to `20261203b` (commit `8b3be460`). Both diagnostic modes then passed live desktop Play tests: no-post LOW ~3.9 FPS / 777 draws / 87,954 tris; no-fog MEDIUM ~0.7 FPS / 770 draws / 99,447 tris; world and characters visible, no page/console errors. User desktop and Moto G confirmation still pending.
- **GitHub Actions gate:** Site Doctor scan passed, but the unrelated canonical site-shell regression failed because `sync-music.yml` is an unclassified main-mutating workflow (`scripts/test-site-shell.mjs:138`). Main Surface QA was cancelled; GitHub Pages Preview build was cancelled while its README-link job remained in progress. This is not a game-level test result. `node tests/levelcheck.mjs` has not yet been run in this environment.
- Desktop lags at HIGH. Graphics still read as Roblox/Lego; upgrade plan in section 13.3. Menu video task in 13.5.
- Next AI prompt: `game/classic/HANDOFF_CHATGPT.md`. Main at 10deb03, cache 20261202s.


### 2026-12-03 follow-up — Hark handoff / Classic version discrepancy
- At the initial comparison, `fed765f...main` contained nine forward commits and zero behind. This investigation then added two documentation-only commits; current `main` is 11 commits ahead and zero behind. Changed paths are root `README.md`, `game/classic/AGENTS.md`, `game/classic/README.md`, `game/classic/index.html`, `game/classic/main.js`, and `game/classic/textures.js`. No rollback/revert; `world.js`, `characters.js`, `decor.js`, and save logic are unchanged. Comparison: https://github.com/LILSYNNOFFICIAL/LILSYNNOFFICIAL/compare/fed765f...main.
- Only public test URL opened: https://lilsynn.com/game/classic/. No older copy, alternate folder, preview deployment, or branch was created or served. Nine commits were pushed to main; no manual older-build deployment and no hosting configuration changes.
- Current `world.js` routes Level 1 to its dedicated Neon Playground park implementation (continuous solid ground, swings/slide/carousel to walk around, branching path, bridge, ruins, Shadow Man arena); levels 2–369 use the continuous-ground chunk generator. Source inspection does not support a reverted platform-game implementation.
- Interactive browser checks at 390×844 and 1280×720 could not complete: Browser Use runs failed and subsequent attempt reported insufficient credits. `node tests/levelcheck.mjs` remains unrun because the local clone could not reach GitHub. Do not claim viewport coverage, zero page errors, or levelcheck pass.
- Next: obtain interactive browser access; test fresh save through title → PLAY → training → Level 1 in normal and `?dbg=1` modes at both viewports; then continue one-flag-at-a-time testing on Jarred's Moto G 2025. No code/cache/deployment changes until rendered evidence isolates the cause.


## Suno model library (versioned)

The canonical entry point is [lilsynn.com/suno/](https://lilsynn.com/suno/). It separates the original V6 knowledge base from the new V6.1 model family guide:

- [Suno V6 guide](https://lilsynn.com/suno/v6/) — the preserved original V6 topic library, deep dives, production tools, research and master reference.
- [Suno V6.1 + V6.1-Wild guide](https://lilsynn.com/suno/v6.1/) — the new version-specific guide covering prompting, production cues, MIDI, duets, editing, stems, troubleshooting and controlled research.

The former uppercase `/Suno/` entry remains a compatibility redirect to `/suno/v6/`. The lowercase `/suno/` route is now the model selector and must not be rewritten back to the legacy uppercase tree.
