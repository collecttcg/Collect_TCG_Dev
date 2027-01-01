# Collect TCG Development

Development repository for the public **Collect TCG MY & SG** catalogue.

- Development site: https://collecttcg.github.io/Collect_TCG_Dev/dev/
- Production repository: https://github.com/collecttcg/Collect_TCG
- Production site: https://collecttcg.github.io/Collect_TCG/
- Current Development release: `2026-12-30-v07`

The repository-root Pages URL redirects to `dev/`. Production is a separate repository and is not changed by a Development release. Promotion requires explicit approval.

## What the site is

Collect TCG MY & SG is a public catalogue of trading-card listings for buyers in Malaysia and Singapore. Visitors can browse available inventory, open card details, compare prices in MYR, SGD or USD, and contact the seller. The catalogue is not limited to one game; One Piece listings are a large part of the current inventory.

The site uses a Supabase backend shared with Production.

## Public features

- Home, Inventory, Reserved, Sold, Favorites, Recently Viewed, Showcase, Giveaway, Reviews, About Us and Contact.
- Inventory browsing with search, game browser, category pills, filters and sort. Category pills include All, Slabs, Raw, Sealed, Collectibles, Listed on eBay, Vintage, Trending and Newly Added.
- Filters for game, grade or condition, language, era, series, availability and price. Currency preference can be MYR, SGD or USD.
- Card details with photos, format, condition, card code, year, language, era, series, related cards and contact actions.
- Reviews from stored marketplace feedback.
- Generated SEO card pages under `dev/cards/`, plus `dev/sitemap.xml`, `dev/seo-slugs.json` and collection pages.
- Installable PWA for the Development site. HTML navigations and catalogue requests stay network-only so listing data is not served stale.
- First-party analytics for visits, card views, discovery, engagement and searches.

## Repository layout

| Path | Purpose |
|---|---|
| `dev/` | Deployable Development website |
| `dev/src/app/` | Startup, routing, navigation and theme |
| `dev/src/services/` | Catalogue, analytics and contact policy |
| `dev/src/features/` | Cards, inventory, media and content pages |
| `dev/cards/` | Generated SEO card pages |
| `migrations/` | Versioned SQL history |
| `tests/` | Automated regression tests |
| `tools/` | Validation, build, local serve and SEO tools |
| `docs/` | Engineering notes |
| `release-manifests/` | Immutable release package checksums |
| `COLLECT_TCG_BASELINE.md` | Current Development and Production state |

## Local development

Node.js 22 or later:

- `npm test` — regression tests
- `npm run check` — JavaScript syntax, imports, HTML assets and repository structure
- `npm run check:css` — stylesheet checks
- `npm run validate` — tests, checks and release contracts
- `npm run build` — validated copy under `dist/dev/`
- `npm run dev` — local preview

The site uses native ES modules. GitHub Pages does not need a framework build.

## Release flow

Development releases use `YYYY-MM-DD-vNN`.

1. Implement and validate on a Development branch.
2. Merge to `main` only after review.
3. Update `.github/workflows/release-dev.yml` so the Development Release workflow runs.
4. The workflow runs validation, builds a full ZIP and a previous-to-new patch ZIP, and records `release-manifests/<version>.txt`.
5. Baseline reconciliation updates the marked GitHub state section in `COLLECT_TCG_BASELINE.md`.
6. The SEO workflow refreshes generated card pages, sitemap and slugs. It is release-agnostic.
7. GitHub Pages deploys the Development site.

A README-only change does not require a new Development version or cache-bust. The release workflow runs when `release-dev.yml` changes.

## Production promotion

Production uses its own release counter in `collecttcg/Collect_TCG`. Promotion is a separate approved operation after Development validation. The Production rollback ref is the `production-last-known-good` branch on the Production repository.

Do not promote or rewrite Production without explicit authorization.
