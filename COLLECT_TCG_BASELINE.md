# Collect TCG Current Baseline

<!-- BEGIN AUTOMATED BASELINE STATE -->
## GitHub state

- Development latest non-baseline commit: `fd20a9e20cc8f1041b869c5cd159aaf57f3a216e`.
- Production latest non-baseline commit: `ed79cc9be4980bc92daf7b354064839b88abf661`.
- Production rollback ref: `ed79cc9be4980bc92daf7b354064839b88abf661`.
- Latest local release manifest: [`2026-12-30-v05`](release-manifests/2026-12-30-v05.txt) from `c237128b0048ea7ddd7a20338dc21a35810421a5`.
- Latest local change: `f24b2887b4d8d8aa4ecc579282f0d662e0622b19` · Development 2026-12-30-v06: private Carousell links + Error comparison auto-pick.

This section records GitHub state. The release manifest and workflow results determine validation and deployment status.
<!-- END AUTOMATED BASELINE STATE -->

## Development 2026-12-30-v07 · Rarity field + Carousell rarity detection

Replaces 2026-12-30-v06 for this Development release. The owner add/edit form now has an optional Rarity input with suggestions L, SEC, SR, R, UC, C, SP, P, TR and Promo. The field loads the stored value, including the legacy `Common` value, and saves the trimmed owner entry. A blank entry is stored as null. `collectFields` no longer hard-codes `Common`. `dbToCard` keeps a blank stored rarity as `""`, and `cardToDb` no longer rewrites a blank rarity to `Common`. Existing cards are not bulk-rewritten. Public card details do not print rarity, so a blank value does not render as `undefined`. Tile border colour still falls back to the common colour when rarity is blank.

Carousell `carousellRarity` uses an owner-set stored rarity when it is non-empty and not `Common` (case-insensitive), clipped to 30 characters. Otherwise it derives rarity from whole tokens in the card name: SEC, SR, SP, TR, UC, L or LEADER, R, C, PROMO or standalone P. Hyper Battle codes such as `C399`, `S96` and `C-T1` are ignored because they are not standalone name tokens. An OPCG card code starting with `P-` plus a digit, or the same pattern in the name, maps to Promo. Derived promo uses the label `Promo`. When several tokens match, priority is SEC > SP > SR > L > TR > Promo > R > UC > C. If nothing matches, the Carousell rarity is blank and the SG preview omits that segment without a double separator. The MY title is unchanged because it does not include rarity.

Cache-busting uses `2026-12-30-v07` for the changed module imports, HTML entry, foundation CSS and generated card asset references, and the service worker cache is `collect-tcg-dev-pwa-2026-12-30-v07`.

SQL: Not required. Production is unchanged.

This note is the engineering record for the open review PR. Release packaging and Pages deployment wait for merge. Local `npm run validate` passed 151 Node tests, CSS checks and release contracts. `node --check` passed for the changed JS files. Native Safari and a live owner session were not tested. SQL: Not required.

## Development 2026-12-30-v06 · private Carousell links + Error comparison auto-pick

Replaces 2026-12-30-v05 for this Development release. Owners can store private Carousell MY and Carousell SG listing URLs beside the existing Facebook listing URL. The three values live as marker lines in `public.card_owner_private.notes`: `Facebook listing URL: https://...`, `Carousell MY listing URL: https://...` and `Carousell SG listing URL: https://...`. `splitOwnerPrivateListingNotes` and `ownerNotesWithListingUrls` parse those lines out of the free-text notes and re-append them in that order on save. Clearing one field removes only that marker. Price-negotiability text in the notes is preserved. Legacy notes that contain only the Facebook line still load. MY URLs must be `https://` on `carousell.com.my` or `www.carousell.com.my`. SG URLs must be `https://` on `carousell.sg` or `www.carousell.sg`. The editor shows the two new fields only when owner-private storage is available. Inventory owner filters add With/Without Carousell MY link and With/Without Carousell SG link, loaded lazily from the same owner-only table. Public catalogue columns, SEO pages, sitemap and JSON-LD do not read these marker lines. No SQL migration is required.

Carousell 10-photo auto-pick now keeps the 1st Stage Error comparison photo. Detection previously looked only for `error-comparison` or `hyper-battle-pre-errata-error-comparison` in the image URL. Card `59c00215-b381-4e9f-aeec-97f704ab731b` (`ERROR STRAW HAT CREW`, series `1st Stage`, `S01`) stores 15 photos with generic storage names, and the last photo is the PRE-ERRATA / ERROR vs CORRECT PRINT comparison. Because that filename has no comparison keyword, the photo was treated as a normal eligible image and dropped when 15 photos were trimmed to 10. For a 1st Stage Error card, if no filename match exists, the last image is now treated as the comparison photo, reserved for slot 10, and never duplicated in slots 1–9. Non-Error cards are unchanged. ZIP download still waits for a settled photo selection.

Cache-busting uses `2026-12-30-v06` for the changed module imports, HTML entry, foundation CSS and generated card asset references, and the service worker cache is `collect-tcg-dev-pwa-2026-12-30-v06`.

SQL: Not required. Production is unchanged.

This note is the engineering record for the open review PR. Release packaging and Pages deployment wait for merge. Local `npm run validate` passed 151 Node tests, CSS checks and release contracts. `node --check` passed for the changed JS files. Native Safari and a live owner session were not tested. SQL: Not required.

## Development 2026-12-30-v05 · Carousell lot Character, Set and title outputs

Replaces 2026-12-30-v04 for this Development fix. Generic lot cards named `LOT OF 36` or `LOT 8` no longer produce Character values such as `OF 36`. `carousellCharacterOthers` parses counts from `LOT OF 36`, `LOT 8`, `36 CARD LOT`, `27 CARDS LOT`, `IC LOT (64 CARDS)` and `281 LOT`. Lots with no character names use a descriptive Character such as `Hyper Battle Lot 36 Cards`. Lots with character names keep the names and the count, trimming names rather than the count to stay within 40. Character never starts with `OF`, `THE`, `AND`, `&`, `-` or `(`. Set (Others) keeps the lot series or stage, for example `Grand Line Compilation 1`, `2nd Stage` or `Grand Box 5`. Card Number normalizes lot codes such as `C44, S09, ETC` to `C44 S09 ETC` within 20 characters. The MY title for these lots reads as game, set or stage, year, `36 CARD LOT` and codes, without `OF 36`. The SG preview uses those same fields. Cache-busting uses `2026-12-30-v05` for the marketplace import chain, HTML entry, foundation CSS and generated card asset references, and the service worker cache is `collect-tcg-dev-pwa-2026-12-30-v05`.

SQL: Not required. Production is unchanged.

This note is the engineering record for the open review PR. Release packaging and Pages deployment wait for merge. Local `npm run validate` passed 146 Node tests, CSS checks and release contracts. `node --check` passed for the changed JS files. Live lot fixtures including `LOT OF 36` and `LOT 8` were checked in Node. Native Safari and a live owner session were not tested. SQL: Not required.

## Development 2026-12-30-v04 · Carousell auto-pick fills 10 and ZIP waits for selection

Replaces 2026-12-30-v03 for this Development fix. On a raw 1st Stage Error card with 12 photos including the Error comparison photo, settled `carousellAutoPickPhotos` could stop at 9 after dropping near-duplicates. After excluding PSA cert scans and dropping near-duplicates, auto-pick now tops up with the next eligible photos in website order, then restores previously dropped near-duplicates only as a last resort, until 10 or until eligible photos run out. Photos #1 and #2 stay selected, lot collage and final standalone rules stay in place, and the Error comparison photo stays selected and last, counting toward 10 as 9 plus comparison. The photo picker tracks a settled state: hashing done or timed out, and any saved selection applied. **Download Carousell photos (ZIP)** stays disabled with `Preparing photo selection…` until settled, then downloads exactly the current settled selection. Image load failures time out after `CAROUSELL_PHOTO_HASH_TIMEOUT_MS` so the button cannot stay disabled forever. Cache-busting uses `2026-12-30-v04` for the marketplace import chain, HTML entry, foundation CSS and generated card asset references, and the service worker cache is `collect-tcg-dev-pwa-2026-12-30-v04`.

SQL: Not required. Production is unchanged.

This note is the engineering record for the open review PR. Release packaging and Pages deployment wait for merge. Local `npm run validate` passed 145 Node tests, CSS checks and release contracts. `node --check` passed for the changed JS files. Headless Chromium rendered a synthetic 12-photo raw Error Luffy C02 fixture with `10 / 10 selected`, comparison photo last, and **Download Carousell photos (ZIP)** enabled after selection settled, at 1280×800 and 390×844. Native Safari and a live owner session were not tested. SQL: Not required.

## Development 2026-12-30-v03 · Carousell per-field outputs (SG form)

Replaces 2026-12-30-v02 for this Development change. Owner FB tools Carousell Post (`#/fb-tools?mode=carousell`) now shows per-field copy boxes for the live Carousell SG sell form, which has no editable title and auto-builds `[Grade ·] Character · Card Number · Rarity · Set`. Carousell MY still has an editable Title, so the existing 255-character title box stays and is labelled `Carousell MY title`. Each field has a Copy button, a live `n / max` counter, `maxlength`, and word-boundary clipping: Character (Others) 40, Set (Others) 40, Card Number 20, Rarity 30, Year 15, and for slabs only Grade (Others) 20 and Cert Number 20. Year keeps digits, symbols and spaces only. Character prefers `ERROR` / `1st Stage` then the character name and a short descriptor, and it does not repeat the card number or grade. Set is a concise name such as `Carddass Hyper Battle` or `ST01 PB Storage Box`. A read-only `Carousell SG title preview` composes the SG title from the current field values. Grade and Cert hide for raw cards. Card-only fields hide for giveaways and Collectibles. Cert numbers remain in owner-only `public.cards.grading_private`; they are shown in this owner tool and on card details only in owner mode, and they are not in `CARD_PUBLIC_COLUMNS_BASE`, SEO output, the MY title, the listing description, or the SG preview. Cache-busting uses `2026-12-30-v03` for the marketplace import chain, HTML entry, foundation CSS and generated card asset references, and the service worker cache is `collect-tcg-dev-pwa-2026-12-30-v03`.

SQL: Not required. Production is unchanged.

This note is the engineering record for the open review PR. Release packaging and Pages deployment wait for merge. Local `npm run validate` passed 145 Node tests, CSS checks and release contracts. `node --check` passed for the changed JS files. Headless Chromium rendered a synthetic PSA 10 NAMI fixture with SG preview `PSA 10 · NAMI · ST01-007 · Common · ST01 PB Storage Box`, Grade `PSA 10`, Cert `156757773`, and a raw Error fixture with SG preview `ERROR 1st Stage LUFFY PISTOL · C02 · Common · Carddass Hyper Battle` and hidden Grade/Cert, at 1280×800 and 390×844. Native Safari and a live owner session were not tested. SQL: Not required.

## Development 2026-12-30-v02 · Carousell shipping rules and Character Others

Replaces 2026-12-30-v01 for this Development change. Owner FB tools Carousell Post (`#/fb-tools?mode=carousell`) now generates a shipping listing description. `[Important Notes]` no longer includes `- For both buyer and seller protection, COD only.`; the remaining Important Notes bullets are unchanged. After `[Important Notes]` and before `Thank you for your interest.`, the description includes:

```
[Shipping Rules]
1. Shipping only. No COD or meetups.
2. Item will be reserved only after full payment is received.
3. Shipping fee and method will be confirmed before payment.
4. All items are shipped with tracking, and the tracking number will be shared once shipped.
5. Cards are packed securely to protect them during transit.
6. Please double-check your shipping address. We are not responsible for delays or losses caused by an incorrect address or by courier/customs delays.
```

The Shipping Rules section ends at rule 6. Negotiation rule 3 is now `3. Once a price is agreed, any backout will result in being blacklisted from future dealings.` `Thank you for your interest.`, `Please make an offer so that we may consider it.`, and negotiation rules 1–2 are unchanged. Copy Full Post and Prepare Carousell Post still copy TITLE plus the description; the Character (Others) value is copied separately and is not inserted into the description body. Malay, Chinese, Japanese and Korean Carousell descriptions drop the COD-only Important Notes bullet, use a translated Shipping Rules section with rules 1–6, and include negotiation rule 3 with the same agreed-price backout meaning. The preview now also has a Character (Others) box under Title, with its own Copy button, for Carousell listings that set Character to Others. That value puts character names first, then card code, PSA grade, ERROR and 1st Stage when they fit; lots keep the main names and add the count if there is room; Collectibles and giveaways use the item name and skip card-only terms. Title and Character (Others) both show live counters (`n / 255` and `n / 40`) and use `maxlength`. Carousell MY field limits confirmed on the live sell form are `CAROUSELL_TITLE_LIMIT = 255` and `CAROUSELL_CHARACTER_OTHERS_LIMIT = 40` in `dev/src/features/social/posts-marketplace.js`. Generated titles stay the concise eBay-style optimized title with no padding and no repeated words, and they never exceed 255. Documented later-use constants in the same file are `CAROUSELL_SET_OTHERS_LIMIT = 40`, `CAROUSELL_GAME_OTHERS_LIMIT = 30`, `CAROUSELL_CARD_NUMBER_LIMIT = 20` and `CAROUSELL_YEAR_LIMIT = 15`; those four are not wired to the preview. The template is source-only in `buildCarousellPostText`. `collect_tcg_carousell_post_prefs_v1` stores only editable Product Details, not the fixed caution, notes, shipping or negotiation copy. No Supabase row holds this template. Carousell Post now shows every selected-card photo as a thumbnail with a checkbox, auto-ticks 10 (`CAROUSELL_PHOTO_LIMIT`), shows an `x/10 selected` counter, and lets the owner swap photos without ticking more than 10. Smart auto-pick keeps website photos #1 and #2, never includes PSA cert-scan images on slabs, always selects the 1st Stage Error comparison photo last, drops near-duplicates by client-side dHash when the image can be read, then drops extra angles from the end. Lots keep collage photos (`collage`/`grid`/`multi-card` in the URL, otherwise early photos) and keep the final standalone photo last before the comparison photo. **Download Carousell photos (ZIP)** uses the current ticks, Logo-only watermarking from the eBay helpers, website order, comparison last, and `01`–`N` names. The preview shows `10 of 22 photos` when trimmed and `7 photos` when not. **Save selection** stores the ticks in owner-browser `localStorage` key `collect_tcg_carousell_photo_selection_v1`; **Reset to auto-pick** clears that card. `public.cards.grading_private` is an owner-only jsonb array of `{company, grade, cert}` rows aligned to `grading`, read by `get_owner_cards` and rewritten as that same array on owner save. It is not in `CARD_PUBLIC_COLUMNS_BASE` or SEO output. Storing `carousellPhotoSelection` there would change the array shape and break cert reads, so this release does not write Supabase. A later owner-only column or table would be needed for cross-device persistence. Giveaway Carousell ZIPs are also capped at 10. Downloads are read-only and do not change stored card images. Facebook, eBay, About Us, card-details purchase copy and other storefront COD mentions are unchanged. Cache-busting uses `2026-12-30-v02` for the marketplace import chain, HTML entry, foundation CSS and generated card asset references, and the service worker cache is `collect-tcg-dev-pwa-2026-12-30-v02`.

SQL: Not required. Production is unchanged.

This note is the engineering record for the open review PR. Release packaging and Pages deployment wait for merge. Local `npm run validate` passed 144 Node tests, CSS checks and release contracts. `node --check` passed for the changed JS files. Headless Chromium rendered a synthetic PSA 10 NAMI fixture with title `ONE PIECE PB Storage Box 2024 NAMI ST01-007 PSA 10`, Character (Others) `NAMI ST01-007 PSA 10`, live counters `50 / 255` and `20 / 40`, a 12-photo thumbnail grid with `10 / 10 selected`, **Download Carousell photos (ZIP)** with `10 of 12 photos`, and a description containing `[Important Notes]`, `[Shipping Rules]` rules 1–6 and the updated negotiation rules, at 1280×800 and 390×844. Native Safari and a live owner session were not tested. SQL: Not required.

## Development 2026-12-30-v01 · Carousell title section and COD rules removal

Replaces 2026-12-28-v02 for this Development change. Owner FB tools Carousell Post (`#/fb-tools?mode=carousell`) now shows a Title field above the listing description, with its own Copy title button. Titles reuse the existing eBay listing title builder for game, year, set/stage, character name, card code, ERROR and Collectible handling, then add grade such as `PSA 10` for graded cards, keep English/Latin letters only, drop repeated words, and truncate at word boundaries. Carousell does not publish an official title character limit in its listing rules or College guidance, so the generator uses the same 80-character cap as eBay. Copy Full Post and Prepare Carousell Post copy the title separately above the description; the description still starts with `NO TRADE, ONLY SELL` and `[Product Details]`. The numbered COD / meet-up rules block is removed from English and localized Carousell descriptions. Giveaway prizes and Dev-only Collectibles use the same title path, and Collectibles omit card-only code and grade terms. The generator remains owner-only and read-only, and Card Owner, Holding Strategy, cost and partner names stay out of the generated text. eBay Listing, Single Card Post and other generators are unchanged. Cache-busting uses `2026-12-30-v01` for the marketplace import chain, HTML entry and generated card `main.js` references, and the service worker cache is `collect-tcg-dev-pwa-2026-12-30-v01`.

SQL: Not required. Production is unchanged.

This note is the engineering record for the open review PR. Release packaging and Pages deployment wait for merge. Local `npm run validate` passed 140 Node tests, CSS checks and release contracts. `node --check` passed for the changed JS files. Headless Chromium rendered a synthetic PSA 10 NAMI fixture with title `ONE PIECE PB Storage Box 2024 NAMI ST01-007 PSA 10`, a Copy title button, and a description that starts with `NO TRADE, ONLY SELL` / `[Product Details]` and contains no COD rules, at 1280×800 and 390×844. Native Safari and a live owner session were not tested.

## Development 2026-12-28-v02 · Collectibles listing type

Replaces 2026-12-28-v01 for this Development change. Inventory can now list non-card TCG items as a fourth format, `Collectible`, beside Raw, Graded and Sealed. `public.cards.format` and `grading` have no CHECK constraints, live grading values are JSON arrays, and public SEO/private-route RPCs read `grading` as an array (`grading->0->>'company'`). Collectible subtype, dimensions and custom specs are stored in that public array as `[{ collectible: { subtype, dimensions, specs: [{ label, value }] } }]`. `grading_private` stays empty for Collectibles so certificate data is not reused. Existing Raw, Graded and Sealed rows keep their current array-of-grades shape. Inventory and Sold add a Collectibles category pill that works with franchise filters, Vintage, Newly Added, Trending, Listed on eBay, search and sort. Add/Edit hides card-only code and grading fields for Collectibles and shows subtype, dimensions and repeatable custom specs. Tiles show a condition + COLLECTIBLE badge and a Set/Series · Year subtitle when there is no card number. Detail, SEO and eBay output include Collectible specs and omit empty card-only rows. Logo-only watermarks stay on the existing photo path. Active filters remain `position: relative; top: auto` above the card grid. Cache-busting uses `2026-12-28-v02`, and the service worker cache is `collect-tcg-dev-pwa-2026-12-28-v02`.

SQL: Not required. Production is unchanged.

This note is the engineering record for the open review PR. Release packaging and Pages deployment wait for merge. Local `npm run validate` passed 137 Node tests, CSS checks and release contracts. `node --check` passed for the changed JS files. Headless Chromium at 390×844 measured Collectibles `activeFiltersBar.bottom=449` and `firstCard.top=456` with `position: relative` and no overlap. Desktop 1280×800 measured `bar.bottom=512` and `firstCard.top=519`. Synthetic fixture checks covered the Collectibles pill, tile badge `MP` / `COLLECTIBLE`, subtitle `3rd Stage · 1999`, detail Subtype/Dimensions/Custom Specs, Add form toggling, and eBay item specifics. Native Safari and a live owner session were not tested.

