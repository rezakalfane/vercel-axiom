# AXIOM — Checkpoint 3A.1 Evaluation Report: Variant-Aware Pricing & Inventory Presentation

**Branch:** `feat/cache-components` (starting commit `95f294f`)  
**Status:** Verified locally (`lint`, `tsc --noEmit`, `build`, 12/12 unit tests, read-only live production server checks).

---

## 1. Original Discrepancy

Before Checkpoint 3A.1, product cards and product detail headers displayed only the single product-level `prices.price` field (which equals the minimum variant price in BigCommerce). On multi-variant instruments—such as product `3296` (`AX-PM-003`)—this implied a single price even though configurations differed in price and technical capability.

Similarly, variant rows could display contradictory availability/quantity combinations (e.g., `"In stock — 0 available"`) while parent products displayed `"In stock — Quantity unavailable"`.

---

## 2. Verified Native BigCommerce `priceRange` Support

BigCommerce's Storefront GraphQL API natively returns `prices.priceRange { min { value currencyCode } max { value currencyCode } }` on product queries without requiring additional network calls.

### Historical Reference Data (Product `3296` / `AX-PM-003`)
*Note: These figures are historical verification evidence recorded prior to a manual variant price update and are not current live values.*

| Variant ID | SKU | Historical Price | Currency |
| --- | --- | ---: | --- |
| `18018` | `AX-PM-003-V1` | `1405.00` | EUR |
| `18019` | `AX-PM-003-V2` | `1517.40` | EUR |
| `18020` | `AX-PM-003-V3` | `1629.80` | EUR |

Native product-level response at that time: `price = 1405.00 EUR`, `priceRange = 1405.00 – 1629.80 EUR`.

### Why Native `priceRange` Is Preferred
Computing a range client- or server-side from `variants(first: 20)` is unsafe because:
1. Product list/search cards do not fetch variants at all (avoiding extra payload and origin load).
2. Even on product detail pages, `variants(first: 20)` can be incomplete when `pageInfo.hasNextPage` is `true`.
3. BigCommerce's native `priceRange` reflects the full storefront-visible variant set directly from the authoritative origin.

---

## 3. Selected Pricing Presentation Policy (`lib/pricing.ts`)

- **Locale & currency:** Uses `Intl.NumberFormat("en-IE", { style: "currency", currency })`, preserving the currency returned by BigCommerce and catching malformed external currency codes without throwing.
- **Range preference:** Uses `priceRange` when both `min` and `max` are finite, non-negative (`0` preserved as valid), share the same currency, and satisfy `min <= max`.
- **Single vs. range display:**
  - `min === max`: single formatted price (e.g., `€1,405.00`).
  - `min < max`: range formatted with an en-dash (e.g., `€1,405.00 – €1,629.80`) plus the subtle explanatory label `"Price varies by configuration"`.
- **Fallback:** Falls back to a valid product-level `prices.price` when `priceRange` is missing, null, reversed, mixed-currency, or malformed; otherwise displays `"Price unavailable"`.
- **Variant rows:** Individual variants continue displaying their own effective `prices.price` via `formatMoney`.

---

## 4. Raw vs. Displayed Inventory Semantics (`lib/inventory.ts`)

Raw BigCommerce inventory fields (`inventory.isInStock` and `inventory.aggregated.availableToSell`) remain authoritative and unmutated. Customer-facing presentation applies conservative rules consistently across product cards, product summaries, and variant rows:

| `isInStock` | `availableToSell` | Displayed Status | Displayed Quantity |
| --- | --- | --- | --- |
| `true` | Positive (`> 0`) | `In stock` | `N available` |
| `true` | `null` / `undefined` | `In stock` | `Quantity unavailable` |
| `true` | `0` | `In stock` | `Quantity unavailable` |
| `false` | `0` | `Out of stock` | `0 available` |
| `false` | Positive (`> 0`) | `Out of stock` | `Quantity unavailable` |
| `null` / `undefined` | Any | `Availability unknown` | `Quantity unavailable` |

This prevents misleading `"In stock — 0 available"` or `"Out of stock — 5 available"` labels, avoids inferring that inventory tracking is disabled, and preserves the raw distinction between availability and quantity for future AI tool grounding.

---

## 5. Commercial Data Freshness vs. Stable Content Cache Reuse

- **Preview Deployment freshness observation:** After a manual BigCommerce update changed `AX-PM-003-V1` to `€1,499.00`, the existing Vercel Preview Deployment displayed the updated `€1,499.00` price. That confirmed **commercial data freshness**, but did **not** by itself prove stable content cache reuse across requests.
- **Local production server observation (`next start`):** During read-only live verification of `/products/3296`, two consecutive requests produced:
  - Request 1: `[BigCommerce] ProductCommercialData completed in 263ms` and `[BigCommerce] ProductContent completed in 336ms`.
  - Request 2: `[BigCommerce] ProductCommercialData completed in 205ms` with **no** `ProductContent` origin call (`getProductContent` hit `"use cache"`).
