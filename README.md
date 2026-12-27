# QCT Studio

Multilingual Astro website for QCT Studio's web engineering, headless commerce and regional growth services.

- Production: https://qctstudio.com/
- Runtime: static Astro on Cloudflare Pages, with Cloudflare Functions for server-side diagnostic flows
- Locales: English (`/`), Albanian (`/sq/`), Macedonian (`/mk/`), Serbian (`/sr/`), Romanian (`/ro/`) and Bulgarian (`/bg/`)
- Node.js: 22.23.4 or newer, using the committed npm lockfile

## Architecture

- `src/pages/`: localized routes and market/insight pages
- `src/components/`: shared design system and page sections
- `src/i18n/`: locale dictionaries and routing contracts
- `functions/`: Cloudflare server-side endpoints
- `tests/`: function tests and Playwright browser/regression suites
- `scripts/audit-*.mjs`: translation, metadata, generated HTML and locale-parity checks

Canonical URLs, reciprocal hreflang links, sitemap entries and structured data are generated from the published route model. A missing translation must not create a fabricated alternate URL.

## Commands

```bash
npm ci
npm run dev
npm run validate
npm run test:browser
npm run check:analytics
```

`npm run validate` runs analytics configuration checks, the diagnostic function tests and the full production build with its content/metadata/HTML audits. Browser tests use Playwright and start the local Astro server through `playwright.config.ts`.

## CI and production verification

Pull requests run build validation, responsive browser QA and the dependency security audit. Cloudflare Pages deployment and the post-deployment production verification are separate checks; a successful static build alone does not prove that storage bindings or production integrations are healthy.

## Performance claims

The interface uses performance targets, not guarantees. Lighthouse and Core Web Vitals vary by route, device, network and measurement period. “Static-first” describes the delivery architecture; any public performance result should include its date, tested URL, device profile and measurement source.

## Change policy

Keep locale parity, accessibility, consent/analytics behavior and diagnostic data handling intact. Use a focused branch and pull request; do not push directly to `main` or treat preview behavior as production evidence.