## Development 2026-12-28-v01 · Active filters stay above the card grid

Replaces 2026-12-27-v03 for this Development fix. On mobile Inventory and Sold, tapping a category such as Newly Added showed `Active filters: Category: New × Clear all` overlapping the first row of cards, with an empty gap between the search/SORT/FILTERS/USD controls and the grid. The Active filters bar is `position: relative` so it stays in document flow, but a leftover safe-area rule still applied `top: calc(var(--mobile-header-h) + var(--safe-top))`. That offset moved the bar down by the sticky header height without reserving extra layout space, so the chips painted over the cards. The bar now keeps `top: auto` and remains in normal flow, pushing the grid down for one chip or a wrapping chip row, including direct `?quick=` URLs, reload, Clear all, and returning from Card Details. Sticky header and controls, iOS safe-area padding, and Sold layout are unchanged. Cache-busting uses `2026-12-28-v01` for JS, `filters=2026-12-28-v01` on `02-components.css`, and service worker cache `collect-tcg-dev-pwa-2026-12-28-v01`.

SQL: Not required. Production is unchanged.

This note is the engineering record for the open review PR. Release packaging and Pages deployment wait for merge. Local `npm run validate` passed 130 Node tests, CSS checks and release contracts. `node --check` passed for the changed JS files. Headless Chromium at 390×844 measured Newly Added `activeFiltersBar.bottom=449` and `firstCard.top=456` (gap 7px, no overlap). Wrapped chips grew the bar to height 171 with `bar.bottom=569` and `firstCard.top=576`. Clearing with × or Clear all restored the 8px controls-to-grid gap. Direct `?quick=new`, reload, Card Details return, simulated `--safe-top: 59px`, and Sold Raw all kept `bar.bottom <= firstCard.top`. Desktop 1280×800 Newly Added measured `bar.bottom=512` and `firstCard.top=519`. Native Safari and a live owner session were not tested.

## Development 2026-12-27-v03 · Background-agnostic Logo-only corner placement

Replaces 2026-12-27-v02 for this Development change. Logo only (`watermark_style === 'logo'`) still places the Collect TCG logo automatically when the owner has not used Move watermark. The renderer no longer assumes a dark mat and no longer extends the canvas. It box-smooths the photo into coarse blocks so woven-mat texture and small glare highlights average out, then flood-fills open background from smooth border blocks using local homogeneity, macro-gradient and saturation-structure checks. Colorful or structured card corners stay foreground even when a close-up card occupies two or three edges. The four corners are scanned at the normal logo size first, then the logo scales down within a readable range until it fits a clear corner with padding and zero card overlap. If even the minimum readable size cannot fit, the photo is left completely unwatermarked at the original dimensions. Photo Editor Logo only, bulk Logo only, and Generate eBay Post / eBay Listing Logo-only downloads all use this path. Move watermark still honors an explicit owner position. Hide PSA info, Undo hide, rotation, and mode switching still redraw from the clean stored original, so repeated switches do not stack logos. Original-marked photos and Error comparison photos, including filenames or URLs containing `error-comparison` or `Hyper-Battle-Pre-Errata-Error-Comparison`, stay unwatermarked in eBay generator downloads. Website display photos and Facebook downloads are unchanged. Cache-busting uses `2026-12-27-v03`, and the service worker cache is `collect-tcg-dev-pwa-2026-12-27-v03`.

SQL: Not required. Production is unchanged.

This note is the engineering record for the open review PR. Release packaging and Pages deployment wait for merge. Local `npm run validate` passed 130 Node tests, CSS checks and release contracts. `node --check` passed for the changed JS files. Headless Chromium rendered Zakwan's three S01 photos with the logo in an open mat corner and original dimensions: full-card photo bottom-right at scale 1, top-left close-up top-left at scale 0.84, top-right close-up top-right at scale 1. A synthetic wood-table card placed the logo in the bottom-right with zero card overlap. The 6-card grid stayed completely unwatermarked at 1200×900. Native Safari and a live owner session were not tested.

## Development 2026-12-27-v02 · Automatic non-overlapping Logo-only placement

Replaces 2026-12-27-v01 for this Development change. Logo only (`watermark_style === 'logo'`) now places the Collect TCG logo automatically when the owner has not used Move watermark. The renderer samples the photo's dark-mat border and scans all four corners, preferring top-right, then the cleanest remaining clear corner. A corner is used only when the logo box plus safety padding is open dark-mat space, with color, luminance and edge checks so card edges, sleeves, dark backs, foil glare and PSA labels count as card pixels. If every corner is occupied, the canvas grows by a slim bottom strip filled with the sampled dark-mat color, or `#1a1b1e` when no dark mat is found. The original photo is copied intact above that strip and the logo is drawn on the strip. Photo Editor Logo only, bulk Logo only, and Generate eBay Post / eBay Listing Logo-only downloads all use this path. Move watermark still honors an explicit owner position. Hide PSA info, Undo hide, rotation, and mode switching still redraw from the clean stored original, so repeated switches do not stack logos or extra strips. Original-marked photos and Error comparison photos, including filenames or URLs containing `error-comparison` or `Hyper-Battle-Pre-Errata-Error-Comparison`, stay unwatermarked in eBay generator downloads. Website display photos and Facebook downloads are unchanged. Cache-busting uses `2026-12-27-v02`, and the service worker cache is `collect-tcg-dev-pwa-2026-12-27-v02`.

SQL: Not required. Production is unchanged.

This note is the engineering record for the open review PR. Release packaging and Pages deployment wait for merge. Local `npm run validate` passed 123 Node tests, CSS checks and release contracts. `node --check` passed for the changed JS files. A Chromium fixture rendered a synthetic single card on a dark mat into the empty top-right corner with no added strip, and rendered the real 6-card grid with all four corners occupied, a matching bottom strip, and the logo clear of every card. Error comparison downloads stayed unwatermarked. Repeated Logo only → Logo + CTA + QR → Logo only → Original switching kept `switchDiff = 0` and restored the original dimensions. Native Safari and a live owner session were not tested.

## Development 2026-12-27-v01 · Logo only watermark and eBay Logo-only downloads

Replaces 2026-12-26-v02 for this Development change. The Add/Edit card photo editor now offers **Logo only** beside Logo + CTA + QR, CTA + QR only, and Original. Logo only draws the Collect TCG logo with no CTA banner, URL or QR code. Mode switching, Move watermark, Hide PSA info / Undo hide, and rotation always redraw from the clean original, including any PSA privacy mask and the session logo position. Per-card and all-listing bulk controls include Logo only. Saved style `logo` is stored on `card_image_variants.watermark_style`. Generate eBay Post / eBay Listing downloads render each photo from the stored clean original with the logo only, keep Hide PSA masks, use the default logo corner because watermark position is not saved after the editor session, omit CTA/URL/QR and the Inventory QR file, and do not reuse a website Logo + CTA + QR or Logo only display file. Website listing photos keep the owner's saved mode. Facebook generator downloads are unchanged. Cache-busting uses `2026-12-27-v01`, and the service worker cache is `collect-tcg-dev-pwa-2026-12-27-v01`.

SQL is required. Live `card_image_variants_watermark_style_check` currently allows only null, `full` and `website`. No RPC reads `watermark_style`. Shared migration `migrations/2026/2026-12-27-v01-CARD-IMAGE-WATERMARK-LOGO.sql` adds `logo`. It was not applied in this work. Until it is applied, saving a Logo only photo on the shared database will fail the check constraint. Production is unchanged.

This note is the engineering record for the open review PR. Release packaging and Pages deployment wait for merge. Local `npm run validate` passed 111 Node tests, CSS checks and release contracts. Syntax checks passed for the changed JS and HTML. A Chromium fixture rendered a synthetic PSA-masked original, Logo only, Logo + CTA + QR, and a moved Logo only mark. Pixel checks confirmed the logo is drawn, the CTA/QR band stays unchanged on Logo only, Move watermark relocates the logo, and redrawing from the original does not stack marks. Native Safari, a live owner session, and applying the SQL constraint were not tested.

## Development 2026-12-26-v02 · iOS PWA safe areas

Replaces 2026-12-26-v01 for this Development fix. The installed iPhone PWA keeps `viewport-fit=cover` and `black-translucent` so the dark header paints behind the status bar and Dynamic Island. Safe-area CSS variables now pad the sticky header, desktop premium nav, MORE menus, card-details and owner modals, image lightbox, filter/sort sheets, mobile enquiry bar, PWA install banner, and home-indicator spacing. Insets resolve to `0px` in normal desktop and mobile browsers. The mobile header is sticky so nav links and the logo stay below the Dynamic Island while scrolling. `html`/`body` use `overflow-x: clip` so sticky headers remain pinned. Card-details overlays sit above the mobile header so Close stays tappable. Cache-busting uses `2026-12-26-v02`, and the service worker cache is `collect-tcg-dev-pwa-2026-12-26-v02`. Exclude User Insight, `insights_excluded=1`, `#/analytics-exclude`, and network-only HTML/Supabase/API rules are unchanged. No SQL or Production change. Local `npm run validate` passed 110 Node tests, CSS checks and release contracts. Chromium PWA checks at 1280×800 and 390×844 confirmed zero-inset header geometry, then simulated `--safe-top: 59px` and `--safe-bottom: 34px` and verified header, nav, logo, MORE, card details, lightbox close, enquiry controls, install banner and `#/analytics-exclude`. Native iOS Safari standalone install was not tested. This note is the engineering record for the open review PR; release packaging and Pages deployment wait for merge.

## Development 2026-12-26-v01 · Installable PWA