- **Important distinction:** Local `next start` runs in a single long-lived Node process where the in-memory `"use cache"` store persists across requests. On Vercel's deployed runtime, observing fresh commercial prices alone still does not prove cache reuse across serverless invocations without inspecting deployment logs or cache headers for `ProductContent`.

---

## 6. Remaining Limitations of Product-Level Search

- BigCommerce's `searchProducts` filter evaluates **product-level** prices, availability, and custom fields—not per-variant combinations.
- Showing a product price range (`€1,499.00 – €1,629.80`) with `"Price varies by configuration"` prevents implying that every configuration is available at the minimum price, or that every variant satisfies active search filters or budget constraints.

---

## 7. Future AI Evaluation Scenario (Variant-Level Qualification)

**Customer request:**
> *"Find a portable dissolved oxygen meter under €1,500."*

**Historical reference data for product `3296` / `AX-PM-003`** *(historical test evidence, not current live values)*:
- `AX-PM-003-V1`: pH and Conductivity, `€1,405.00`
- `AX-PM-003-V2`: pH and Dissolved Oxygen, `€1,517.40`
- `AX-PM-003-V3`: Dissolved Oxygen, `€1,629.80`

**Expected AI advisor reasoning:**
- A product-level minimum price below the customer's `€1,500` budget (`€1,405.00` historically) does **not** establish that a configuration supporting Dissolved Oxygen is within budget.
- In the historical data, the only variants supporting Dissolved Oxygen (`V2` at `€1,517.40` and `V3` at `€1,629.80`) exceed `€1,500`.
- The AI advisor must distinguish **candidate product discovery** (product-level search match) from **verified configuration-level qualification** (confirming the specific variant's capability and price).

---

## 8. Validation Results & Unresolved Issues

### Automated Validation
- **Unit tests (`node --test lib/pricing-inventory.test.mjs`):** `12/12` passed (covering missing data, single price, equal/distinct ranges, missing/reversed/mixed-currency/malformed ranges, zero price, invalid/non-finite/bad-currency inputs, contradictory inventory, unknown inventory).
- **Lint (`npm run lint`):** Passed with zero errors/warnings.
- **Typecheck (`npx tsc --noEmit`):** Passed with zero errors.
- **Production build (`npm run build`):** Passed cleanly on Next.js `16.4.6` (Turbopack) with `Cache Components enabled`, `Partial Prefetching enabled`, `/` and `/products/[id]` as `◐ (Partial Prerender)`, `/_not-found` as `○ (Static)`, and zero `HANGING_PROMISE_REJECTION` errors.

### Read-Only Live Verification (`next start -p 3099` against live BigCommerce Storefront API)
- `GET /`: HTTP 200, `Showing 12 of 102 matching products`, native price ranges rendered on cards (e.g., `€1,880.00 – €2,030.40`, `€1,499.00 – €1,629.80`), `"Price varies by configuration"` present, next-page cursor present.
- `GET /?after=...`: HTTP 200, 12 cards, `"First page"` link rendered.
- `GET /?q=meter`: HTTP 200, `Showing 12 of 22 matching products`.
- `GET /?q=meter&maxPrice=1500`: HTTP 200, `Showing 9 of 9 matching products`.
- `GET /?environment=Field`: HTTP 200, `Showing 12 of 25 matching products`.
- `GET /products/3296` (reference case): HTTP 200, product header rendered `€1,499.00 – €1,629.80`, `"Price varies by configuration"`, `In stock`, `Quantity unavailable`; variants rendered `AX-PM-003-V1` (`€1,499.00`), `AX-PM-003-V2` (`€1,517.40`), `AX-PM-003-V3` (`€1,629.80`), each with `In stock` and `Quantity unavailable` (no `"0 available"` contradiction).
- `GET /products/3294`: HTTP 200, `€1,880.00 – €2,030.40`, `"Price varies by configuration"`; variants `AX-PM-001-V1` (`€1,880.00`, `3 available`) and `AX-PM-001-V2` (`€2,030.40`, `6 available`).
- `GET /products/999999999` and `GET /products/3299`: Streamed not-found UI cleanly (`notFound()` triggered inside `<Suspense>`).

### Unresolved Issues / Notes
- Because `notFound()` executes inside a `<Suspense>` boundary on the partially prerendered `/products/[id]` route, the initial HTTP status is `200` while the streamed response renders the not-found UI (standard Next.js PPR streaming behavior; documented here rather than restructuring Suspense boundaries).
- Multi-request `"use cache"` reuse on Vercel Preview/Production serverless instances still requires deployment-log verification when deployed.
