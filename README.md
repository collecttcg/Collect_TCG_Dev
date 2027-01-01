# Collect TCG Development

Development repository for the public **Collect TCG MY & SG** catalogue.

- Development site: https://collecttcg.github.io/Collect_TCG_Dev/dev/
- Production repository: https://github.com/collecttcg/Collect_TCG
- Production site: https://collecttcg.github.io/Collect_TCG/
- Current Development release: `2026-12-30-v07`

The repository-root Pages URL redirects to `dev/`. Production is a separate repository and is not changed by a Development release. Promotion requires explicit approval.

## What the site is

Collect TCG MY & SG is a public catalogue of trading-card listings for buyers in Malaysia and Singapore. Visitors can browse available inventory, open card details, compare prices in MYR, SGD or USD, and contact the seller. The catalogue is not limited to one game; One Piece listings are a large part of the current inventory.

The Development site uses the same Supabase backend as Production. A Development frontend change does not by itself change Production, but shared database writes affect both sites.

## Public features

- Home, Inventory, Reserved, Sold, Favorites, Recently Viewed, Showcase, Giveaway, Reviews, About Us and Contact.
- Inventory browsing with search, game browser, category pills, filters and sort. Category pills include All, Slabs, Raw, Sealed, Collectibles, Listed on eBay, Vintage, Trending and Newly Added.
- Filters for game, grade or condition, language, era, series, availability and price. Currency preference can be MYR, SGD or USD.
- Card details with photos, format, condition, card code, year, language, era, series, related cards and contact actions.
- Collection (NFS) is owner-visible. Public and buyer-preview surfaces exclude those listings.
- Reviews are loaded from stored eBay feedback.
- Generated SEO card pages under `dev/cards/`, plus `dev/sitemap.xml`, `dev/seo-slugs.json` and collection pages.
- Installable PWA for the Development site. HTML navigations and Supabase/API traffic stay network-only so listing data is not served stale.
- First-party analytics for visits, qualified card views, discovery, engagement and searches. Owners can exclude a device from Insights. Public pages do not expose owner-only analytics.

## Owner tools

Owner Mode requires a signed-in session and a successful server-side `public.is_app_owner()` check. Private tables and owner RPCs are protected by Supabase RLS. The browser UI is not the authorization boundary.

Owner tools that exist in the current code:

- Add and edit cards, including format Raw, Graded, Sealed and Collectible, prices, photos, grading and an optional Rarity field.
- Collectibles are a Development listing type. Production promotion is a separate step.
- Private owner fields in `public.card_owner_private`: tags, notes, holding strategy and card-owner category. Listing URLs are stored as marker lines in `notes`:
  - `Facebook listing URL: https://...`
  - `Carousell MY listing URL: https://...`
  - `Carousell SG listing URL: https://...`
- PSA certificate numbers stay in owner-only grading data and are not included in public catalogue columns.
- Hidden Listings for drafts, plus draft/archive lifecycle tools.
- Inventory Tools for bulk price, metadata, status and image edits; catalogue audit; image health, duplicates and reprocess; recently edited and edit history; QR Generator; invoice archive; eBay messages, ban list and listing status; database and storage health.
- Invoice PDFs are stored in the owner-only `owner-invoices-dev` bucket.
- Photo watermarks: website banner, full watermark, or Logo only. Logo-only listing downloads skip PSA cert scans and Error comparison photos.
- PSA POP entry and missing-cert tools. Automated PSA API lookup is not enabled.
- Owner-only AI card scanner, export, Insights, and the standalone Insights PWA under `insights/`.
- Mobile owner card manager.

## Post generators

Owner Post Generator Tools include Facebook single-card and list posts, giveaway posts, eBay listings, Facebook+eBay posts and Carousell posts.

**eBay.** Builds a title, item specifics and description. Listing photo ZIPs use logo-only images and omit the inventory QR.

**Facebook.** Builds single-card, list, drop and giveaway posts from the selected inventory cards.

**Carousell.**

- Carousell MY title, up to 255 characters.
- SG per-field copy boxes: Character (Others) 40, Set (Others) 40, Card Number 20, Rarity 30, Year 15, and for slabs Grade (Others) 20 and Cert Number 20.
- Read-only SG title preview composed as grade, character, card number, rarity and set, omitting blank segments.
- Listing description includes Shipping Rules 1–6. Shipping only, no COD or meetups.
- Photo ZIP capped at 10. Smart pick keeps the first two photos, drops near-duplicates, tops up to 10, and keeps a 1st Stage Error comparison photo last. ZIP download waits until photo selection has settled.
- Lot cards keep the card count in Character and the MY title, and do not start Character with filler such as `OF`.
- Rarity uses an owner-set value when it is not the legacy `Common` default. Otherwise it is derived from whole tokens in the card name, or from an OPCG `P-` promo code. If nothing matches, rarity stays blank.

## Supabase

The browser uses the public Supabase URL and anon/publishable key. That key is not a secret, and it does not grant owner rights. Anonymous visitors can read public catalogue data allowed by RLS and public RPCs. Owner writes require a signed-in owner session.

Development and Production share this backend. Do not treat a Development UI session as isolated from Production data.

Tables, views, functions and buckets referenced by the current code include:

- Tables: `cards`, `card_owner_private`, `card_image_variants`, `card_edit_history`, `ebay_banlist`, `ebay_feedback_dev`, `giveaways`, `showcases`
- Owner and public RPCs, including `is_app_owner`, `get_owner_cards`, `get_public_sold_order`, `get_inventory_card_order` and `set_inventory_card_order`
- Analytics RPCs for visits, qualified views, discovery, engagement and Insights
- Storage buckets: `card-images` and `owner-invoices-dev`
- Edge Functions under `supabase/functions/`, including the Development card-view, AI scanner and eBay sync/check functions

SQL history lives in `migrations/`. A file in that folder is a repository record. It does not by itself prove the migration was applied. See `migrations/README.md`.

## Repository layout

| Path | Purpose |
|---|---|
| `dev/` | Deployable Development website |
| `dev/src/app/` | Startup, routing, navigation and theme |
| `dev/src/services/` | Auth, catalogue, analytics and contact policy |
| `dev/src/features/` | Cards, inventory, media, owner tools, social generators and content pages |
| `dev/cards/` | Generated SEO card pages |
| `migrations/` | Versioned Supabase SQL history |
| `tests/` | Automated regression tests |
| `tools/` | Validation, build, local serve and SEO tools |
| `docs/` | Engineering notes |
| `insights/` | Standalone owner Insights PWA |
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

Do not promote, rewrite Production, or apply shared SQL without explicit authorization.