Replaces 2026-12-24-v01. Development can be installed as a standalone Collect TCG app from `/Collect_TCG_Dev/dev/`. The manifest, branded 192/512/maskable/180 icons, iOS and Android meta tags, scoped service worker, and dismissible Install prompt are on Dev only. HTML navigations and Supabase/API traffic stay network-only so availability, sold status and prices are not served stale. Exclude User Insight is applied before any visit or card-view event. An already-excluded browser publishes a non-secret `insights_excluded=1` install start URL so an isolated PWA can inherit exclusion without sharing pairing codes. Android Chrome usually shares storage with the installed app; iOS Safari standalone storage is isolated, so an already-excluded iPhone user may need to open the exclusion page or scan the QR once inside the installed app if the install start URL did not carry the marker. No SQL or Production change. [PR #5](https://github.com/collecttcg/Collect_TCG_Dev/pull/5) merged at `e62a916c9e7e4cad096d9a7997671e7fe1688f32`. Source commit `a66f89dfc54702693d995a2975c3788dbfbc3992`. [Dev validation](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51958234783) passed, including 108 Node tests and Chromium PWA checks at 1280 and 390. [SEO refresh](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51958234834) and [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51958401661) succeeded on `f53832b4c39b511aa5c20b13504425955f032b75`. Live Dev returned HTTP 200 for the manifest, `sw.js`, and all four icons; the service worker registered at `/Collect_TCG_Dev/dev/`; public Owner controls stayed hidden; inventory and hash-route card details opened. The `insights_excluded=1` marker stored exclusion, stripped itself from the URL, and recorded no visit or card-view analytics requests. `#/analytics-exclude` opened in a simulated standalone session. [Manifest and SHA-256](release-manifests/2026-12-26-v01.txt). Full ZIP `91830dddb8f81355da389251b4e581dcfac24d259abe75f4ab79b8a548d84f23`. Patch ZIP `acdf3d2540cd1686e305d8781f74efec95d012f4b129b6f9c83888e191f4aea4`. Live home still logs a pre-existing `seo-slugs.json` 404 and fallback card-query 401s before the catalogue loads. Generated SEO card pages still use `<base href="/Collect_TCG_Dev/">`, so those static URLs do not load `/dev/` assets. Native iOS Safari and Android Chrome install, and a live owner session, were not tested. SQL: Not required.

Refactoring:
- Reviewed: PWA startup, service worker, analytics exclusion, and the missing sidebar count node.
- Refactoring performed: `updateSidebarFooter` now returns when `#sfCount` is absent.
- Reason: the missing node threw on every successful catalogue route and blocked a clean console check.
- Files affected: `dev/src/app/routing.js`.
- Deferred refactoring: extract PWA registration and exclusion install-marker helpers out of startup and analytics.

## Development 2026-12-24-v01 · URL-free Facebook Drop

Replaces 2026-12-23-v03. Smart Mix defaults to eight available picks (saved limits and manual order retained), targeting half with normalized eBay links. Mixes buyer activity, linked listings, new arrivals, affordable and premium cards. Regenerate without changing the full selection. Successful copies record featured IDs in local browser storage for seven-day rotation, not a record of Facebook publication. Drop captions show Listed on eBay, a search prompt and no links. Retain individual price terms, Full List and category ZIPs. No SQL or permission changes. Local syntax and simulated selection/copy checks passed. [Dev validation](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51588719418) passed at e2c50f450e03a8a78bd23cb00f571247c5c83eac after updating English and Chinese footer expectations. All 100 tests passed, Chromium fixtures at 1280 and 390 covered Smart Mix, clipboard, owner gating and collage ZIPs. Full and patch ZIPs passed integrity checks. [Manifest and SHA-256](release-manifests/2026-12-24-v01.txt). [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51588940450) succeeded on 78f7a30eabe4281979b870c6c134fd20ba34fd96 with all eight non-baseline release files confirmed unchanged. Safari and live inventory not tested. Prior Dev HEAD 834dfa3819de73f462a0a86146fff323f1434708.

## Development 2026-12-23-v03 · Compact Facebook Drop ZIP

Replaces 2026-12-23-v02. Speed up Facebook Drop preparation with compact JPEG posters and cap the complete ZIP at 20 MB. Both Drop controls retain grouping, caption and 56-item pagination. Render at 2160 × 2700, quality 0.84, STORE in JSZip, then reduce only oversized archives using the encoded posters. Display actual MB. Standalone PNG, Full List and eBay unchanged. No SQL, authorization or analytics changes. Synthetic tests only. Native Safari and live inventory not tested. [Release checks](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51333516515) and [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51333716245) passed. Source ef9ff71d, deployed bb561318. Chromium verified real JSZip downloads at 1280 and 390 px, a simulated oversized first pass, JPEG size reduction and retained PNG dimensions. Local 376-listing grouping passed. Both release ZIPs passed integrity checks. Promoted to Production 2026-12-23-v02. Rollback ref c00bd8ff.

## Development 2026-12-23-v02 · Facebook Drop inventory posters

Replaces 2026-12-23-v01. Group Facebook Drop posters by game into Slabs and Raw & Sealed using every selected listing. Both Drop buttons use the shared trophy portrait renderer with up to 56 first photos per page, preserving order within each group. Missing photos count as skipped. The short caption, Full List and eBay exports retain their rules. No SQL, permissions or tracking changes. Local JS syntax and synthetic 376-listing grouping checks passed. Browser fixtures use mocked photos and ZIP adapter. Native Safari and live owner inventory not tested. [Release checks](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51317339696) and [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51317545653) passed. Source db03594a, deployed ac04a2ef. All six frontend files matched. Chromium at 1280 and 390 px generated four PNG posters from 60 available images with two skipped. Both package ZIPs passed integrity checks. Promoted to Production 2026-12-23-v01. Rollback ref 1c391047.

## 2026-12-23 · PSA automatic retrieval test

The requested behavior is automatic retrieval and saving, without manual entry or an extension. Dev-only Supabase diagnostic psa-grade-lookup-dev tested a public example certificate with the existing server-side token. PSA GetByCertNumber returned HTTP 403, "Access to this API is limited to approved customers." No SpecID returned, so GetPSASpecPopulation could not be tested. Diagnostic retired with v4 returning 410, verified. No inventory certs sent, no card writes, migrations, schedules, Production deployment or application release. Existing refresh-psa-pop untouched. Do not treat the entry tool as automated. Confirm authorized free API access and grade semantics before enabling batch writes.

## Development 2026-12-23-v01 · Extension-free PSA POP entry

Replaces 2026-12-22-v01. In Owner Inventory Tools → Bulk Edit → PSA POP Updates, enter or paste Cert, POP, Higher rows, review matching slabs, then save. Preserves existing Tampermonkey controls. Deduplicates writes per listing, checks fresh owner grades and certs before updating public grading and the edit timestamp only. Existing RLS retained. No SQL, Edge Function, schedule or Production changes. No automatic API retrieval added. Prior Dev HEAD e64d5dfc. Local syntax and synthetic unit checks passed. Dev source e7033846. [Validation](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51282220434) passed all 100 tests, Chromium entry and review at 1280 and 390 px, and both ZIP integrity checks. [Pages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51282466971) deployed dc98c44e. All nine committed files matched the reviewed changes. Read-only verification found 170 PSA entries in 159 listings with timestamps. Writes were simulated. Existing automated refresh still requires the helper. No live owner writes or native Safari tests.

## 2026-12-22 · Owner-only Collection

Approved shared migration 2026-12-22-v01-OWNER-COLLECTION.sql applied and verified. Anonymous and non-owner authenticated roles returned 491 other cards and zero Collection rows, game order or card order. Owner role read all 105 NFS rows including 10 drafts and 95 live ordering entries. Public SEO and trending returned no Collection listings. Public media URLs remain unchanged. Preserve the privacy policy on frontend rollback. Verified with database roles and local fixtures. Native Safari and live owner login were not exercised.

[Production release](https://github.com/collecttcg/Collect_TCG/actions/runs/51052203270) and [Pages deployment](https://github.com/collecttcg/Collect_TCG/actions/runs/51052293584) passed. Release commit 41d52e9f, generated source 56d5cb22 and verified rollback 0b156cf4. Checked all 23 committed files, Chromium at 320, 390, 430 and 1280 px, access and recommendation fixtures, both ZIPs and deployed file comparisons. All 95 prior Collection slugs removed from sitemap and zero NFS IDs among 491 public slugs. SQL applied separately through Supabase before the workflow.

## Development 2026-12-22-v01 · Owner-only Collection

Replaces 2026-12-20-v02. Sold and About Us replace Collection and Sold in the primary navigation. Verified desktop and mobile owners retain Collection via More. Public and Buyer Preview exclude NFS cards from listings, details, suggestions and generated SEO. Preserves Dev-only Inventory rearrange removal. Syntax, local route/visibility fixtures and SEO self-test passed. Source 31b83521. [Validation and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51049785457), [SEO](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51049785885) and [Dev Pages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/51050023126) succeeded. 97 Node tests and Chromium at 320, 390, 430 and 1280 px passed. Fixed the owner showcase fixture and removed private links from empty states and post templates. No Collection IDs among 491 Dev SEO slugs. Both ZIPs integrity checked. Shared migration 2026-12-22-v01-OWNER-COLLECTION.sql prepared, initially pending approval, subsequently applied as recorded above. Anonymous reads still returned 95 live NFS rows from cards and public SEO. 10 further NFS rows are drafts. Existing public media URLs unchanged. Production promotion initially held for shared access controls. Prior Dev HEAD c743f01e. Native Safari and live owner sessions not exercised.

## Development 2026-12-20-v02 · Remove Rearrange Inventory

Replaces 2026-12-20-v01. Removed manual Inventory rearranging on desktop and mobile. Kept mobile logout, Collection rearranging and collage, Custom Order, saved positions and automatic new-card placement. No SQL, backend or Production changes. Previous Dev source af027138. The initial Node test required a browser DOM. After isolating the shell fixture, [Dev validation](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/50605273375) and [SEO](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/50605273389) passed. Verified owner/public shell controls, Chromium public inventory at 320, 390, 430 and 1280px and both ZIPs. [Pages deployed](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/50605367148) at dd9e1922. Native Safari and live owner sessions were not exercised.

## 2026-12-20 · Shared Inventory custom order

One-time data update for Dev and Production in public.inventory_card_order. Applied the new-card placement comparator within each game, preserving ties and game positions. Updated 324 of 358 available listings. Read back all 358 positions through get_inventory_card_order and verified exact match. Only changed sort_order and updated_at for moved rows. No schema, RLS, application, or deployment changes. The owner has a private before/after CSV for rollback. No live browser session used.

## Development 2026-12-20-v01 · Remove listing notice

Replaces 2026-12-17-v01. Removed the gold USD 6,000+ note from listing tiles and details, the amount from the card shipping reminder and unused alert handlers. Kept the price calculation, owner Insights threshold, contact options, About Us policy and post templates. No SQL or backend change. [Dev validation](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/50506085987) and [Dev Pages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/50506166788) passed. Promoted to Production 2026-12-20-v01 over 2026-12-17-v01. [Production release](https://github.com/collecttcg/Collect_TCG/actions/runs/50506272412) and [Pages](https://github.com/collecttcg/Collect_TCG/actions/runs/50506424655) passed. Production rollback advanced from ee954767 to 2ef73c61. Both builds passed ZIP integrity and Chromium fixtures at 320, 390, 430 and 1280px with $6,000 and $7,500 prices, links and contact controls. Native Safari and live owner sessions were not tested.

## Development 2026-12-17-v01 · eBay listing photos download as originals

Replaces 2026-12-14-v01. Prepare eBay Listing and Download Images (.ZIP) on the eBay Listing generator put each photo's stored original in the ZIP and leave out the separate Inventory QR image. Website listing photos stay watermarked. Facebook single-card ZIPs still use the displayed photos, the sold ribbon when the listing is sold, and the Inventory QR. Carousell, card-details listing ZIPs, card-list ZIPs and the QR Generator are unchanged. No SQL, backend or Production changes. Previous Dev source 28739dd6. [PR #4](https://github.com/collecttcg/Collect_TCG_Dev/pull/4) merged at `0f5cddfbaedfafa2a2bb7b47025ee4aee133ea58`. [Dev release](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/49842143098) passed, [SEO refresh](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/49842142914) passed, and [Pages deployed](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/49842341248) at `1077d52a1`. Live Dev `index.html`, the eBay ZIP module, card details, and a generated card page matched that commit. [Manifest](release-manifests/2026-12-17-v01.txt). Full ZIP `f2c0399c14b24f28d905898e52f1b86a3d4238954aee5bab78b7bf7c576f9dd4`. Patch ZIP `76abbe17a269f7c09bc2a2ffbaf94957cadc62206c470da107e74d17e7dc3747`. The package commit message still says 2026-12-14-v01; the manifest file is the 2026-12-17-v01 record. A local run of the shared ZIP for card `cd7919ea-fa0b-4c68-8013-87196e7080d5` wrote `01 - CARD GAME TREASURE SHEET SEALED UNPEELED.jpg` and `02 - CARD GAME TREASURE SHEET SEALED UNPEELED.jpg`. Both eBay files matched the stored originals by SHA-256 and differed from the watermarked display files. That eBay ZIP contained no Inventory QR file. The Facebook ZIP for the same card kept the watermarked display bytes. Node could not encode the Facebook Inventory QR because the browser QR library was absent; the unchanged browser path still appends it. Native Safari and a live owner click were not exercised. Production unchanged.

Refactoring:
- Reviewed: the shared single-card ZIP used by eBay, Facebook, Carousell and card details.
- Refactoring performed: both eBay buttons call one helper that asks the shared ZIP for originals and no inventory QR.
- Reason: the two eBay buttons had to keep the same download rules without changing the Facebook path.
- Files affected: `dev/src/features/social/posts-marketplace.js`, `dev/src/features/cards/details.js`, `dev/src/services/catalogue.js`.
- Deferred refactoring: splitting the shared ZIP builder out of card details would touch Facebook, Carousell and the public listing download.

## Production promotion of Development 2026-12-14-v01

Production 2026-12-14-v01 promoted the mobile eBay button over 2026-12-13-v01. No SQL or backend change. [Production validation](https://github.com/collecttcg/Collect_TCG/actions/runs/49243421420) passed, including synthetic Chromium at 320, 390, 430 and 1280px, contact sheet, link removal on next unlinked card, both ZIP integrity checks and deployed file comparisons. [Pages deployed](https://github.com/collecttcg/Collect_TCG/actions/runs/49243579895) and production-last-known-good advanced to 8a0203a6. Native Safari, external eBay navigation and live owner sessions were not exercised.

## Development 2026-12-14-v01 · Mobile eBay purchase action

Replaces 2026-12-13-v01. The fixed mobile purchase bar mirrors the available card's validated inline eBay link beside Contact to Buy. Cards without the link keep the existing bar. Removed links lose the destination as details change. No SQL, backend or Production changes. Previous Dev source d4f2639c. [Dev release](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/49242823114) passed with both ZIP integrity checks and synthetic Chromium checks at 320, 390, 430 and 1280px. Mobile tested the destination, side-by-side layout, contact sheet and removal on next unlinked card. Desktop kept the inline link. [Pages deployed](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/49242993137) at aa506ee3. Native Safari, live owner sessions and external eBay navigation were not tested. Production unchanged.

## Production promotion of Development 2026-12-13-v01

Production 2026-12-13-v01 promoted the Dev grid change over 2026-12-12-v01. No SQL or backend changes. [Production release](https://github.com/collecttcg/Collect_TCG/actions/runs/49001849770) passed including Chromium at 390px and 1280px with a saved compact preference, owner isolation, both ZIP integrity checks and deployed file comparisons. [Pages deployed](https://github.com/collecttcg/Collect_TCG/actions/runs/49001941613) and production-last-known-good advanced to 01859239. Native Safari and live owner sessions were not tested.

## Development 2026-12-13-v01 · Listing grid

Replaces 2026-12-12-v01. Removed the shared Compact View / Grid View control, event handling and local preference helpers. Existing saved values are ignored and left intact. Standard grid and responsive mobile styling remain. No SQL, backend or Production change. Previous Dev source 75d6cbd8. The first validation caught three obsolete function-map entries. Updated the map and registry test. [Dev release](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/49001373450) passed on rerun including the 390px and 1280px Chromium fixture with a saved compact preference, sorting, reload, grid and page-size checks, and both ZIP integrity checks. [Pages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/49001469908) deployed e88b4a80. Synthetic data only. Native Safari and live owner sessions were not tested.

## Production promotion of Development 2026-12-12-v01

Production 2026-12-12-v01 promotes the Dev Reviews fix over 2026-12-10-v03. No SQL or backend changes. [Production validation](https://github.com/collecttcg/Collect_TCG/actions/runs/48986946389) passed, including synthetic Chromium checks at 390px and 1280px, owner isolation, both ZIP integrity checks and deployed file comparisons. [Pages deployment](https://github.com/collecttcg/Collect_TCG/actions/runs/48987057469) succeeded. Verified production-last-known-good at 1bc250b2. Native Safari and live owner sessions were not tested.

## Development 2026-12-12-v01 · Reviews connection status

Replaces 2026-12-10-v03. Reviews retries a rejected account status check once after refreshing the owner session. Only a complete status response enables account actions. Failed checks display a sign-in or retry message. The daily schedule and saved eBay grants are unchanged. No SQL or Edge Function deployment required. Local Node fixtures exercised success, recovery, denial, missing rows, offline and public states. [Dev validation](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/48986405620) passed including Chromium fixtures at 390px and 1280px and integrity checks for both [packages](release-manifests/2026-12-12-v01.txt). [Pages deployed](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/48986494431) at ef0503f. Previous Dev source 34ccdd7d. Production rollback remained a30734ed. Live owner credentials and native Safari were not tested. Production unchanged.

## Production promotion of Development 2026-12-10-v03

Production 2026-12-10-v03 promotes the shopping Compare removal over Production 2026-12-10-v02. Dev release run 48551379927 and Production run 48551932236 passed. Chromium fixtures at 390px and 1280px exercised Favorite and card opening and confirmed Compare controls were absent in both builds. Native Safari was not tested. Production deployed assets matched the release, both environments produced integrity-checked full and patch ZIPs, and the Production rollback branch matched main at `a30734eda8dcd1ef24c3fcf3e9485bb6afc1efd1`. No SQL required. The Dev release script runs via bash; its executable file mode was restored after packaging.

## Development 2026-12-10-v03 · Remove shopping Compare

Retires the card tile Compare control, selection tray, comparison modal, keyboard handlers and selection state across desktop and mobile. Favorites, card details and image export grade/condition labels are retained. No SQL required. Replaces 2026-12-10-v02.

## Production promotion of Dev 2026-12-10-v02

Production 2026-12-10-v02 promotes the Owner Insights redesign from Dev `5ddc6e5b3fbe565c7f094d29b91851d01979c804` over Production 2026-12-10-v01. Release run 48491136512 passed the mobile and desktop Chromium fixtures, public access guard, package integrity checks and deployed file checks. Production main and production-last-known-good matched at `35f94a0e6bdacff959c31c661c563fffb11226da` after release. No SQL required. Native Safari and a live Owner session were not exercised.

## Development 2026-12-10-v02 · Owner Insights overview

The Owner Insights landing view shows website visits, qualified card views, favorites added, contact actions and Recently Viewed Cards. Five cards appear initially. Older activity and detailed reports expand on demand. Data Health contains the existing reset control. Existing filters, collection, authorization and database policies are retained. No SQL required. Release checks cover mobile and desktop Chromium fixtures. Native Safari and a live Owner session were not exercised.

Production 2026-12-10-v01 promoted Dev 2026-12-10-v01 at `a6b5d8f86c41385c1653eebad9c3c900f2aa61e8` for the eBay condition wording. Production deployment and package checks passed in run 48461380557. Main and production-last-known-good matched at `951c19cff1d1bedf985f40a529fc2b09a4f8009a` after the release.

## Development 2026-12-10-v01 · eBay condition requests

Generated Item Details invite buyers to identify an area of concern and request close-up photos or a short video to assess condition before purchase. Raw, graded and sealed descriptions retain their own disclosures. Copy-only change, no SQL. The release workflow records validation and package checksums in the immutable manifest. Native Safari and live eBay posting were not exercised.

## Production promotion of Development 2026-12-08-v03

Production 2026-12-08-v01 promotes this Development release (`251cc6d84b8da097885392260d11102178689af0`) over Production 2026-12-07-v01. The Owner Overview, four-group Inventory Tools, Buyer Messages redirect and per-photo watermark style are on Production. SQL status remains applied and verified (shared, applied 2026-12-08 before promotion). Production did not run the migration again.

Production release, SEO refresh, baseline reconcile and the final Pages deployment succeeded. Live Production files matched manifest commit `126cc6be40ef2b86b066ed7e4f6319f8a3479f12`, and `production-last-known-good` advanced there from `42596d68785e85e8116543fe3bc02307fec02d79`. [Production release](https://github.com/collecttcg/Collect_TCG/actions/runs/47987873991). [Production manifest](https://github.com/collecttcg/Collect_TCG/blob/main/release-manifests/2026-12-08-v01.txt). Native Safari and a live owner session were not exercised.


## Development 2026-12-08-v03 · Per-photo watermark choice

Owner Add/Edit keeps CTA + QR only and Logo + CTA + QR on each photo after save and reopen. The choice is stored on `card_image_variants.watermark_style`. Original clears it. A watermarked photo saved before the column existed has a null style, so Edit shows Watermarked and a later save that does not pick a style leaves that null in place. Rotate, PSA privacy and banner move use the saved or chosen style. Bulk reapply regenerates only photos that already have a style, so an unknown photo does not gain the corner logo. Lots and singles use the same editor. Previous version 2026-12-08-v02.

Shared migration `20261208040908` (`add_card_image_variants_watermark_style`) was applied and verified before this release. The column is nullable text with no default. The check allows null, `full` or `website`. All 5,022 existing rows were null. RLS, policies and grants were unchanged. This release records that SQL and does not run it again.

The watermark fixture covers a mixed save, null style preservation, Edit reopen labels, the variant upsert, and bulk reapply. `npm run validate` is recorded by the release workflow. Interactive desktop, mobile and Safari owner sessions were not exercised.

Refactoring:
- Reviewed: watermark upload, Edit reload, rotate, PSA privacy, banner move and bulk reapply.
- Refactoring performed: One style helper decides what is saved, redrawn or labeled.
- Reason: Those paths were each assuming a watermarked photo meant Logo + CTA + QR.
- Files affected: `dev/src/features/media/images.js`, `dev/src/features/owner/forms.js`, `dev/src/features/owner/editor.js`, `dev/src/features/owner/image-maintenance.js`, `dev/src/services/catalogue.js`.
- Deferred refactoring: None for this change.

## Development 2026-12-08-v02 · Inventory Tools overview stays put

The Owner Overview stays above the four Inventory Tools cards on Bulk Edit, Data Quality, eBay, Records, invoices, unassigned owners and Settings. eBay uses the same page heading style as the other tools. The Records Buyer Messages tab is removed. `#/inventory-tools?mode=activity&sub=buyer-messages` opens eBay Messages. Previous version 2026-12-08-v01. No SQL.

Chromium checked the overview on eBay messages, eBay listing status, invoices, storage, back navigation and the old Buyer Messages address at 1280px and 390px with synthetic cards. The public owner-tool boundary was checked at both widths. [Development release](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/47984124233), [SEO refresh](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/47984124202) and [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/47984273604) succeeded. Live Dev `index.html`, Reviews, and the cache-busted Inventory Tools modules matched `19d118a2da71d95b0a267a9f088e37438f8ab06f`. [Manifest](release-manifests/2026-12-08-v02.txt). Full ZIP `6865f9cf58721ef12862f8a8ddd3bb999e9a9c04a84c7eb86526cc143ca2ce6f`. Patch ZIP `08e4d93f1a8fcfbf5117f7f944f52e94eb227fc0b7b0b11921bd3871fb378750`. Native Safari and a live owner session were not exercised.

Refactoring:
- Reviewed: eBay, invoice and unassigned page headers against the shared Inventory Tools frame.
- Refactoring performed: One frame helper places the overview and tool cards together, and the unused Records buyer-message renderer was removed.
- Reason: The duplicate page was the source of the different header.
- Files affected: `dev/src/features/owner/tools.js`, `dev/src/features/owner/dashboard.js`.
- Deferred refactoring: Splitting `tools.js` remains broader than this layout fix.

## Development 2026-12-08-v01 · Inventory Tools declutter

The owner Inventory Tools page (`#/inventory-tools`) keeps every existing tool and hash route. Zero-count alert tiles are hidden. The remaining counts sit in one To fix row above four tool groups: Bulk Edit, Data Quality (audit, images, duplicates, reprocess, drafts and archive), eBay, and Records (activity plus invoices). Storage is behind Settings. Bulk Edit shows Prices, Metadata, Status, Images and PSA; PSA opens PSA POP and Missing Certs. Unassigned Owners appears only when that count is above zero. Inventory Health is one score until its details are opened. Available inventory value and Total sold value are one summary line. Previous version 2026-12-07-v01. No SQL.

Chromium exercised the new layout, direct tool links, back navigation, the empty To fix state, and the public owner-tool boundary at 1280px and 390px with synthetic cards. `npm test`, `npm run check`, CSS checks and release contracts passed. [Development release](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/47982224329) succeeded. SEO refreshes [47982224328](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/47982224328) and [47982560214](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/47982560214) succeeded. The second refresh removed two generated card pages the generator no longer publishes. [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/47982320125) published the release commit. [Follow-up Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/47982591506) published `e5b67046b4da6e30c49386c39a37434440d4c10a`. The live Dev homepage, Reviews shell, cache-busted Inventory Tools modules and stylesheet matched that commit. [Manifest](release-manifests/2026-12-08-v01.txt). Full ZIP `68b856ce495f0f9989140d4f747dbcbad559d4fd3974f65b6ce793eddf0a5529`. Patch ZIP `44c5e331f929a423d06bcc306c13b2878f17b9ca6a81dd2043adfd8bfce84083`. [PR #2](https://github.com/collecttcg/Collect_TCG_Dev/pull/2) is merged. Native Safari and a live owner session were not exercised. Owner tools stay closed at 800px and below because of the existing mobile owner gate.

Refactoring:
- Reviewed: Inventory Tools switcher, alert renderer, value summary injector and the owner/public route gate.
- Refactoring performed: Grouped the existing tool modes in the current switcher so old hashes still select the merged group.
- Reason: One navigation renderer keeps deep links and the new four-group layout together.
- Files affected: `dev/src/features/owner/tools.js`.
- Deferred refactoring: Splitting `tools.js` into smaller modules would touch storage, health and audit code that this layout change does not need to move.

## Development 2026-12-07-v01 · Newly Added Inventory

Selecting Newly Added defaults Inventory to Newest Added (creation time descending). Direct links without a sort use the same default. Explicit alternate sorts persist on refresh. No SQL required. Previous version 2026-12-06-v01.

The Inventory browser fixture exercised newest-first card ordering, the seven-day filter, direct entry and manual sort persistence at 1280px and 390px in Chromium. Dev and Production release checks and ZIP integrity checks passed. Production deployment comparisons passed and last-known-good advanced to `42596d68785e85e8116543fe3bc02307fec02d79`. Native Safari was not exercised. [Production release](https://github.com/collecttcg/Collect_TCG/actions/runs/47671028344).

## Shared privacy migrations and Production verification · 2026-12-06

Production 2026-12-06-v02 promotes Dev 2026-12-06-v01. Both shared migrations were applied and verified in Supabase (20261206112008 and 20261206112011). All 11 reviewed Owner RPCs reject anonymous execution at the grant level. The private-route function is unavailable to anonymous and authenticated clients, while the service role retains access. The three public ordering and trending feeds returned zero private card IDs in the post-migration check. Public catalogue access remains enabled.

The deployed private route index returned HTTP 404. Invoice and routing modules matched the promoted bytes. Production SQL fixtures, desktop/mobile Chromium invoice fixtures, SEO regeneration, both ZIP integrity checks and deployment comparisons passed. Native Safari and live owner sessions were not exercised. Production last-known-good advanced to `0e568ede1c70137707fbc6600a989a46ff4c44bc`. [Release and packages](https://github.com/collecttcg/Collect_TCG/actions/runs/47643202115). Rolling back to the former SEO generator requires coordinating its retired RPC dependency.


## Development 2026-12-06-v01 · Listing and invoice privacy

The Dev SEO build publishes only public card pages. The private route index and 27 private pages from the previous build were removed. Private cards use the existing owner-authorized hash route. Previous releases and repository history still contain historical paths. The invoice list keeps display fields in memory and clears obsolete invoice tab-cache entries at startup. Owners can remove a legacy browser PDF after verifying a readable, byte-identical cloud PDF. Manual deletion remains available.

Two versioned migrations cover public card feeds and Owner Insights grants, then retirement of private-route access. Shared SQL was not applied as part of this repository change. The private-route migration depends on updating the Production SEO generator. Local repository validation and a synthetic SEO rebuild exercised stale-page cleanup and visibility. See the release workflow for disposable PostgreSQL, invoice fixture and packaging results. Native Safari and live owner data were not exercised.

## Development 2026-12-05-v01 · Owner session security

Owner login buttons reuse the masked sign-in dialog. When the signed-in identity disappears or changes, the app reloads to discard the previous account’s rendered views and pending work. Existing owner RPC verification remains required. Read-only policy inspection confirmed owner-only card mutations and private card data access. No migration. Release validation and ZIP checksums are recorded by the Development release workflow.

## Development Total sold value — 2026-12-04-v01

- Replaces Development 2026-12-02-v04. Owner Overview sums the saved MYR price once per live Sold listing, shows the count and missing-price coverage, and links to Sold. No SQL required.
- Repository tests, sold-value fixture, CI and both ZIP integrity checks passed. The live Dev value renderer matched the release. Interactive desktop, mobile and Safari were not tested. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/47233809375).


## Development Owner Overview Total sold — 2026-12-02-v04

- Replaces Development 2026-12-02-v03. Adds a Total sold tile in Inventory Alerts. The tile counts the live listings eligible for the Sold page and links to it. No SQL required.
- Dev CI, both ZIP integrity checks, the deployed renderer comparison and a local fixture for the count and Owner gate passed. Interactive desktop, mobile and Safari were not tested. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46902881289).


## Development gold eBay button — 2026-12-02-v03

- Replaces Dev 2026-12-02-v02. View on eBay shares the Contact to Buy gold gradient and foreground in Card Details. No SQL required.
- Dev repository and CI checks passed, both ZIPs passed integrity checks, and the live stylesheet matched the committed file. Desktop, mobile and Safari rendering were not tested. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46845580837).


## Development Facebook sold-price template — 2026-12-02-v02

- Replaces Development 2026-12-02-v01. Sold Single Card Posts now show prices as USD $35. The existing currency, numeric formatting and missing-price fallback are retained. No SQL required.
- Sold-price fixture and JavaScript checks passed locally. Interactive desktop, mobile and Safari were not tested. Dev CI and both ZIP integrity checks passed, and the deployed formatter matched the release. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46778022949).


## Development Facebook title spacing — 2026-12-02-v01

- Replaces Dev 2026-12-01-v03. Removes whitespace around the leading Facebook sales title tags, including saved legacy titles and Card List entry prefixes. Spaces inside tags and names are preserved. No SQL required. The existing Owner gate and eBay-link sharing heading are unchanged.
- Dev CI, updated title tests, both ZIP integrity checks and Pages deployment passed. Seven isolated formatter checks covered saved legacy titles, SOLD conversion, compact and custom titles, empty titles and Card List entry output. Interactive desktop, mobile and Safari were not tested. Localized refactoring review: no additional change warranted. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46675171819). [Deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46675269287).


## Development Facebook checkbox sizing — 2026-12-01-v03

- Applies the same desktop content-fit layout and checkbox dimensions as On eBay only to both Owner Facebook link filters. No SQL required.
- Dev CI and both ZIP integrity checks passed, as recorded in the release manifest. Committed stylesheet selectors and cache reference were verified. Live Pages and interactive desktop, mobile and Safari rendering were not verified.


## Development Facebook link checkboxes — 2026-12-01-v02

- Replaces the dropdown in Dev 2026-12-01-v01 with mutually exclusive With Facebook link and Without Facebook link checkboxes. Unchecking both clears the filter. Owner Mode and private metadata handling are retained. No SQL required.
- Dev CI and both ZIP integrity checks passed. Local fixtures exercised both checkbox actions, switching and clearing, matching results, and Buyer Preview suppression. The live Dev filter markup matched the release. Interactive desktop, mobile and Safari were not tested. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46628106331).


## Development Facebook link filter panel — 2026-12-01-v01

- Replaces the Owner-only Facebook quick category from Dev 2026-11-30-v02 with a dropdown in Inventory Filters. Owners can choose all listings, those with a saved Facebook listing URL, or those without one. The dropdown combines with On eBay only and is included in Clear all and the active filter summary. Public and Buyer Preview views ignore the private filter. No SQL required.
- Local validation and fixtures passed for both Facebook link modes, empty metadata, Owner access, and public suppression. Interactive desktop, mobile and Safari were not tested. CI and both ZIP checks passed. Superseded by Dev 2026-12-01-v02. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46627853797).


## Development Listed on Facebook filter — 2026-11-30-v02

- Adds Listed on Facebook beside Listed on eBay in Inventory categories for Owner Mode. The filter uses the existing private Facebook listing URL saved in owner notes and combines with other inventory controls. Buyer Preview and public views ignore the filter. No SQL required.
- Repository validation and a local fixture passed for Owner-only markup, public URL handling, paged private reads, missing links and query failure. Interactive desktop, mobile and Safari were not tested. Dev CI and both ZIP integrity checks passed. GitHub Pages deployed successfully and the live Inventory controller matched the released source. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46377878275). [Deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46377935341).


## Development Facebook eBay post date — 2026-11-30-v01

- Adds a Last updated line under the title of the Owner-only Share eBay Listings on Facebook template. Uses the current Malaysia/Singapore date and refreshes it when copying. No SQL required.
- The local generator fixture covers date formatting across midnight, preview and clipboard output, empty selection and the Owner gate. Interactive desktop, mobile and Safari were not tested. Dev CI and both ZIP integrity checks passed. All six changed application files matched the live Dev deployment. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46334658194).


## Development Private Owner Info layout — 2026-11-27-v07

- Replaces Dev `2026-11-27-v06`. The private Card Details panel stacks its heading, strategy, tags and notes. Holding Strategy uses a compact row and long note URLs can wrap. The existing Owner gate and Buyer Preview behavior are retained. No SQL required.
- Dev CI and both ZIP integrity checks passed. A local fixture verified owner-only markup with a long note URL, and all six live app files matched. Interactive desktop, mobile and Safari rendering were not tested. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46002688420).

## Development Holding Strategy on Card Details — 2026-11-27-v06

- Replaces Dev `2026-11-27-v05`. Card Details displays Holding Strategy in the existing Private Owner Info panel, including Unassigned when the value is blank. The existing private metadata query and Owner gate are reused. No new SQL required.
- Dev CI and both ZIP integrity checks passed. A local fixture covered assigned and unassigned values, public and Buyer Preview suppression, and detached renders. The deployed Card Details module matched the release. Interactive desktop, mobile and Safari rendering were not tested. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46002247428).

## Development Holding Strategy — 2026-11-27-v05

- Adds an optional Owner-only Add/Edit dropdown below Card Owner. Trading and Long Term are stored in a dedicated nullable column on the existing private owner table. Existing cards start unassigned. The column is omitted from public card writes, and the dropdown is gated on the private column capability.
- SQL applied to the shared private owner table. The allowed values, Owner RLS and disabled anonymous SELECT were verified. Replaces Dev 2026-11-27-v04.
- Dev CI and both package integrity checks passed. A local fixture verified private save, reload, clear, legacy schema and Owner access. All nine changed Dev app files matched after deployment. Interactive desktop, mobile and Safari rendering were not tested. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46001312514). [Deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/46001368479).

## Development eBay buyer messages — 2026-11-27-v04

- Replaces `2026-11-27-v03`. Owner Tools → eBay Messages has separate copyable After Shipment and After Delivery templates. Shipment confirms dispatch and uploaded tracking. Delivery thanks the buyer and requests feedback to support the shop. The previous buyer-message URL opens the same templates. No SQL required.
- Repository validation and both ZIP integrity checks passed. A local fixture verified Owner gating, copy output, and the legacy URL. Desktop, mobile, and Safari browser rendering were not tested. GitHub Pages deployed successfully, and all five changed live app files matched the release source. [Dev deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45928675570). [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45928619538).

## Development sold listings in invoice descriptions — 2026-11-27-v03

- Replaces `2026-11-27-v02`. The Owner invoice form can search Sold Listings by card name, code, set and other listing details. Each selection appends an editable line to the description, respecting its existing character limit. The picker uses the same listing scope and search rules as the catalogue. No SQL required.
- Chromium verified Sold Listings filtering, multi-term and code search, empty and no-match states, adding multiple lines, the description length limit, mobile and desktop layout, PDF preview, save and download with mock storage, and the Owner gate. Safari was not tested. CI passed repository validation and both ZIP integrity checks. GitHub Pages deployed successfully and all six changed live app files matched the release source. [Dev deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45853328782). [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45853187903).

## Development invoice workspace styling — 2026-11-27-v02

- Replaces `2026-11-27-v01`. Invoice inputs, selectors, upload controls and search have consistent heights. Duplicate-number feedback sits below its own field. The create form and saved archive share panel spacing, section headings and action styling. The PDF template, invoice rules and owner-only shared storage are unchanged. No SQL required.
- Repository validation and Chromium fixtures passed, including alignment at 1100, 720, 375 and 320 pixels, light theme, owner gating, manual numbering, duplicate handling, preview, save and PDF download. The fixture used mock storage. Safari was not tested. CI validated both ZIPs and recorded the immutable manifest. GitHub Pages deployed successfully, and all six live application files matched the release source. [Dev deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45846820524). [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45846754450).

## Development count-based invoice suggestions — 2026-11-27-v01

- Replaces `2026-11-26-v12`. The suggested invoice number is the count of PDFs in the shared archive plus one. Browser-only records do not count. The form still accepts a manual number and flags a number already in the shared archive. No SQL required. Chromium fixtures verified empty, two- and five-PDF archives, non-PDF filtering, duplicate protection, manual preview and save, mobile layout and Owner gating. The workflow and both ZIP checks passed and six live files matched. Safari was not tested. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45844891313).


## Development manual invoice numbers — 2026-11-26-v12

- Replaces v11. The seller option is Lim Poh Yeap. The invoice form suggests the next number and accepts an override of 1 to 10 digits. Preview, the saved PDF and the archive key use the same normalized number. Existing invoices cannot be overwritten. No SQL required. Repository validation, both ZIP checks and six live file checks passed. Chromium verified manual, invalid and duplicate numbers, preview, PDF, download, next number, archived seller names, mobile layout and Owner gating. Safari was not tested. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45842079000).


## Development automatic invoice PDF saving — 2026-11-26-v11

- Replaces v10. Create and Save PDF generates an A4 invoice in-browser and uploads it directly to the private shared archive. Preview and manual uploads remain available. The PDF carries archive details internally and uploads never overwrite an existing invoice number. No SQL required. Chromium fixtures verified preview, duplicate rejection and retry, A4 PDF generation and rendering, archive details, byte-exact downloads, and mobile list fit. Repository validation, both ZIP checks and eight live file checks passed. Safari and signed-in live upload were not tested. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45814410553).


## Development invoice details and navigation — 2026-11-26-v10

- Replaces v09. Owner Tools has a dedicated Invoices tile and the old Activity link still opens the generator. The searchable archive shows the seller, first-page description and date read from the PDF. Unreadable dates are marked unavailable. PDF extraction runs in the browser and reuses results in the current browser tab. Both supplied PDF layouts were parsed successfully. Chromium exercised the old and new routes, date, seller and description extraction, unreadable PDFs, search, caching, Owner gating and mobile layout. Safari was not tested. No SQL required. Release validation and both ZIP integrity checks passed. All eight live files matched the validated source. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45747517966).


## Development private invoice archive — 2026-11-26-v09

- Replaces v08. Explicit PDF uploads use the private Owner-only `owner-invoices-dev` Supabase bucket. Saved invoices are listed by number and upload date with search, viewing, and downloads. Legacy browser records remain visible and can be re-uploaded manually. The approved Dev bucket migration was applied and verified in Supabase. Chromium fixtures exercised upload, search, viewing, byte-exact download, duplicate handling, deletion, mobile list layout and an unavailable bucket. A signed-in live upload and Safari were not tested. Repository validation, both ZIP checks, and six live file comparisons passed. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45660175387).
- Production `2026-11-26-v03` now uses the same private invoice bucket. Uploads and deletes from either website are reflected in both lists after refresh. [Production release](https://github.com/collecttcg/Collect_TCG/actions/runs/45745952064).

## Development manual invoice archive — 2026-11-26-v08

- Replaces v07. Preview and print are read-only. Owners can manually upload a PDF with its original invoice number, open uploaded PDFs or legacy saved previews, and delete selected records. Suggested numbering uses the highest remaining local invoice number with a floor of 0000000001. Chromium verified legacy record deletion, preview without saving, upload and reopening, duplicate rejection and invalid-file handling. Safari was not tested. No SQL required. Release validation and both ZIP checks passed. Six live files matched the validated release. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45658216381).

## Development invoice history — 2026-11-26-v07

- Replaces v06. The Owner invoice generator saves invoice data in browser IndexedDB, reopens saved invoices for printing, allocates the next ten-digit number in one transaction, and offers five seller names. Numbering starts after the supplied invoice 0000000001. Chromium fixtures covered Owner access, seller choices, simultaneous tabs, persistence after reload, blocked-popup recovery and PDF output. Safari was not tested. No SQL required. Release validation and both ZIP checks passed. All six live application files matched the validated source. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45656922937).

## Development invoice print margins — 2026-11-26-v06

- Replaces v05. The invoice supplies its own print padding and removes the browser margin area used for the preview URL. Chromium PDF output with headers and footers enabled reproduced about:blank with the old margins and omitted it on one- and five-page invoices with the new margins. Safari was not tested. No SQL required. Release validation and both ZIP checks passed. Six live Dev files matched the approved source. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45655017193).

## Development invoice stationery — 2026-11-26-v05

- Replaces v04. The print and preview layout uses a compact shop letterhead, serif invoice title, ruled item table, separate billing details and a catalogue link. Owner permissions and transaction fields are preserved. No SQL required.
- A sample was rendered and inspected on A4. Repository validation, invoice fixtures and both ZIP integrity checks passed. Six live application files matched the approved release. Safari print output was not tested. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45653882510).

## Development invoice banner and billing columns — 2026-11-26-v04

- Replaces `2026-11-26-v03`. Uses a charcoal branded preview banner and a print-friendly equivalent, side-by-side Bill to and From sections, and alternating item rows. No SQL required.
- Repository validation, invoice output fixtures and both ZIP integrity checks passed. Interactive browser testing was unavailable. Pages deployment succeeded on retry. All six live invoice and entry-point files matched the validated v04 source. [Verified deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45650777780/job/139342839105). [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45649872542).


## Development printable invoice design — 2026-11-26-v03

- Replaces `2026-11-26-v02`. The invoice preview and PDF have a stronger branded header, aligned invoice metadata, numbered item rows, and a distinct amount-paid summary. The print layout keeps existing invoice fields and addresses. No SQL required.
- Repository validation, invoice output fixtures and both ZIP integrity checks passed. Interactive desktop, mobile and Safari checks were unavailable. GitHub Pages returned HTTP 500 on its first attempt. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45649329731).


## Development invoice field visibility — 2026-11-26-v02

- Replaces `2026-11-26-v01`. Invoice inputs, dropdown and description box have distinct borders and backgrounds, a keyboard focus outline, and theme-aware native controls. Optional seller and buyer addresses appear under their names on the invoice when entered. No SQL required. The Owner access, invoice fields, and printable layout are carried forward.
- Repository validation and both ZIP integrity checks passed. Local fixtures covered optional address output, escaping, and Owner access. Interactive desktop, mobile, and Safari checks were unavailable. The first Pages deployment returned HTTP 500. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45648672084).


## Development Owner-only invoice generator — 2026-11-26-v01

- Adds Invoice Generator under Owner Inventory Tools → Activity. The printable invoice includes the Collect TCG logo, seller and client names, invoice number, date, item descriptions, and amount paid in USD, MYR, SGD, or JPY.
- Invoice data stays in the form and its preview. No database or eBay connection and no SQL required. The existing verified desktop Owner gate also protects invoice generation.
- Local validation covered JavaScript syntax, the repository validation suite, and invoice output and permission fixtures. Interactive browser and Safari testing were unavailable. The release workflow passed, both ZIPs passed integrity checks, and the deployed invoice module matched the validated source. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45647864859) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45647944968).

## Development centered About buying example — 2026-11-25-v15

- Replaces `2026-11-25-v14`. Centers the direct purchase example table and caption, with the prices still right-aligned. No SQL required.
- Release validation and ZIP integrity checks passed on retry. Pages deployed and the served stylesheet matched the release. Interactive browser rendering was not tested. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45552323207) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45552441016).

## Development About buying example formatting — 2026-11-25-v14

- Replaces `2026-11-25-v13`. The buying guide matches About body typography, including the discount list. Direct purchases apply 12% to the first US$2,500 of each item and 3% to the portion above that. The tabulated example totals US$6,380 before shipping, including the US$5 multi-item discount. No SQL required.
- Release checks and both ZIP integrity checks passed. A rendered-markup check verified the table and calculation. Pages deployed successfully. Interactive browser rendering was not tested. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45551765431) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45551814968).

## Development About buying options — 2026-11-25-v13

- Replaces `2026-11-25-v12`. About explains buying on eBay and buying directly, including 12% below US$2,500, 8% at or above US$2,500, and US$5 off each additional item. The two-card example totals US$6,355 before shipping. No SQL required.
- Development checks and both ZIP integrity checks passed. A rendered-markup check verified the section and discount example. Pages deployed successfully. Interactive browser testing was not performed. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45551070140) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45551117551).

## Development About and Contact platform logos — 2026-11-25-v12

- Replaces `2026-11-25-v11`. Adds Facebook, Messenger, Instagram and Carousell logos to their About and Contact links. No SQL required.
- Development validation and ZIP integrity checks passed. Pages deployed successfully. Interactive browser rendering was not tested. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45549846883) · [Deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45549883075).

## Development eBay account labels — 2026-11-25-v11

- Replaces `2026-11-25-v10`. About and Contact show Collect TCG 1–5 with the existing eBay wordmark and remove repeated subtitles. Seller destinations and external-link arrows are retained. No SQL required.
- Development validation and ZIP integrity checks passed. Pages deployed successfully. Interactive browser rendering was not tested. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45549684799) · [Deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45549744536).

## Development eBay seller profile links — 2026-11-25-v10

- Replaces `2026-11-25-v09`. Collect TCG seller accounts 3–5 use ebay.com in the site shell, About and Contact pages, and Facebook card list and drop posts. No SQL required.
- Development tests and both ZIP integrity checks passed. Pages deployment and SEO regeneration succeeded. Seller profiles were not opened interactively. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45545767245) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45545816350).

## Development Facebook Post Generator tile logos — 2026-11-25-v09

- Replaces `2026-11-25-v08`. Single Card Post and Card List Post show Facebook’s blue logo. Share eBay Listings on Facebook pairs the locally hosted eBay and Facebook logos. No SQL required.
- The Development suite and both ZIP integrity checks passed. Pages deployment succeeded. Interactive browser rendering was not tested. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45544367069) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45544414938).

## Development marketplace tile logos — 2026-11-25-v08

- Replaces `2026-11-25-v07`. The eBay Listing and Carousell Post tiles use locally hosted marks sourced from the eBay Playbook and Carousell Press. The visible labels supply the accessible names. No SQL required.
- The Development suite and both ZIP integrity checks passed. Pages deployment succeeded. Browser rendering was not tested. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45543980988) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45544017047).

## Development Post Generator tile icons — 2026-11-25-v07

- Replaces `2026-11-25-v06`. The six tiles have distinct emoji icons. Each icon is hidden from assistive technology because the adjacent label names the tool. No SQL required.
- All 90 tests passed, both ZIPs passed integrity checks, and the Pages deployment succeeded. Interactive browser rendering was not tested. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45543269201) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45543310968).

## Development Facebook eBay post sort note — 2026-11-25-v06

- Replaces `2026-11-25-v05`. “Share eBay Listings on Facebook” now states in the generated post that listings are sorted by year, oldest first. No SQL required.
- All 90 tests and the generated-text fixture passed. Both ZIPs passed integrity checks and Pages deployed. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45530260819) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45530306964).

## Development Giveaway panel switching — 2026-11-25-v05

- Replaces `2026-11-25-v04`. Giveaway tabs retain the generator header and switch only the lower form and preview. Fixed an undefined listener that stopped the Winners form from initializing. No SQL required.
- The regression fixture verifies both tab directions and a stable header. Both ZIPs passed integrity checks and Pages deployed. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45529884430) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45529950709).

## Development Post Generator consolidation — 2026-11-25-v04

- Replaces `2026-11-25-v03`. Single Card Post automatically uses the dedicated Collection Showcase template for Collection (NFS) cards. Existing NFS bookmarks still prefilter Collection cards, and direct card links preselect the requested card.
- Giveaway groups Announce Giveaway and Announce Winners while preserving both mode links and underlying workflows. “Share eBay Listings on Facebook” clarifies the distinction from the eBay Listing generator. No SQL required.
- All 90 tests and the Post Generator fixtures passed. Both ZIPs passed integrity checks. Pages deployment succeeded and the deployed generator matched the validated source. Interactive desktop, mobile and Safari were not tested. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45526493599) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45526535961).

## Development home page title — 2026-11-25-v03

- Replaces `2026-11-25-v02`. The browser tab and social share title now read “One Piece Cards in Malaysia & Singapore | Collect TCG.” The catalogue and card-specific titles retain their existing behavior. No SQL required.
- All 90 tests and release checks passed. Both ZIPs passed integrity checks and Pages deployment succeeded. [Release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45523782278) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45523847682).

## Development Card Details post generators — 2026-11-25-v02

- Replaces `2026-11-25-v01`. Card Details → More offers the Facebook, Carousell and eBay Post Generator actions to owners using the current card and existing listing eligibility. No SQL required.
- Regression coverage exercises the active listing, Owner gate, archived eligibility, and stale menu actions. Desktop Chrome confirmed the signed-out Card Details menu excludes the post actions. Owner browser pop-ups, mobile and Safari were not tested. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45523373163) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45523417645).

## Development Owner sign-in completion — 2026-11-25-v01

- Replaces `2026-11-24-v03`. The bookmark closes the dialog as soon as Owner verification succeeds. Errors loading the Owner view are reported separately. Existing Owner verification and mobile permission limits apply. No SQL required.
- The regression fixture forces an Owner data loading failure after verification and checks that the dialog closes before loading, the session stays verified, and the notice describes the loading error. Browser sign-in with real credentials was not tested. [Validated release and ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45522898685) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45522960595).

## Development Owner sign-in bookmark — 2026-11-24-v03

- Replaces `2026-11-24-v02`. The direct Owner sign-in URL opens a password-masked dialog. The existing Supabase login and Owner verification apply, including the mobile Collection ordering limit. No public navigation or sitemap link was added. No SQL or backend change.
- Added a fixture for cancellation, rejected credentials and non-Owner access, successful sign-in, active-session revisits and desktop/mobile permission boundaries. See the release manifest and GitHub Actions for package and deployment evidence.

- All 89 tests and the sign-in fixture passed. Full and patch ZIPs passed integrity checks. Dev Pages deployment succeeded. Desktop Chrome confirmed that the bookmark preserved an active Owner session and that the page had no login link. Signed-out browser submission, mobile browser layout, Safari, and Muse were not tested. [Release and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45404187467) · [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45404256914).

## Development Inventory feedback and release checks — 2026-11-24-v02

- Inventory displays a loading message before its first filtered count. Quick filters expose the selected state to assistive technology. Three release exclusions now fail on forbidden text and read errors. No SQL or backend changes. All 89 tests passed. [Release CI and packages](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45336274553), [archive checksums](release-manifests/2026-11-24-v02.txt) and [Pages deployment](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45336317217) confirmed. Desktop Chrome with Dev analytics exclusion showed loading, 189 eBay listings, 319 on All, synchronized pressed states and zero results for an unmatched search. Mobile and Safari not tested. No Dev rollback ref verified.

## Development Facebook eBay 3×3 collages — 2026-11-24-v01

- Replaces `2026-11-23-v20`. Collage exports fill nine photos in post order and center the final partial row. Over 225 selections use larger batches to preserve the 25-file cap. Small selections retain individual first photos.
- Development CI, ordered ZIP fixture and both archive integrity checks passed. Interactive exports and live deployment were not independently tested. No SQL required. [Manifest](release-manifests/2026-11-24-v01.txt).

## Development collection footer cleanup — 2026-11-23-v20

- Removed the standalone Carddass Hyper Battle link from the app shell. The collection page and sitemap entry remain. Development CI, SEO checks and both ZIP integrity checks passed. No SQL required. Interactive browser rendering was not tested. [Manifest](release-manifests/2026-11-23-v20.txt).

## Development Inventory toolbar — 2026-11-23-v19

- Removed Copy Filtered Link in v18 and removed Inventory Export Collage and Inventory QR in v19, including the mobile Inventory collage control. Desktop and mobile Rearrange Inventory and Collection's collage export remain available. Updated Inventory shell and controller, cache references, regression test and release workflow.
- All 89 tests, release contracts and both v19 ZIP integrity checks passed. Interactive browser and Pages deployment checks were not performed. No SQL required. [Manifest](release-manifests/2026-11-23-v19.txt).

## Inventory pagination controls — 2026-11-23-v17

- Restored the shared pagination mounts and scroll guard on Inventory. The listing-shell fixture exercised Inventory, Sold and Collection. Live browser testing was performed on Production. No SQL required. [Release manifest](release-manifests/2026-11-23-v17.txt).

## Development Inventory pagination — 2026-11-23-v16

- Replaces `2026-11-23-v15`. Inventory uses the Sold full-row page sizing and both desktop and mobile per-page controls, with the selected page and preference in the URL. Compact mode uses the unadjusted preference. Collection and Owner rearrange mode stay continuous. No SQL required.
- Changed the Inventory page and shell, routing, cache references and release workflow. Repository validation, focused page slicing and URL checks, and both ZIP integrity checks passed. Browser and Pages deployment checks were not independently exercised. [Manifest](release-manifests/2026-11-23-v16.txt).

## Development eBay social links — 2026-11-23-v15

- Replaces `2026-11-23-v14`. The desktop social strip and mobile page footer show five eBay account links in Contact-page order alongside Instagram and Facebook. The change is limited to `dev/index.html` and the release workflow. No SQL required.
- The 89 repository tests, link markup checks, SEO checks and ZIP integrity checks passed. Interactive desktop, mobile and Safari rendering and Pages deployment were not independently verified. [Release manifest](release-manifests/2026-11-23-v15.txt).

## Development desktop toolbar — 2026-11-23-v14

- Replaces `2026-11-23-v13`. Desktop Sort and Filters use the same toolbar height as Currency. Updated `dev/src/styles/02-components.css` and its cache reference in `dev/index.html`.
- The CSS check passed and both release ZIPs passed integrity checks. Browser rendering was not exercised. No SQL or migrations. [Release manifest](release-manifests/2026-11-23-v14.txt).

## Development full Sold rows, SOLD ribbon and Facebook links — 2026-11-23-v13

- Replaces `2026-11-23-v04`. Sold grid pagination fills complete rows on intermediate pages. The single-card Facebook post keeps the Collect TCG URL beneath the sold price and includes the saved eBay URL when present. This release also validates the 65-character album-title rule, new post headers, and shared SOLD ribbon on listing photos and downloads.
- Focused paging and link checks, repository validation, SEO checks and both ZIP integrity checks passed. No SQL required. Interactive browser checks were not performed. [Manifest](release-manifests/2026-11-23-v13.txt).


## Development Facebook single-card titles

- Sold post titles use SOLD; available posts retain WTS. Condition and era labels precede the game. Saved titles with the previous layout are normalized for the preview and copy actions.
- The separate album title is limited to 65 characters, abbreviates long names, removes duplicated card codes when shortening, and preserves the identifying tail and card code. Focused title checks passed. No SQL required.


## Development SOLD listing and download ribbon — initial implementation

- The supplied transparent PNG replaces the generated SOLD ribbon on the shared image-download renderer. The top-left ribbon scales to the lesser of 51.5% of image width and 38.5% of image height. Existing Sold eligibility remains in force.
- Sold listing thumbnails and the details gallery now render the same PNG through the existing status corners. The stylesheet and asset path were checked locally.
- Local syntax and mocked export checks passed for Sold, Reserved and Available cards and for the manual sample dimensions, square and tall photos. No SQL required. Release manifest and ZIP packaging were subsequently validated in 2026-11-23-v13. Interactive browser downloads were not tested.


## Development private Facebook listing URLs — 2026-11-23-v04

- Replaces `2026-11-23-v03`. Owner Add/Edit includes an optional Facebook listing URL, read and written through `card_owner_private.notes`. Clearing the field removes the URL, and ordinary private notes are preserved. No public card data or SQL migration changed. Existing owner-only RLS and disabled anonymous SELECT were verified.
- Repository, URL round-trip and privacy fixtures, SEO checks and both ZIP integrity checks passed. Live authenticated saves and interactive desktop, mobile and Safari were not tested. [Manifest](release-manifests/2026-11-23-v04.txt).


## Development larger Facebook collage numbers — 2026-11-23-v03

- Replaces `2026-11-23-v02`. Facebook collage listing numbers grew from 20px to up to 54px, scaled for smaller tiles, with space reserved beneath each photo for the label.
- Repository validation, collage label-size and ZIP fixtures, SEO checks, and both ZIP integrity checks passed. No SQL required. Interactive desktop, mobile and Safari exports were not tested. [Manifest](release-manifests/2026-11-23-v03.txt).


## Development Facebook eBay first-photo collages — 2026-11-23-v02

- Replaces Development `2026-11-23-v01`. The Owner Facebook eBay generator exports at most 25 images. Selections up to 25 retain individual first photos. Larger selections group first photos into numbered JPEG collages in Facebook post order. Missing photos are counted and skipped.
- Repository validation, Facebook ZIP fixture, SEO checks and both package integrity checks passed. Local mocked scenarios covered 26, 154 and 1,000 listings and all photos missing. Interactive desktop, mobile and Safari exports were not tested. No SQL required. [Manifest](release-manifests/2026-11-23-v02.txt).


## Sold eBay URLs recovered from order report

- Restored 22 verified links on live Sold cards from the seller-provided eBay Orders Report. Replaced the `eBay listing: yes` placeholders with exact item URLs and preserved other notes and existing links. A second review included rows with blank payment dates and restored 31 more verified links, including C04 Luffy, C08 Roronoa Zoro and C27 Mohji, for a total of 53. A second seller-provided report added 15 verified Sold URLs for a cumulative 68. A third report recovered 8 additional URLs from Sold listings with eBay checked, bringing the total to 76 with two checked listings pending confirmation. The seller confirmed both matches, and the original URLs were restored for the pre-errata First Stage lot and P-028 Ace, bringing the total to 78. This was a shared data correction with no migration, website release, or schedule change.


## Shared daily eBay cleanup — 2026-11-23

- Development `2026-11-23-v01` replaces `2026-11-22-v10`. The [Development manifest](https://github.com/collecttcg/Collect_TCG_Dev/blob/main/release-manifests/2026-11-23-v01.txt) records validation and both verified ZIPs.
- With explicit approval, deployed shared `ebay-listing-check` v2 (previous v1). Verified ACTIVE status and an exact match with the validated Development source. The 09:30 JST schedule uses that function. No SQL, RLS, schedule or website deployment was required. No live scan was run after deployment. Backend rollback is redeployment of v1 source from Production `429abcc2b361d351c080b91b0d80483c402d16a5`.
- Read-only review found 34 Sold cards without an eBay listing line. Available card edit history contained no original links for those cards, and no Sold records were modified for recovery.


## Development Facebook eBay multi-owner filtering — 2026-11-22-v10

- Replaces Development `2026-11-22-v09`. The Owner-only Facebook eBay card picker accepts multiple owners and an Unassigned option. Clearing all owner checkboxes shows every owner. Era narrows the chosen owners, and filtering preserves selected cards and oldest-first post and photo ZIP order.
- Development repository, CSS, SEO and feature checks passed. Both packages passed integrity checks. Deployed entry, generator import chain and stylesheet matched the release. Interactive desktop, mobile and Safari checks were unavailable. No SQL or Edge Function change.
- [Manifest](release-manifests/2026-11-22-v10.txt) and [full and patch ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45013860984/artifacts/14751007641).

## Development Facebook eBay listing year order — 2026-11-22-v09

- Replaces Development `2026-11-22-v08`. The Owner card picker displays the saved year and sorts oldest first. Year ranges use the starting year and undated listings appear last. The preview, copied post and numbered first-photo ZIP use the same order regardless of selection order or filters.
- Repository validation, Owner-gate and ordering fixtures, SEO checks and both package integrity checks passed. The deployed entry and generator import chain matched the release. Interactive desktop, mobile and Safari checks were not performed. No SQL or Edge Function changes required.
- [Manifest](release-manifests/2026-11-22-v09.txt) and [full and patch ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/45011985575/artifacts/14750615140).

## Development AI scanner accuracy — 2026-11-22-v08

- Replaces Development `2026-11-22-v07`. Owner Add Card scans a higher-detail first photo and an optional scan-only close-up/back photo. Inventory matching checks game, series, language and year. Ambiguity requires owner confirmation before inventory enrichment or price research. Error printings are not assumed from the model name. No SQL required.
- The dedicated `scan-card-ai-dev` Edge Function v20 was deployed, source-verified and returned 401 on an unauthenticated request. Development checks, synthetic identification/pricing fixtures, mocked single/paired image requests, ZIP integrity and deployed-file checks passed. Real-photo accuracy and interactive browser checks were not measured.
- [Manifest](release-manifests/2026-11-22-v08.txt) and [full and patch ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/44992916655/artifacts/14742252672).


## Development Facebook Post · eBay Listings — 2026-11-22-v07

- Replaces Development `2026-11-22-v06`. The Owner-only Facebook tools mode supports multi-selection with Owner and Era filters for available live cards with valid saved eBay URLs. It copies a numbered Facebook post and uses the existing ZIP helper to download each first photo in selection order. No SQL required.
- Repository, SEO and feature fixtures passed, including Owner gating and partial photo failure handling. The deployed generator matched the release. Interactive browser checks were not performed.
- [Manifest](release-manifests/2026-11-22-v07.txt) and [full and patch ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/44985369575/artifacts/14739995219).


## Development eBay title fitting — 2026-11-22-v06

- Replaces Development `2026-11-22-v05`. Titles up to 80 characters retain their complete text. Overlong titles preserve applicable Vintage and ERROR labels, prioritize the card name and number, and shorten catalogue labels first. CARDDASS is optional under space pressure. An exceptionally long card number may be clipped when it cannot fit with reserved labels.
- JavaScript, character-budget fixtures, retained contracts and SEO checks passed. Pages deployment succeeded and the live entry and generator matched. No SQL required. Browser interactions were not tested.
- [Manifest](release-manifests/2026-11-22-v06.txt) and [integrity-checked full and patch ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/44984151681/artifacts/14738537962).


## Development error card titles — 2026-11-22-v05

- Replaces Development `2026-11-22-v04`. Owner Add/Edit and the eBay title generator use `ERROR` for error cards. Both previous prefix formats remain recognized, and unchecking the editor checkbox clears the prefix. No catalogue rewrite or SQL required.
- Repository, SEO and title checks passed, and the deployed editor and utility matched the release. Both package ZIPs were integrity-checked. Interactive browser checks were not performed. The existing shared formatter was reused.
- [Manifest](release-manifests/2026-11-22-v05.txt) and [full and patch ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/44982833402/artifacts/14738213631).


## Development pre-errata / error titles — 2026-11-22-v04

- Replaces Development `2026-11-22-v03`. Owner Add/Edit recognizes bracketed and plain prefixes, saves `PRE ERRATA ERROR` without brackets and clears the prefix when unchecked. The eBay generator formats previously saved bracketed prefixes without requiring a card edit. The catalogue was not bulk rewritten. No SQL required.
- Repository and SEO checks, owner name round-trip and eBay title fixtures, full and patch ZIP integrity, and deployed-file comparisons passed. Interactive browser checks were not performed. Refactoring shared prefix handling between the editor and the generator.
- [Manifest](release-manifests/2026-11-22-v04.txt) and [full and patch ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/44982577741/artifacts/14738636080).


## Development Vintage eBay titles — 2026-11-22-v03

- Replaces Development `2026-11-22-v02`. The eBay title generator prefixes cards marked Vintage with `Vintage`. The title remains within 80 characters and retains ordinary card numbers when shortening long vintage titles. No SQL required.
- Repository and SEO checks and title fixtures passed. The deployed generator matched the release. Interactive browser checks were not performed. Refactoring review found no further change warranted.
- [Manifest](release-manifests/2026-11-22-v03.txt) and [full and patch ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/44982210363/artifacts/14738585286).


## Development movable watermark — 2026-11-22-v02

- Replaces Development `2026-11-22-v01`. The Owner Add/Edit editor can reposition the CTA/QR banner per photo in either watermark mode. It renders the new position from the clean photo and saves it through the existing image-variant path. Placement coordinates are held for the current edit session, while the saved position is part of the image. The separate logo overlay retains its existing placement. No SQL required.
- Repository and SEO checks passed, along with mocked canvas and save preparation checks. The deployed homepage and changed modules matched the release. Desktop, mobile and Safari interactions were not tested. Refactoring review consolidated banner geometry between the renderer and placement guide.
- [Manifest](release-manifests/2026-11-22-v02.txt) and [integrity-checked full and patch ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/44973647647/artifacts/14734687700).


## Qualified card view traffic source — shared Supabase migration

- Applied and verified `dev_2026_11_22_v01_qualified_card_view_source` with explicit approval. It adds a nullable source category and separate writer and Owner-only reader RPCs. Existing writer and reader RPCs remain available and table RLS remains enabled.
- A rolled-back SQL fixture verified source capture and normalization, country and device context, deduplication, Owner exclusion, and non-Owner read denial. A follow-up query found no persisted source fixtures. Development `2026-11-22-v01` replaced `2026-11-21-v03`. Repository and SEO checks and both ZIP integrity checks passed. Deployed Insights and analytics modules matched the release. Interactive desktop, mobile and Safari checks were not performed. [Release manifest](release-manifests/2026-11-22-v01.txt).


Last reconciled against GitHub: 2026-11-20

## Development collection SEO — 2026-11-21

- Development `2026-11-21-v03` replaces `2026-11-21-v02`. The release manifest records repository validation, the SEO checks and both integrity-checked ZIPs. HTTP checks confirmed the deployed Dev homepage title and collection link, the collection page with 245 card links, and the sitemap entry. [Manifest and ZIP checksums](release-manifests/2026-11-21-v03.txt).

- Added a crawlable One Piece Carddass Hyper Battle landing page from the existing public SEO catalogue. The homepage links to it and uses more specific title and description metadata for One Piece, Gundam, Malaysia and Singapore. Stable card slugs and existing public/private routing are retained.
- The Dev SEO refresh committed a collection page with 245 card links and a sitemap entry. Local generator syntax checks, Dev and Production-mode generator self-tests, and mocked Dev generation passed. Mock catalogue fixtures covered legacy category names, preserved slugs, and exclusion of hidden, archived and unrelated cards. Dev retains noindex. No SQL, authorization, analytics or Production changes. Interactive desktop, mobile and Safari testing were not performed.
- Refactoring review kept collection generation in the existing SEO pipeline. No broader refactoring was warranted.

## Development eBay cleanup inventory scope — 2026-11-23

- Cleanup now checks only live Available cards and rechecks both fields before removing an ended link. The local fixture exercised Sold, Reserved, Collection and Draft exclusions, a card sold during lookup, the empty path, and unauthorized requests.
- No SQL required. The shared scheduled Edge Function was deployed separately with explicit Production authorization as described above. Read-only history inspection did not identify original eBay URLs for current Sold cards missing an eBay listing line. No records were restored.

## Development eBay inventory listing checker — 2026-11-21-v02

- Development release `2026-11-21-v02` replaces `2026-11-21-v01`, source `9ea66c401649779ad7ca12d7f0c03e2d43040cfa`. Changed the Edge Function source and release workflow. eBay Trading API GetItem confirms the exact listing ID and closed status. The default request is read-only, and writes require explicit apply mode and authenticated scheduler or service-role access.
- Development dry run returned HTTP 200, checked 128 IDs, and confirmed 31 ended listings with zero errors and writes. Syntax, status, notes, and authorization fixtures passed. Release run 44905414904 passed and integrity-checked both ZIPs. Backend work required no interactive UI changes.
- After explicit approval, the shared Production job was activated for 09:30 JST daily. The first manual apply removed 31 links, and a second dry run checked the remaining 97 IDs with zero ended listings or errors. The schedule and auth SQL were applied separately to the shared project, with no card schema or RLS changes. Disable the schedule via `cron.unschedule('collect-tcg-ebay-inventory-daily')` to stop automatic cleanup. The first timer-triggered run remains pending.
- [Manifest](release-manifests/2026-11-21-v02.txt) and [full and patch ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/44905414904/artifacts/14707267695).

## Production promotion of eBay title format — 2026-11-21

- Production `2026-11-21-v01` replaces `2026-11-20-v01` and promotes Development `2026-11-21-v01` (source `6a8697ff33333f77da439456943eee75bc6f208a`). Generated eBay titles use game, set/series, year, card name and card number. Condition and language remain in listing details. Exact card numbers receive space within the 80-character limit.
- The shared catalogue already supplies numeric series labels to both environments. No SQL or backend change was required for promotion.
- Production release `44879739940`, SEO refresh `44879739960`, and Pages deployment `44879792423` succeeded. Production syntax, generated-title fixtures, retained contracts, SEO, both ZIP integrity checks and deployed-file comparisons passed. Rollback ref advanced to `8e02ec3c8e7f218797b39433a5d6743410a484cc`, replacing `9691c20819996d34197a08361d1ed72183b0b236`. Interactive desktop, mobile and Safari sessions were not performed.
- [Manifest and ZIP checksums](https://github.com/collecttcg/Collect_TCG/blob/main/release-manifests/2026-11-21-v01.txt) and [full and patch ZIPs](https://github.com/collecttcg/Collect_TCG/actions/runs/44879739940/artifacts/14696608912).

## Repositories
- Production: `collecttcg/Collect_TCG`
- Development: `collecttcg/Collect_TCG_Dev`
- Default branch: `main`
- Development is the normal working environment; Production is protected.
- Reconciliation priority: current GitHub HEAD > latest valid release manifest > baseline > recent Project context > older context.

## Versioning
- `V210` is the final legacy `V###` release.
- Current releases use `YYYY-MM-DD-vNN`; Development and Production counters are independent.
- Historical release manifests are immutable.

## Shared catalogue series abbreviations — 2026-11-21

- Reviewed all 458 `public.cards` rows and applied a count-guarded data update to 165 rows across 13 Series / Collection values. Converted spelled-out stage ordinals from First through Seventh to 1st through 7th, including comma-separated series. Existing names and numeric values outside that mapping were retained.
- Verified the post-update distribution against the full pre-update catalogue and the exact mapping. The 121 former First Stage entries joined one existing 1st Stage entry. The normal card update history trigger was active. The shared catalogue supplies Dev and Production.
- No schema, RLS, frontend, or release package changes. Generated static SEO pages and interactive website views were not verified as part of this data edit.

## Development eBay title search terms — 2026-11-21-v01

- Development `2026-11-21-v01` replaces `2026-11-20-v02`. The eBay generator builds titles in game, set/series, year, card name, and card number order. Condition and language remain in item specifics and the description. The 80-character budget favors complete words and preserves the exact card number when shortening a long name. No SQL, Supabase, RLS or permission changes.
- Changed the marketplace generator, its cache references through the Dev homepage and feature registration, the existing title regression fixture, and release packaging workflow. SEO refresh regenerated the Dev pages using the new entry version. Refactoring review found no further change warranted.
- Syntax and title fixtures passed, including missing values, long names, and retained language and grade specifics. `npm run validate`, the SEO checks and refresh `44878593375`, and the full and patch ZIP integrity checks passed. Release `44878593854` succeeded on retry after an overlapping main update rejected the initial manifest push. Dev Pages `44878688019` succeeded. Interactive desktop, mobile and Safari sessions were not performed.
- [Manifest and ZIP checksums](release-manifests/2026-11-21-v01.txt) and [full and patch ZIPs](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/44878593854/artifacts/14697038167).

## Production promotion of Carddass category rename — 2026-11-20

- Validated Dev `2026-11-20-v02` (source `7eabc9c28ea3ba9806718d65c990a668addf50ec`) promoted to Production `2026-11-20-v01`, replacing `2026-11-19-v01`. Existing cards, Add/Edit choices, filters/search and generated Production metadata use **One Piece Carddass Hyper Battle** with legacy stored values and category-order keys retained. No SQL or backend changes.
- Independent Production checks included 350 filter/sort scenarios, category/lifecycle/save/search/order fixtures, syntax/import/structure, CSS, SEO and Owner/public contracts. All 426 existing Production public card URLs were preserved. Release `44683597737`, Pages `44683652910` and retried SEO `44683597828` passed. Live files matched source, both ZIPs passed integrity checks, and rollback ref advanced to `9691c20819996d34197a08361d1ed72183b0b236`. Interactive desktop/mobile/Safari sessions were not performed.
- [Production manifest](https://github.com/collecttcg/Collect_TCG/blob/main/release-manifests/2026-11-20-v01.txt) and [full/patch ZIP artifact](https://github.com/collecttcg/Collect_TCG/actions/runs/44683597737/artifacts/14605298517). Dev-only infrastructure and Production-specific behavior were preserved.

## Development Carddass category rename — 2026-11-20-v02

- Current Dev release `2026-11-20-v02`, previous packaged Dev release `2026-11-20-v01`; the task began from `2026-11-19-v01`. Final release source `7eabc9c28ea3ba9806718d65c990a668addf50ec`. [Manifest and ZIP checksums](release-manifests/2026-11-20-v02.txt). The earlier v01 manifest is retained unchanged; v02 corrects the shared category-order key compatibility found during final review.
- Dev displays **One Piece Carddass Hyper Battle** for existing cards stored as **One Piece Hyper Battle**, and offers the new name in Add/Edit choices. Both names match category filters and search. Shared database card writes retain the legacy game value, and normalized category-order keys retain `one piece hyper battle`, so Dev saves/reorders remain compatible with Production. No shared database rename, SQL, migration, RLS, permissions or Edge Function changes were applied.
- Changed catalogue mapping, card presentation choices, inventory normalization/search, module/cache entry points, Dev-only SEO generation and release workflow. Regenerated Dev card/Reviews pages, sitemap and stable slug records. All 425 existing public slugs common to the prior and refreshed catalogue were unchanged. The generator refreshed the current public catalogue, including newly registered cards.
- Tested: all 87 feature tests; 81 JavaScript/import/structure checks; CSS and release contracts; SEO workflow guard and generator self-test; card read/write/new-entry compatibility; legacy/new filter/search aliases; preserved inventory/collection order keys. Owner/public guards remain unchanged and existing boundary tests passed. No live database mutation was used for validation.
- Development Release `44682709570` succeeded, including full and patch ZIP creation, integrity checks, upload and immutable manifest. SEO refresh `44682633794` succeeded. Pages `44682745038` deployed successfully. HTTP checks confirmed the live Dev homepage, main/registry, catalogue, choices, filtering modules and a renamed generated card page exactly matched committed content.
- Interactive desktop/mobile and Safari sessions were not performed. The longer category label is shared across responsive layouts without a layout redesign.
- Production main was rechecked at `f042ea7a7d66a357c3bafd3e14b8b1af1723d28f`, still `2026-11-19-v01`; Production was not edited, promoted or opened for live testing. Its previously verified rollback ref remains `c65d68cd4c81f63b0182f6483fe3b37553a2914b`.
- Both ZIPs are in [the release artifact](https://github.com/collecttcg/Collect_TCG_Dev/actions/runs/44682709570/artifacts/14605436182), with GitHub's 30-day retention.

## Production promotion of Owner filter persistence — 2026-11-19

- Development `2026-11-19-v01` promoted to Production `2026-11-19-v01`, replacing Production `2026-11-15-v04`. Production release `44447284661` passed code, SEO, package integrity and deployed-file checks. Rollback ref verified at `c65d68cd4c81f63b0182f6483fe3b37553a2914b`. No SQL required. Production uses its own localStorage preference key.

## Development Owner filter persistence — 2026-11-19-v01

- Previous Dev release `2026-11-15-v07`. Source `9e1095cc981299d4d0cb83fa76c831d44c7a8daf`. [Manifest and ZIP checksums](release-manifests/2026-11-19-v01.txt).
- The Card Owner filter is saved in browser localStorage using a Dev-specific key and restored after refresh. All Owners and Clear All remove the preference; Clear All resets it before the inventory redraw. Public filtering remains gated by Owner Mode and private metadata authorization is retained. No SQL or backend changes.
- Updated the owner-category module, cache entry points, generated Reviews/card pages and release workflow. Adjusted the existing Hidden Listings import assertion to permit the changed cache version.
- All 87 tests, repository/CSS/release checks and SEO self-test passed. The lifecycle fixture exercised fresh registration, selection, refresh, All Owners, Clear All ordering, invalid values, unavailable storage and public-view isolation. Refactoring reviewed: a localized setter keeps in-memory and stored selections consistent.
- Development Release `44446686359` and SEO `44446686402` succeeded, both ZIPs were created and integrity-checked, and the live homepage, application entry modules and owner-filter module matched the release source. Interactive desktop/mobile/Safari sessions were not performed. Production remains `2026-11-15-v04`.

## Production promotion of Dev navigation v07 — 2026-11-15

- Development `2026-11-15-v07` was promoted to Production `2026-11-15-v04`. Desktop shows Reviews in the main row and Giveaway under More, and mobile retains its original layout. No SQL required.
- Production release `43724799373` and Pages `43724833485` succeeded. Both ZIPs were integrity-checked, and rollback ref verified at `3585e4b7b05c815a117ec4d7b9755a2efaed0a58`.

## Development mobile navigation restoration — 2026-11-15-v07

- Previous Dev release `2026-11-15-v06`. Source `020aa23bc087c3c7ffbd97e37dbfe97f688c428a`. [Manifest and ZIP checksums](release-manifests/2026-11-15-v07.txt).
- Restored the original mobile header, grid, and More menu order, with Reviews and Giveaway inside More. The desktop Reviews/Giveaway swap remains, including the compact desktop header. Updated the app shell, generated Reviews and card pages, responsive CSS, and Dev release workflow. No SQL or authorization changes.
- All 87 tests passed. Compared the mobile markup and responsive rules with Dev v05 and verified the desktop destinations. Release `43724371726`, SEO `43724371714` and Pages `43724409792` succeeded. Both ZIPs passed integrity checks and the live homepage, Reviews page and CSS matched the release. No interactive browser or Safari testing. Production remains `2026-11-15-v03`.

## Development primary navigation — 2026-11-15-v06

- Previous Dev release `2026-11-15-v05`. Source `653aba987b62863bb29801e1d02ce7e9205fa35f`. [Manifest and ZIP checksums](release-manifests/2026-11-15-v06.txt).
- Moved Reviews into the main desktop and mobile rows and moved Giveaway into More. Mobile keeps the logo, Inventory, Collection, Sold, and More, with Reviews added in a dedicated cell. More highlights on Giveaway, and Reviews still links to the clean URL. No SQL, database, or route authorization changes.
- Updated the app shell, generated Reviews and card HTML, responsive navigation CSS, navigation active-state logic and cache references, and the Dev release workflow. All 87 tests passed. Desktop/mobile markup and JS active-state fixtures passed, including widths from 320 to 1920 px. Interactive browser and Safari testing were not performed.
- Release `43723403183`, SEO refresh `43723403262`, and Pages `43723432573` succeeded. Both ZIPs passed integrity checks, and the served homepage, Reviews page, navigation JS, and CSS matched the release. Production remains `2026-11-15-v03`.

## Production promotion of Dev Reviews v05 — 2026-11-15

- Development `2026-11-15-v05` was promoted to Production `2026-11-15-v03` for the Reviews frontend and SEO, including the account filter removal from Dev v04. Production release `43720319868`, SEO `43720319942`, and Pages `43720343524` succeeded. Rollback ref verified at `0c19b5af5fd7b3aa8eabe612c0af5b5de36ca3f1`.
- The Production Reviews page and sitemap were served and verified. No SQL was required. Interactive browser testing and Google indexing were not verified.

## Development clean Reviews URL — 2026-11-15-v05

- Previous Dev release: `2026-11-15-v04`. Source `6a3629f2447ab1db957d8078a76772b9bac6eac9`. [Manifest and ZIP checksums](release-manifests/2026-11-15-v05.txt).
- Reviews is served at `/Collect_TCG_Dev/dev/reviews/` with its own canonical URL, title, description, Open Graph metadata, HTML heading and summary, navigation links, and sitemap entry. Existing `#/reviews` links continue to load the existing Reviews module. The Dev page retains noindex. No review-star markup, database changes, or Production changes.
- Updated the SEO generator, review HTML and sitemap, app shell and router entry points, and Dev workflows. All 87 tests passed. Route fixtures covered clean and legacy entry, other hash navigation, and card and home compatibility. SEO self-tests passed in both modes. Interactive browser and Safari sessions were not run.
- Development release `43717636532` verified and uploaded both ZIPs. SEO refresh `43717636589` and Pages `43717679766` completed successfully. HTTP asset checks matched the deployed Reviews HTML, sitemap, and routing modules. Production remains `2026-11-15-v02`.

## Development Reviews release — 2026-11-15-v04

- Previous Dev release: `2026-11-15-v03`. Source `e604639ff90bf15e57e7c481dae6706dfb1e48ed`. [Manifest and ZIP checksums](release-manifests/2026-11-15-v04.txt).
- Removed the eBay account dropdown and its event binding. eBay Seller Feedback shows one newest-first list across all seller accounts, with ten entries per page. Seller names, reputation totals, Collector Reviews, and Owner connection/sync controls are retained. No SQL or database changes.
- Changed `dev/src/features/content/reviews.js`, its cache-version entry points, and the Development release workflow. The separate Dev SEO workflow now rebases before publishing generated pages to handle concurrent baseline commits.
- All 87 tests and repository/release checks passed. The local pagination fixture covered 267 records across sellers, first/last and single-page states, empty/error handling, and public Owner-control visibility. Dev release `43715462716` verified and uploaded both ZIPs. Dev SEO `43715546596` passed on retry with the workflow fix. Dev Pages `43715567778` succeeded, and the deployed Reviews module and entry files matched the release. Interactive browser/Safari testing was not performed. Production remains `2026-11-15-v02`.

## Development Reviews release and Production promotion — 2026-11-15

- Development `2026-11-15-v03`, previous `2026-11-15-v02`, source `1b92e890e98e21363cba8236b3ed74eb16c09f9e`. [Manifest and ZIP checksums](release-manifests/2026-11-15-v03.txt). Development release workflow `43712762172` passed repository and SEO checks and verified both ZIPs. The pagination and OAuth routing fixtures passed.
- Production `2026-11-15-v02` promoted the Reviews frontend only. Production release `43712857967` and Pages `43712903625` succeeded, with rollback ref verified at `28a13c67d0bcded8dcfb2704be54973646a8050c`. This promotion reused the existing feedback cache and sync endpoints. No SQL or backend change for the frontend promotion.

## eBay Reviews Production promotion check — 2026-11-15
- Deployed shared OAuth callback `ebay-oauth-connect-dev` v5. An authenticated Owner can bind the Production return path into the one-time OAuth state when initiating a Production connection. State validation precedes destination selection, and existing Dev grants and callback requests continue to target Dev. Local tests exercised cancellation, tampering, replay, destination allowlisting, and the Owner authorization boundary. A signed-in live eBay OAuth round trip was not exercised.
- The Dev repository validation suite (87 tests, repository and CSS checks, release contracts), SEO workflow guard, and generator self-test passed at source `3c2e222e047137689d9a313453528b898a25fe31`.
- Full Production promotion remains blocked. The active deletion endpoint v6 returns HTTP 503 for deletion notifications, and the feedback cache stores comment, feedback ID, and seller account without the comment author's account identifier. The deletion workflow and backfill must be verified before publishing stored eBay comments in Production. Production remained on `2026-11-15-v01`.

## Daily eBay seller feedback sync — 2026-11-16

- The shared background job `collect-tcg-ebay-feedback-weekly-dev` now runs daily at 09:00 JST (00:00 GMT) via applied migration `dev_2026_11_16_v01_ebay_feedback_daily`. It retains its existing job name and signed command. The same eBay feedback cache supplies Dev and Production Reviews. No website deployment or Supabase Edge Function change was required.
- Confirmed the active daily schedule and identical job command. A manual run of the exact scheduled command returned HTTP 204 and advanced the success timestamps for accounts 1, 2, 3 and 5 at 17:23 JST. Account 4 is unconnected. The first timer-triggered daily run is due November 17 at 09:00 JST.

## Development weekly eBay seller feedback sync — 2026-11-15
- Approved shared Supabase migrations `dev_2026_11_15_v04_ebay_feedback_weekly` and `dev_2026_11_15_v05_ebay_feedback_weekly_signatures` were applied. Active job `collect-tcg-ebay-feedback-weekly-dev` was initially scheduled for Mondays at 09:00 JST (00:00 GMT), with separate requests for enabled, OAuth-connected accounts.
- `ebay-feedback-weekly-dev` v2 is active. The signing key stays in Vault. Requests use three-minute, seller-bound signatures, claimed once by the service-role-only RPC. The original token was rotated and its verifier disabled after the managed queue retained default grants.
- A manual execution of the exact scheduled command returned HTTP 204 and advanced the success timestamps for accounts 1 and 3. Replaying the signed requests returned HTTP 403. Verified the public and authenticated roles cannot execute the claim RPC. Accounts 2, 4 and 5 were unconnected. The first scheduled execution is pending.
- Public Reviews and Owner/OAuth changes remain subject to the Development release gate. The eBay OAuth callback currently returns to Development, and the active account-deletion endpoint rejects notifications until verification is implemented. No Production promotion was applied.

## Development Reviews pagination — 2026-11-15 (validation pending)
- Public eBay Seller Feedback and Collector Reviews show ten entries per page with Previous and Next controls. The eBay account filter returns to page one and shows an account-specific empty state. eBay feedback is retrieved in ordered batches beyond the former 100-row cap so reputation totals cover the full imported list.
- All 87 repository tests, reference/CSS checks, release contracts, SEO workflow guard and generator self-test passed locally. A fixture with 267 eBay entries and 21 Collector Reviews exercised page limits, account filtering, totals, empty/error handling, and public view. Browser desktop/mobile/Safari and live backend checks pending. No SQL or policy changes. No release manifest or packages for this change.
- Dev Pages deployment succeeded in run `43711238718` for `671fc6d5`. In SEO run `43711226288`, tests and generated-file validation passed, but the generated files could not be pushed because the automated baseline commit advanced `main` first.

## Development eBay reputation emphasis — 2026-11-15 (validation pending)
- Updated `dev/src/features/content/reviews.js` to highlight live imported eBay positive percentage in a green reputation panel, show prominent positive/neutral/negative counts, and retain the distinction from separate website five-star reviews. Responsive three-column counts and empty-feedback fallback included. Owner eBay connection controls moved below seller feedback into an Owner-only panel; public feedback filtering remains.
- Source committed `e8eebea2d475cc1a1308d07a5fdaf2f5ce150856`; JS syntax parsed. Browser desktop/mobile and Safari UI not exercised; no release manifest, ZIPs or release validation. Production unchanged. No SQL required.

## Development five-account eBay OAuth — 2026-11-15 (configuration and validation pending)
- Applied shared Supabase migration `dev_2026_11_15_v03_ebay_oauth_connections`: restricted, RLS-enabled Dev OAuth state and encrypted connection tables. Existing feedback and Production review tables unchanged.
- Deployed `ebay-oauth-connect-dev` v2: verified Owner starts one-time state-bound OAuth, callback verifies exact eBay account with Trading GetUser, AES-GCM encrypts refresh token and stores ciphertext only, then redirects to Dev Reviews. Requires Supabase secrets `EBAY_RUNAME` and a base64 32-byte `EBAY_TOKEN_ENCRYPTION_KEY`; eBay RuName callback must point to the deployed function. These configurations are not confirmed.
- Deployed `ebay-feedback-sync-dev` v4: per-account refresh-token use, retaining first-account legacy access-token fallback. Dev Reviews now shows account Connect/Reconnect, Sync All, and account filter. JS syntax parsed; Edge Functions bundled and deployed. OAuth live roundtrip, account linking, refresh, all-account sync, UI browser tests and scheduling are not tested/complete. No release packages or manifest. Production unchanged.

## Development Reviews eBay summary refinement — 2026-11-15 (validation pending)
- Confirmed 25 imported eBay feedback records, all positive. Updated `dev/src/features/content/reviews.js` to show eBay positive percentage and sentiment counts in leading summary; website stars and average remain separately labeled. eBay sentiment is not misrepresented as five-star ratings.
- Dev source committed `fb6d4cd87eead26ae29bc4067501122a603770df`. Browser and syntax execution not independently verified; no package/manifest created. Production unchanged.

## Development eBay feedback CORS fix — 2026-11-15 (validation pending)
- Live Supabase function logs confirmed browser `OPTIONS` preflight requests returned HTTP 405 on `ebay-feedback-sync-dev` v2; database had 0 imported feedback rows. Updated function to return 204 with CORS headers for preflight and include CORS headers on JSON responses. Deployed Edge Function v3 ACTIVE, source commit `a2fbeebc96002101780ea705e5ea8342ab663f67`.
- Owner JWT verification and service-role authorization remain unchanged. End-to-end browser retry and import still pending. Production frontend unchanged. No release packaging.

## Development eBay feedback Owner authorization fix — 2026-11-15 (validation pending)
- User's first import test returned `Unauthorized` because v1 required exact service-role bearer. `ebay-feedback-sync-dev` v2 now accepts an authenticated Supabase user token only after `auth.getUser` validation and server-side `app_owners` membership lookup; service-role bearer remains accepted for trusted backend invocation. JWT gateway remains enabled.
- Development Reviews module now exposes an Owner-only `Sync eBay Feedback` button invoking the function with the existing authenticated Supabase client for `collect_tcg_1`. Public visitors cannot invoke via the button. Deployed Edge Function v2 confirmed; website JS committed but not independently tested or packaged. End-to-end Owner import and UI tests pending. No Production promotion.

## Development eBay feedback import — 2026-11-15 (validation pending)
- Deployed `ebay-feedback-sync-dev` Edge Function v1 from `supabase/functions/ebay-feedback-sync-dev/index.ts`. Requires service-role bearer authorization and JWT gateway. Fetches seller feedback for allowlisted accounts 1–5, paginates, upserts into existing `public.ebay_feedback_dev` with account/feedback ID deduplication, and records per-account status. Uses `EBAY_USER_REFRESH_TOKEN` if configured, otherwise short-lived `EBAY_USER_ACCESS_TOKEN`.
- Deployment confirmed. Invocation, actual imported rows, permissions for accounts 2–5, scheduled execution, refresh renewal and end-to-end UI verification not tested/configured. Shared feedback table held zero rows before this change. Production frontend untouched. No release manifest or packages.

## Development eBay feedback API probe — 2026-11-15 (validation pending)
- Deployed JWT-protected read-only Edge Function `ebay-feedback-probe-dev` version 1, source `supabase/functions/ebay-feedback-probe-dev/index.ts`. Uses securely configured `EBAY_USER_ACCESS_TOKEN` to request first-page seller feedback via Trading API `GetFeedback` for allowlisted `collect_tcg_1` through `collect_tcg_5`; returns only aggregate metadata, no raw comments or tokens.
- User confirmed saving token in Supabase; value was not read. Deployment observed, but authenticated invocation and actual eBay feedback retrieval **not tested**. No DB writes, scheduled sync, or Production frontend changes. No release packages or manifest created.


- 2026-11-15 follow-up: deployed `ebay-feedback-probe-dev` v2 to return first-page positive/neutral/negative breakdown without exposing buyer details. First attempted deployment failed to bundle due to malformed regex; corrected source committed and v2 deployment confirmed. Live invocation of v2 pending. No feedback imported, no database writes or Production changes.

## Development eBay account-deletion endpoint — 2026-11-15 (validation pending)
- Explicitly approved shared-Supabase deployment: isolated Edge Function `ebay-account-deletion-dev` version 1. Source: `supabase/functions/ebay-account-deletion-dev/index.ts`.
- GET implements eBay SHA-256 challenge response only after secure `EBAY_DELETION_VERIFICATION_TOKEN` configuration. POST fails closed with 503 until signed notification validation and actual data deletion are implemented. **Do not register with eBay yet.**
- No credentials configured; no feedback or notifications imported. Production frontend untouched. Deployment observed, end-to-end testing and release packaging pending.

## Current Development release — 2026-11-15-v02

- Previous Development release: `2026-11-15-v01`. [Release manifest and ZIP checksums](release-manifests/2026-11-15-v02.txt).
- Removed the Inventory eBay callout and its styles. The quick-filter button reads “Listed on eBay” in desktop and mobile markup and continues to use `quick=ebay`.
- All 87 tests, release contracts, CSS checks, SEO generator self-test, and both ZIP integrity checks passed. No SQL required. Interactive desktop, mobile, and Safari testing was not performed for this release.
- Promoted to Production `2026-11-15-v01`. Pages served the new label. Production rollback-anchor advancement remains unconfirmed.

## Previous Development release — 2026-11-15-v01

- Previous Development release: `2026-11-14-v04`. [Release manifest and ZIP checksums](release-manifests/2026-11-15-v01.txt).
- Inventory now shows an eBay callout above the filter toolbar. One link opens eBay-listed Inventory and the other opens Contact, which lists the official eBay accounts. Desktop quick filter label is “Listed on eBay”; mobile keeps “On eBay” for fit.
- All 87 tests, release contracts, CSS checks, SEO generator self-test, and both ZIP integrity checks passed. Both links were exercised on deployed desktop Development; all 88 resulting cards had eBay badges, and Contact exposed the official accounts. Interactive mobile and Safari checks were not performed. No SQL required.

## Previous Development release — 2026-11-14-v04

- Previous Development release: `2026-11-14-v03`. [Release manifest and ZIP checksums](release-manifests/2026-11-14-v04.txt).
- On eBay replaces Championship in desktop and mobile listing quick filters. It uses the existing eBay listing marker and persists in the listing URL. Championship landing links retain their existing behavior. No SQL required.
- All 87 tests, Dev release contracts, SEO generator self-test, and both ZIP integrity checks passed. Development desktop browser showed 85 eBay-marked tiles out of 85 results and restored the filter on reload. Mobile markup and CSS were checked without an interactive mobile or Safari session.
- Promoted to Production `2026-11-14-v03`. Production Pages served the new filter code, and the release manifest records ZIP integrity checks. Production rollback-anchor advancement remains unconfirmed.

## Photo Library rename — 2026-11-14

- Owners can rename saved originals from Add Card and Edit Card. Renaming keeps the image extension and affects the private original only. Published listing copies use separate storage.
- Rename migration: `migrations/2026/2026-11-14-v03-OWNER-PHOTO-LIBRARY-RENAME.sql`. Production rollout uses the same private library so existing saved originals remain available. The release manifests record packaging and validation.

## Development Photo Library — 2026-11-14 (validation pending)

- Owner Add Card and Edit Card can save JPEG, PNG and WebP originals to the private `owner-card-photo-library-dev` bucket and select multiple files for the existing listing preview. Direct uploads and URL entry remain available. Saved listing copies still use the established listing image pipeline.
- Migration: `migrations/2026/2026-11-14-v02-OWNER-PHOTO-LIBRARY-DEV.sql`. Applied to the shared Supabase project with explicit approval. SQL readback confirmed the private bucket, allowed image formats, size limit, and Owner-only read/upload policies. Existing listing image storage is independent.
- Development repository validation, JavaScript syntax checks, SEO generator self-test, and a mocked storage flow passed. Owner and non-Owner end-to-end Storage API testing and interactive browser testing remain pending. No new release manifest or packages have been recorded.

## Latest release and promotion — 2026-11-14

- Development: `2026-11-14-v01`; previous `2026-11-12-v07`; manifest `release-manifests/2026-11-14-v01.txt`; package source `a9e2d7fd08aedd9c9b45596a5481be2b1d18b635`; manifest commit `b433461d7013edce2cb87e45619193180de31c38`.
- Development passed all 86 tests, repository and CSS checks, release contracts, and the SEO generator self-test. The full and patch ZIPs passed integrity checks. File names and checksums are in the immutable manifest.
- The release workflow uses `npm run validate` in place of stale cache-version checks. The registered Facebook generator is exercised with Sold, Available, group-friendly, and missing-price cases. Sold posts show one USD price line and preserve the saved eBay URL.
- Desktop inventory sort and filter controls use 11px labels and 40px heights at widths of 992px and above. The eBay checkbox measures 18 × 18px. Development desktop Cloud Browser confirmed these measurements at 1363 × 936 before packaging. The release workflow did not include interactive browser testing.
- About Us lists the five official eBay accounts. The experimental eBay feedback feature and its separate SQL migration stayed in Development. The promoted storefront changes required no SQL.
- Production: `2026-11-14-v01`; previous `2026-11-12-v06`; manifest `release-manifests/2026-11-14-v01.txt` in the Production repository; promoted from Development `2026-11-14-v01`. Production package source `4ab6679f643755f29d10c4ba2e076f9bc248dad5`; manifest commit `19f60813cf3eac2073073b9c7edb652069f5f315`.
- Production Pages served the new asset version. The last observed `production-last-known-good` ref was `e1047a76f9c6570bf9b6e2f8cd16b3431f2df355`, so rollback-anchor advancement is unconfirmed. No interactive Production browser test was performed.
- The November 13 notes below record the state at the time. Sold Facebook post behavior is covered by the November 14 tests, and Production had already received the sold-post and Insights updates on November 13. End-to-end Insights device capture remains unverified.

## Current reconciled state — 2026-11-10

### Previous validated releases (2026-11-05-v01)
- Development: `2026-11-05-v01`; previous `2026-11-03-v02`; manifest `release-manifests/2026-11-05-v01.txt`; package source `9f8312141068c2e7f33b85b8b341863255ff71ae`.
- Development full ZIP: `Collect-TCG-Dev-2026-11-05-v01-full.zip` (SHA256 `6d00cb3c09bf04efea15d45a705b807ed07f6a8c75e7b2de4c2ecc3971dafe24`).
- Development patch ZIP: `Collect-TCG-Dev-2026-11-03-v02-to-2026-11-05-v01-patch.zip` (SHA256 `f1c31d9090c662e3e1b5f60742c4e912a0ceaba025b71cc238662a413b694eec`).
- Production: `2026-11-05-v01`; previous `2026-11-03-v02`; manifest `release-manifests/2026-11-05-v01.txt`; package source `838e0fcdba04101c2dca4558d21de722c6a6b4e6`; manifest/rollback commit `d7696ef2988ffd41bc6a20e1345ff46736fc7aeb`.
- Production full ZIP: `Collect-TCG-Production-2026-11-05-v01-full.zip` (SHA256 `37849152060388021a885d2530225edc316cc6a2ae8f83c6855f8540cc1b65ad`).
- Production patch ZIP: `Collect-TCG-Production-2026-11-03-v02-to-2026-11-05-v01-patch.zip` (SHA256 `20e1b0d970ad47a9b67b958f22cc18cd8914bdcc4668a2cf51bec17f02b4b878`).
- Development v01 release validation, packages, immutable manifest and GitHub Pages deployment succeeded. Development SEO refresh also succeeded after updating the baseline checker and legacy analytics cache-version assertions.
- Production v01 independently passed the Production release workflow; packages and immutable manifest were recorded; GitHub Pages deployment succeeded; `production-last-known-good` advanced to `d7696ef2988ffd41bc6a20e1345ff46736fc7aeb`.
- No new SQL/Edge Function/RLS migration was required. Interactive desktop/mobile/Safari browser testing and live Production opening were not performed.

### Promoted Development changes
- Facebook single-card posts include an optional saved eBay listing URL after the Collect TCG card URL.
- Sale conversion snapshots resolve the actual card creation date from the database when omitted from the local card object. Unknown dates are recorded as unknown rather than inventing a January 2000 listing date.
- SEO card titles now include game and series to distinguish similarly named cards.
- Preserve Production-specific QR Generator, scanner endpoint, analytics/privacy boundaries and stable SEO URLs. Keep Development analytics-test exclusions out of Production.
- Development's `tools/check.mjs` and `tools/release-contracts.sh` were corrected to match the current baseline format and analytics cache version; Production's `tools/check-production.mjs` baseline validation was updated accordingly.
- All prior `2026-11-03-v02` release history remains immutable.

### Shared Supabase data correction
- On 2026-11-04, the existing sale snapshot `card_sale_snapshots.id=43` for LUFFY (`card_id=c21edd25-757c-4f5c-aa5f-0e909c3e0ca4`) was explicitly approved and updated from `days_listed=9803` to `34` in the shared database; readback confirmed 47 snapshots, average 10 days, and no snapshots over 1000 days. This data fix affects both environments and does not imply a Production frontend deployment.

### Latest validated releases — 2026-11-05-v02
- Development `2026-11-05-v02` (previous `2026-11-05-v01`), manifest `release-manifests/2026-11-05-v02.txt`, source `c45f6ae7ea4815aae1e3bc4c4c7078d54b92fd1d`. Development Release workflow 42034890411 succeeded, including JavaScript syntax, regression and eBay-footer checks, SEO, repository/CSS validation, full/patch package integrity. Development Pages deployment 42034939622 succeeded.
- Development full ZIP `Collect-TCG-Dev-2026-11-05-v02-full.zip` SHA256 `f3ce34887b14ffbc1f2db1e173c46dae9f81404d8cf5e4473b55675fe549a3cb`; patch ZIP `Collect-TCG-Dev-2026-11-05-v01-to-2026-11-05-v02-patch.zip` SHA256 `6d401a0eeaaa7678750de5ae2ff85c3a2c185548186446e1ed0ac64c139293b1`.
- Production `2026-11-05-v02` (previous `2026-11-05-v01`), promoted from Development `2026-11-05-v02`, manifest `release-manifests/2026-11-05-v02.txt`, package source `698ef031a53425d55a4c278c92736f6a7a0775be`, manifest/rollback commit `d0d90b1bdbc9a117a49749680aa5e2c3be974555`. Production Release workflow 42035576367 succeeded after correction of two stale retained-module cache checks; Production Pages deployment 42035628327 succeeded and rollback anchor was advanced.
- Production full ZIP `Collect-TCG-Production-2026-11-05-v02-full.zip` SHA256 `499590cb45084667e9a10f0572500bc506ac4821b5438fb5bd3b15f217cce441`; patch ZIP `Collect-TCG-Production-2026-11-05-v01-to-2026-11-05-v02-patch.zip` SHA256 `399ca43693702f5307862147107ca2ab5c309c73d925ee598a09122a66180383`.
- Both Full Card List and Short Drop Facebook posts include exactly one footer listing the five official eBay accounts from the Contact page. Removed the phrase about viewing seller history and feedback. Only `posts-card-list.js`, its cache import in `posts.js`, and release workflow files were changed for the promotion; Production-specific modules remain retained.
- SQL required: No. Validation limitations: interactive desktop/mobile/Safari browser tests not performed; live Production not opened to avoid analytics contamination.

### Previous Development release — 2026-11-07-v01
- Development `2026-11-07-v01` (previous `2026-11-05-v02`), manifest `release-manifests/2026-11-07-v01.txt`, package source `89d2bc6c17a9cfbba62de3812201328880706baf`, manifest commit `45f0301a1a3b397cc472b10569f6659c634efb90`.
- Purpose: show country attribution on each Owner Insights **Recently Viewed Cards** entry using the existing Qualified View country analytics. The compact line shows attributed country names with per-country view counts when repeated; unattributed cards show `Country unknown`.
- Development full ZIP `Collect-TCG-Dev-2026-11-07-v01-full.zip` SHA256 `3b70f4167c19b00e1f757265ca6d5ea68e608b091f05de4cce91a51ebbdbd6ad`; patch ZIP `Collect-TCG-Dev-2026-11-05-v02-to-2026-11-07-v01-patch.zip` SHA256 `d45ab6d9a5b888ac497562c83da4f322a99468253b8834b5a8f43cbbaaaf47dd`.
- Development Release workflow `42379012389` succeeded, including feature regression tests, all Development JavaScript syntax checks, the Recently Viewed country attribution contract, retained eBay/FX/HEIC contracts, SEO generation, repository/CSS/release contracts and package integrity.
- Development Pages deployment `42379034500` succeeded for the manifest commit.
- SQL/database/RLS/Edge Function change required: No. The UI reuses existing `get_country_card_view_insights` data; no shared Supabase state was changed.
- Refactoring review: no related refactor warranted; the implementation is localized to Owner Insights.
- Validation limitations: interactive desktop/mobile/Safari browser testing was not performed.
- Production was subsequently promoted as `2026-11-07-v01`; that Production release is recorded in the Production repository baseline.

### Latest Development release — 2026-11-10-v05
- Development `2026-11-10-v05` (previous `2026-11-10-v04`) adds **Download all listing images** to the desktop Card Details **More** menu.
- The action downloads a ZIP containing the listing photos only; it excludes the Inventory QR. The existing eBay-generator ZIP retains its Inventory QR, while existing sold/reserved download-watermark behavior remains unchanged.
- Source commit: `c45f417c114c04bc87bfbcd5fc8e7a63e58cb25a`; immutable manifest: `release-manifests/2026-11-10-v05.txt`, recorded at `161a3ca9a9eafe0ea72d4712fdd646ffa08f3c31`.
- Full ZIP: `Collect-TCG-Dev-2026-11-10-v05-full.zip` (SHA256 `2db713cb43a646936f443ce45ecc561b203cb10c6da0b919356ccefa9ea50386`).
- Patch ZIP: `Collect-TCG-Dev-2026-11-10-v04-to-2026-11-10-v05-patch.zip` (SHA256 `22790b3fae7127ee7966277579d956d50e006eaf0ea76998c831ed17cb63a9ba`).
- Development Release workflow `42822845948` passed feature tests, all Development JavaScript syntax checks, eBay/FX/HEIC and desktop listing-image ZIP contracts, SEO self-test/generation/output validation, repository/CSS/release contracts, and package integrity. Development Pages workflow `42822908713` built and deployed successfully.
- SQL/database/RLS/Edge Function change required: No.
- Refactoring: Reviewed and performed a localized optional `includeInventoryQr` flag in the shared ZIP helper so the new listing-photo ZIP does not duplicate download logic; existing eBay-generator behavior remains unchanged.
- Validation limitations: interactive desktop/mobile/Safari browser testing was not performed.

### Latest Development release — 2026-11-10-v04
- Development `2026-11-10-v04` (previous `2026-11-10-v03`) makes the paired mobile **Contact to Buy** and **View on eBay ↗** actions compact while retaining equal dimensions.
- The shared mobile row was reduced from 150px to 78px. Both action labels remain two-line, touch-friendly controls; desktop, the contact chooser, and eBay-link eligibility are unchanged.
- Source commit: `2777969a4476c95cae58ef41c7bbca2d6a1d77c9`; immutable manifest: `release-manifests/2026-11-10-v04.txt`, recorded at `718395f5dd1fce773ac453b82e446fcb9a4cb14e`.
- Full ZIP: `Collect-TCG-Dev-2026-11-10-v04-full.zip` (SHA256 `76f2bfc8843ad673ace756a01b6c1b9fc219c205f10111cadd6f6077a7760ced`).
- Patch ZIP: `Collect-TCG-Dev-2026-11-10-v03-to-2026-11-10-v04-patch.zip` (SHA256 `7cb424eb851338c2b244896d315aff238e7cd144dd855b9d7e2aa7fb436e2cda`).
- Development Release workflow `42816058283` passed all feature tests, Development JavaScript syntax checks, repository/CSS/release contracts, SEO self-test/generation/output validation, and package integrity. Development Pages workflow `42816110205` built and deployed successfully.
- SQL/database/RLS/Edge Function change required: No.
- Refactoring: Reviewed — no additional refactor warranted; the correction is a single localized sizing adjustment.
- Validation limitations: interactive desktop/mobile/Safari browser testing was not performed.

### Latest Development release — 2026-11-10-v03
- Development `2026-11-10-v03` (previous `2026-11-10-v02`) makes the paired mobile **Contact to Buy** and **View on eBay ↗** actions identical in width and height.
- The existing two-column grid is retained; both actions now share one 150px mobile row and the Contact-to-Buy summary fills its row. Desktop behavior, the contact chooser, and the eBay link rules remain unchanged.
- Source commit: `ec4b5963bfdbb97978a9267bd2654f1371d7d589`; immutable manifest: `release-manifests/2026-11-10-v03.txt`, recorded at `58e2d4fa8e5a5fc03b1b84a74ed599ea784cd348`.
- Full ZIP: `Collect-TCG-Dev-2026-11-10-v03-full.zip` (SHA256 `b80a2392dff51828ffb8e2ceeb6787dd74db234c7fde53cbc25da571aaa4ae34`).
- Patch ZIP: `Collect-TCG-Dev-2026-11-10-v02-to-2026-11-10-v03-patch.zip` (SHA256 `519ec81e9fc4d27aa641ee711db92d6e252437fa9d3e6c299ee5bbd3658ce7ba`).
- Development Release workflow `42815165653` passed all feature tests, Development JavaScript syntax checks, repository/CSS/release contracts, SEO self-test/generation/output validation, and package integrity. Development Pages workflow `42815225880` built and deployed successfully.
- SQL/database/RLS/Edge Function change required: No.
- Refactoring: Reviewed — no further change warranted; the correction is localized to the paired-action style contract.
- Validation limitations: interactive desktop/mobile/Safari browser testing was not performed.

### Latest Development release — 2026-11-10-v02
- Development `2026-11-10-v02` (previous `2026-11-10-v01`) adds a public **View on eBay ↗** action beside **Contact to Buy** on card details.
- The action is shown only for available cards that are marked On eBay and have a valid saved HTTPS eBay listing URL. It opens the listing in a new tab with `noopener noreferrer`; absent/invalid URLs and all other statuses retain the existing contact-only path.
- Source commit: `de9e37f083a19c77de5de6a10939d62c1bd61662`; immutable manifest: `release-manifests/2026-11-10-v02.txt`, recorded at `a56497d6b0d0d3318b88d0a742bb8bd8cd294228`.
- Full ZIP: `Collect-TCG-Dev-2026-11-10-v02-full.zip` (SHA256 `45e40f9cd1fe8a50dc130cd6b055adcc8fb7e8d484174cadb7790893c3998a33`).
- Patch ZIP: `Collect-TCG-Dev-2026-11-10-v01-to-2026-11-10-v02-patch.zip` (SHA256 `90d2c7be3606b865e61b7bc8fc3ed6a493048febccdf4bf29bf22565effa2486`).
- Development Release workflow `42812194085` passed: feature regression tests, all Development JavaScript syntax checks, direct card-detail eBay CTA contract, retained eBay/FX/HEIC and country-attribution contracts, SEO self-test/generation/output validation, repository/CSS/release contracts, and package integrity.
- SQL/database/RLS/Edge Function change required: No. The implementation reuses the existing saved eBay URL and validation.
- Pages note: the initial manifest-commit deployment `42812250564` was superseded by the subsequent baseline commit; the application code itself had already been published in Pages run `42811977818` before v03.
- Validation limitations: interactive desktop/mobile/Safari browser testing was not performed.

### Latest Development release — 2026-11-10-v01
- Development `2026-11-10-v01` (previous `2026-11-07-v01`) updates the Owner **eBay Messages → After Purchase** template to state: “It will be shipped over the weekend.”
- Source commit: `aba745c2aa04ca7088f1f8a26f79ad65d5c4fb25`; immutable manifest: `release-manifests/2026-11-10-v01.txt`, recorded at `52fb6719eabb35424cc76ee9de312f43c473535f`.
- Full ZIP: `Collect-TCG-Dev-2026-11-10-v01-full.zip` (SHA256 `733a7205ab05dfa602507856bad7c959d8e81849b6c5f92893ac62a1257ef92b`).
- Patch ZIP: `Collect-TCG-Dev-2026-11-07-v01-to-2026-11-10-v01-patch.zip` (SHA256 `6a82e9014e5ce35b7ce2bffe3e9d02641fd594b6c30570201343170868e5fe59`).
- Development Release workflow `42790879267` passed: feature tests, all Development JavaScript syntax checks, eBay weekend-dispatch contract, retained contracts, repository/CSS/release contracts, SEO self-test/generation/output validation, and package integrity.
- Development Pages build/deploy workflow `42790925157` completed successfully for the manifest commit.
- SQL/database/RLS/Edge Function change required: No.
- Refactoring: reviewed; no application-code refactor warranted. The release workflow now rebases its manifest commit before pushing, preventing a concurrent SEO refresh from rejecting a completed release record.
- Validation limitations: interactive desktop/mobile/Safari browser testing was not performed.

## Historical Development release record (2026-11-03-v01)
Development release at time of this record: `2026-11-03-v01`
Previous Development: `2026-11-02-v03`
Development release manifest: `release-manifests/2026-11-03-v01.txt`
Development v01 package source commit: `8d7a606445ce485a484235136902efdc4a0d7147`
Development v01 manifest commit: `e1eb3109a8eab4fade3293214c375649adb38d1b`

### Development package record — 2026-11-03-v01
- Full ZIP: `Collect-TCG-Dev-2026-11-03-v01-full.zip`
- Full SHA256: `f9fcde33367e3183e7abf1e8515e1050a9a14a1ad19eb28a49f5a5b9cd659867`
- Patch ZIP: `Collect-TCG-Dev-2026-11-02-v03-to-2026-11-03-v01-patch.zip`
- Patch SHA256: `728a8e4fb80cdfdadc702e0fb64ee8d187cd959e0e76c7e1b69a8382e6024e2e`

Current Development behavior:
- Owner Inventory Tools has a dedicated `eBay` category consolidating `eBay Messages`, `eBay Ban List`, and `eBay Listing Status`.
- eBay Messages contains separate `After Purchase` and `After Shipped` templates. The After Shipped template asks a satisfied buyer to leave positive feedback for the store.
- The legacy Buyer Messages Activity link is removed from the rendered Inventory Tools navigation by the consolidated eBay tools module.
- The existing eBay Ban List remains Owner-only and Supabase/RLS protected; its old route redirects into `Inventory Tools > eBay > eBay Ban List`.
- Existing Listed on eBay status, optional eBay URL, public On eBay badge and Owner `On eBay only` inventory filter remain retained.
- MYR below RM400 continues current-rate USD/SGD conversion rounded to the nearest whole amount; RM400+ retains the established upward pricing rule.
- Development SEO refresh remains release-agnostic, was regenerated/validated for this release, and retains `noindex,nofollow,noarchive`.
- Owner-only AI Card Scanner, QR Generator, generators, private analytics and established Owner Inventory Tools remain retained.
- SQL/schema/RLS/Edge Function change required by `2026-11-03-v01`: No.

Development v01 validation completed:
- feature regression tests passed;
- all Development JavaScript syntax checks passed;
- eBay tools/messages/ban-list/listing-status contracts passed;
- retained FX and HEIC contracts passed;
- repository/CSS/release contracts passed;
- SEO self-test, generation and output validation passed;
- full/patch ZIPs created and integrity-checked;
- immutable manifest/checksums recorded.

Development validation limitations:
- Interactive desktop/mobile/Safari browser testing was not performed for v01.

## Historical Production release record (2026-11-03-v01)
Production release at time of this record: `2026-11-03-v01`
Previous Production: `2026-11-02-v03`
Development promoted from: `2026-11-03-v01` source `8d7a606445ce485a484235136902efdc4a0d7147`
Production release manifest: `release-manifests/2026-11-03-v01.txt`
Production v01 package source commit: `d5b23f2448bf4b8af35d8bff9d58099fe9531b9a`
Production v01 manifest commit / validated rollback anchor: `c907d0c685ef0e0b6f3b36d82dc997855c44c0ba`

### Production package record — 2026-11-03-v01
- Full ZIP: `Collect-TCG-Production-2026-11-03-v01-full.zip`
- Full SHA256: `97f2c93f24aad47f67943fb85f6ad7069bbb4f03c1804a506aa9214b29ad9636`
- Patch ZIP: `Collect-TCG-Production-2026-11-02-v03-to-2026-11-03-v01-patch.zip`
- Patch SHA256: `272ffed4f7800cc198028d902a954c0dd3def361e8878a20c6a863eb391bcf08`

### Production 2026-11-03-v01
Purpose: consolidate Owner eBay tools under Inventory Tools > eBay, add a separate After Shipped feedback message, and refresh Production SEO output.

Current Production behavior:
- Owner Inventory Tools now exposes a dedicated `eBay` category with `eBay Messages`, `eBay Ban List`, and `eBay Listing Status`.
- eBay Messages contains separate After Purchase and After Shipped copyable templates; After Shipped asks satisfied buyers for positive store feedback.
- eBay Ban List remains Owner-only and protected by existing Supabase RLS; the former standalone route redirects into the consolidated eBay tools area.
- Existing eBay listing-status controls and public On eBay behavior are retained.
- Production-specific QR Generator, scanner endpoint, analytics/privacy boundaries, generators, Contact to Buy, giveaways and stable public URLs remain retained.
- Production SEO was regenerated and validated with index/follow card metadata, sitemap/robots checks and UUID exclusion.
- Below RM400 FX whole-number conversion and RM400+ upward pricing behavior remain unchanged.
- SQL/database/RLS/Edge Function change required by v01: No.

Production v01 validation completed:
- rollback anchor validated;
- all Production JavaScript syntax checks passed;
- Production/retained and consolidated eBay tools contracts passed;
- SEO workflow guard, SEO self-test, regeneration and output validation passed;
- full/patch ZIPs created and integrity-checked;
- immutable `2026-11-03-v01` manifest/checksums recorded;
- GitHub Pages deployment for the release manifest commit completed successfully;
- `production-last-known-good` advanced to `c907d0c685ef0e0b6f3b36d82dc997855c44c0ba` after Pages success.

Production validation limitations:
- Live Production was not manually opened to avoid contaminating Insights.
- Interactive desktop/mobile/Safari browser testing was not performed.

## Historical immutable state retained
- Production `2026-11-02-v03` / Development `2026-11-02-v03` remain immutable and introduced whole-number current-rate FX conversion below RM400.
- Production `2026-11-02-v02` / Development `2026-11-02-v02` remain immutable and introduced normal current-rate FX conversion below RM400 with two-decimal output before v03 changed that low-price output to whole numbers.
- Production `2026-11-02-v01` remains immutable and contains the validated eBay import-duty refusal notice and Buyer Message `Collect TCG` signature promotion.
- Development `2026-11-02-v01` remains immutable as an earlier Development release.
- Production `2026-11-01-v03` remains immutable and contains the release-agnostic SEO/release infrastructure update.
- Production `2026-11-01-v02` remains immutable and contains earlier Buyer Messages/eBay generator messaging promotion.
- Production `2026-11-01-v01` / Development `2026-11-01-v01` remain immutable prior releases containing eBay listing-status and quick-action viewport preservation.
- Production `2026-10-31-v02` / Development `2026-10-31-v02` remain immutable prior releases containing Inventory sorting and responsive toolbar improvements.
- Production `2026-10-31-v01` / Development `2026-10-31-v01` remain immutable prior releases containing Owner image workflow and PSA POP improvements.
- Production `2026-10-30-v04` / Development `2026-10-30-v06` remain immutable prior releases and retain the modern HEIC decoder path.
- Production `2026-10-25-v03` added the Owner eBay Ban List and `migrations/2026/2026-10-25-v03-EBAY-BANLIST.sql`, applied and verified on Supabase project `cbzytysxtdcqxuckspye`.

## Canonical retained behavior
Preserve public card pages/SEO/stable URLs/SPA history; Related Cards/Trending/discovery attribution; Inventory/Collection/Sold/Reserved/Favorites; Inventory sorting and custom ordering; Owner Mode and Owner-only tools; JPEG/PNG/WebP/HEIC/HEIF listing photos; compact Owner Inventory Tools; Owner categories/Unassigned Owners; inventory value; eBay Messages; private analytics/Buyer Preview; Owner-only AI Card Scanner; eBay Ban List and listing status; QR Generator; Post Generators/giveaways; Contact to Buy; Malaysia/Singapore messaging; Supabase/RLS and analytics boundaries; Safari-safe layout; Development analytics-test exclusion in Development only.

## Intentionally removed / excluded
Do not restore Download Share Preview; V200 inquiry basket; V201 custom Share menu/grid; V202 share-menu experiment; V203/V204 compact-layout experiments; abandoned/superseded scanner/layout experiments; old Beta runtime dependencies; Development-only analytics-test behavior in Production; post-v09 duplicate Inventory Manager/dashboard renderer.

## SQL / database baseline
- Latest relevant Production migration remains `migrations/2026/2026-10-25-v03-EBAY-BANLIST.sql`.
- `public.ebay_banlist` remains Owner-only through RLS.
- Card Owner assignment uses existing private `card_owner_private` metadata and authorization.
- Production `2026-11-03-v01` required no SQL/database/RLS/Edge Function change.

## Release contract
A release is complete only after applicable implementation, validation, regression review, committed-file inspection, package integrity checks, immutable manifest, Pages deployment and rollback protection are confirmed. **Tested** means executed; **Statically verified** means repository/code inspection only; **Not tested** means unavailable/not performed. Do not live-open Production for routine testing without explicit authorization.

## Baseline maintenance
Reconcile this file in both Development and Production repositories after every accepted release or meaningful state change. Preserve historical release facts and retained/removed behavior; never rewrite immutable manifests from assumptions.


## Current working baseline — 2026-11-13 (post-release maintenance; not an immutable release)

This section records subsequent GitHub commits and does **not** supersede the last validated immutable release manifest, change the protected rollback anchor, or imply a successful browser-test matrix.

### Production and Development state
- Card-detail purchase-area Safari mitigation: constrain desktop Contact to Buy / eBay purchase action heights and avoid percentage-height stretching of the right column. Development commits `ad868cec` (CSS) and `1ded49da` (stylesheet cache); Production commits `d4d24f0b` (CSS) and `5c0b0d9b` (stylesheet cache).
- eBay Post Generator **Prepare eBay Listing** now downloads the selected card's image ZIP **without copying** the title, item specifics or description to the clipboard. The separate Copy Title, Copy Item Specifics, Copy Description and Copy All controls retain explicit clipboard behavior. Both repositories received the marketplace module update and import-chain cache refresh on 2026-11-13.
- Production eBay generator final code/cache commit: `151003ef591ec570ea11285edf8f7d60b9ae1989`; Development final code/cache commit: `ced0d43f456f3aa2c2ff4d251b3fb8768d1fb063`.
- Existing eBay image ZIP download behavior, Owner access checks, card selection and listing text fields remain retained.
- The 2026-11-13 maintenance changes require no known SQL, Supabase RLS or Edge Function migration.
- **Verification scope:** GitHub write operations succeeded and source behavior was inspected. No interactive Safari/Chrome/Firefox/Edge/mobile regression run, release-package checksum, new immutable release manifest, Pages deployment confirmation or rollback-anchor advancement is claimed for these maintenance commits.

### Forward maintenance rules
- Do not reintroduce automatic clipboard writes in Prepare eBay Listing. Copying must remain an explicit action on a dedicated Copy button.
- Do not restore the desktop percentage-height purchase CTA behavior that caused Safari's tall yellow panel.
- Preserve Development and Production separation; promote only explicitly approved changes. Keep immutable historical release records and last-known-good rollback anchors unchanged until the full release validation contract is satisfied.


## Development working baseline — 2026-11-13 (Facebook sold-price and Insights; pending verification)

- Facebook Post Generator: sold cards replace the "Price & full details" card URL with **Sold Price: USD [recorded price]**. Uses `price_usd` with `price` fallback. If sold price is missing, prints `Price unavailable` rather than an invented price or the URL. Available cards retain their existing card URL. eBay link remains unchanged.
- Development source commits: `6e5a690d` and `949ad234`; updated Post Generator module import `d2217029`. Regression guard added `cd26f10e`.
- Development Insights: latest qualified card view country and Mobile/PC context implemented, with fallback to unknown when unavailable; tracking database migration applied. Device recording and complete Insights rendering have **not** been verified end-to-end; do not claim operational completeness.
- Development SEO refresh workflow: `.github/workflows/dev-seo.yml` executes `npm test`, repository/CSS checks, generator self-test, then generates and validates noindexed Development card pages. Earlier failure was due to stale regression expectations; tests were updated in commit `5b52205`. This baseline update triggers the SEO workflow, but **a successful current run and generated SEO output are not yet confirmed**.
- Production is unchanged by these Development-only changes. Preserve historical release manifests and rollback anchors.


### Development Facebook sold-price correction and SEO regression repair — 2026-11-13
- Sold-card Facebook sales posts now show `💰 SOLD PRICE: USD N` on **one line**, replacing only the original "Price & full details" card URL. Non-sold listings retain that URL.
- Saved **eBay Listing URL must remain present** independently of the website-card URL on sold and available listings; this is mandatory retained behavior. eBay post wrapper corrected in `1664523d`. Sold price layout corrected in `cc1abdfb`.
- Fixed the earlier regression suite's newly added test that referenced undefined `readFileSync` (the test harness imports `fs` and uses `readSource`); updated test assertions for the retained eBay link and single-line SOLD PRICE in `b05a69a0`.
- Browser module cache refresh committed through `ed4696d`.
- The SEO workflow was previously blocked at the test stage. This correction is committed, but **a successful current SEO workflow run is not yet independently confirmed**. Do not label it validated without seeing passing checks, generated files and successful workflow completion.
- Production is unchanged; immutable release manifests and rollback anchors are untouched.

## Owner Photo Library release — 2026-11-14-v03

- Add Card and Edit Card support uploading, selecting and renaming private library originals. Both environments use the existing private bucket so saved originals are available across the two sites. Listing copies are separate.
- The Owner-only rename migration was applied to shared Supabase and policy definitions were verified. Signed-in browser testing remains pending.
- Development checks and mocked upload, rename and attachment passed. See the [release manifest](release-manifests/2026-11-14-v03.txt) for packaging and validation details.
