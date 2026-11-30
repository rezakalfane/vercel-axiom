# AXIOM — BigCommerce GraphQL Verification (Checkpoint 1B)

**Status:** Qualified for application development.

This document records the actual GraphQL Storefront API verification results against the existing BigCommerce demo store. No credentials or tokens are recorded here.

---

## 1. Store Environment Summary

| Property | Verified Value |
| --- | --- |
| Store currency | `EUR` |
| Product filtering | Enabled |
| Inventory tracking | Enabled for relevant products |
| Auth mechanism | Server-side private Storefront API token (`Authorization: Bearer ...`) |

---

## 2. Catalog Visibility & Discrepancy Findings

- **Catalog export vs. Storefront GraphQL count:** The catalog export (`data/products.json`) contains **120** product records, while Storefront GraphQL (`site.products.collectionInfo.totalItems`) reports **102** products.
- **Zero-inventory products:** Products `3299` and `3302`, known to have zero inventory in the catalog export, return `product: null` through the Storefront API.
- **Nonexistent product behavior:** Querying a nonexistent product (`entityId: 999999999`) also returns HTTP `200` with `data.site.product: null`.
- **Discrepancy assessment:** Out-of-stock visibility is a plausible explanation for the 120 vs. 102 discrepancy, but the complete cause across all 18 missing records has **not** been established.
- **Architectural rule:** The application **must respect storefront visibility** and **must not use Management API credentials** to bypass storefront visibility rules. A `product: null` response must be treated as unavailable/not found on the storefront.

---

## 3. GraphQL Search, Variables & Facet Verification

- **GraphQL variables:** Parameterized queries using GraphQL variables were successfully validated.
- **Keyword search (`searchTerm: "meter"`):** Returned **22** total products and exposed native facets:
  - `CategorySearchFilter` (`Category`: e.g., `Instruments & Meters` (21), `Accessories & Parts` (1))
  - `BrandSearchFilter` (`Brand`)
  - `PriceSearchFilter` (`Price`)
  - `OtherSearchFilter` (`Other`)
  - `ProductAttributeSearchFilter` on custom fields: `Application`, `Environment`, `Measurement parameter`, `Measurement range`, `Method / Compliance`, `Operating temperature`, `Compatible probes`, `Connectivity`.
- **Keyword + price + availability filter:** Searching `searchTerm: "meter"` with `price: { maxPrice: 1500 }`, `hideOutOfStock: true`, and `sort: LOWEST_PRICE` returned **9** products.
- **Technical attribute filter:** Filtering `productAttributes: [{ attribute: "Environment", values: ["Field"] }]` returned **25** products.
- **Combined multi-constraint filter:** Combining category, technical attributes, maximum price of `2000`, and availability filtering returned **8** products.
- **Schema error handling:** Querying an invalid field (`imaginaryProductField` on `Product`) returned HTTP `400` with a structured GraphQL `errors` payload.

### `SearchProductsFiltersInput` Introspection

- Introspection of `SearchProductsFiltersInput` succeeded and discovered **13 input fields**.
- Verified key semantics:
  - `searchSubCategories` defaults to `false` (must be set explicitly when searching a parent category and expecting child-category products).
  - Feature-dependent filters (such as custom attribute / product filtering options) may be **silently ignored** by BigCommerce if the corresponding store feature is disabled or unconfigured.
  - Confirmed active filter fields tested in Checkpoint 1B include `searchTerm`, `price` (`maxPrice`), `hideOutOfStock`, `productAttributes`, and category filtering.
  - *Note:* The full verbatim 13-field introspection JSON was not included in the pasted log; paste the raw introspection output here if a complete field-by-field table is needed later.

### Design Consequence

Traditional search and the AI `searchProducts` tool will **reuse a single, common, predefined GraphQL search operation** driven by validated filter variables (rather than maintaining separate query paths or allowing model-generated GraphQL).

---

## 4. Inventory Availability vs. Inventory Quantity

Direct Storefront GraphQL queries confirmed the distinction between availability (`inventory.isInStock`) and quantity (`inventory.aggregated.availableToSell`):

| Product `entityId` | Price (EUR) | `inventory.isInStock` | `inventory.aggregated.availableToSell` | Interpretation |
| --- | --- | --- | --- | --- |
| `3294` | `1880.0` | `true` | `9` | Available; tracked aggregated quantity (`9`) |
| `3295` | `2000.0` | `true` | `37` | Available; tracked quantity (`37`) |
| `3296` | `1405.0` | `true` | `null` | Available (`isInStock: true`); quantity unknown/untracked |
| `3297` | `1995.0` | `true` | `117` | Available; tracked quantity (`117`) |
| `3298` | `1250.0` | `true` | `61` | Available; tracked quantity (`61`) |
| `3313` | `1425.0` | `true` | `null` | Available (`isInStock: true`); quantity unknown/untracked |

**Verified rule:** `aggregated: null` means quantity is unknown/untracked—it does **not** imply unknown availability when `isInStock` is `true`. The UI and AI advisor must preserve unknown quantities as unknown rather than fabricating numbers or equating `null` with out of stock.

---

## 5. Variant-Level Price & Inventory Verification

Variant-level price and inventory retrieval succeeded for product `3294` (`AX-PM-001`):

| Scope | Entity ID | SKU | Price (EUR) | Available Quantity |
| --- | --- | --- | --- | --- |
| Product (aggregated) | `3294` | `AX-PM-001` | `1880.00` | `9` (aggregated) |
| Variant | `18012` | `AX-PM-001-V1` | `1880.00` | `3` |
| Variant | `18013` | `AX-PM-001-V2` | `2030.40` | `6` |

**Verified rules:**
- Product-level commercial information (`1880.00` EUR, `9` aggregated) **must not be interpreted as variant-specific commercial information** (e.g., `AX-PM-001-V2` is `2030.40` EUR with `6` available).
- The MVP supports **product discovery and variant information display**, but **not checkout or variant-specific purchase recommendations**.

---

## 6. Measured Storefront GraphQL Latency

Ten sequential requests were executed against `$BC_GRAPHQL_URL` querying `site.product(entityId: 3294) { entityId name sku description }`:

| Request | HTTP Status | TTFB | Total |
| --- | --- | --- | --- |
| 1 | 200 | `0.388512s` | `0.389500s` |
| 2 | 200 | `0.321399s` | `0.368652s` |
| 3 | 200 | `0.308905s` | `0.313203s` |
| 4 | 200 | `0.293188s` | `0.293851s` |
| 5 | 200 | `0.310076s` | `0.310502s` |
| 6 | 200 | `0.337622s` | `0.338665s` |
| 7 | 200 | `0.309310s` | `0.351514s` |
| 8 | 200 | `0.344898s` | `0.348299s` |
| 9 | 200 | `0.390988s` | `0.393987s` |
| 10 | 200 | `0.313449s` | `0.316782s` |

- **TTFB statistics (n = 10):** `293 ms` min / `317 ms` median / `332 ms` mean / `391 ms` max.
- **Total time statistics (n = 10):** `294 ms` min / `343 ms` median / `342 ms` mean / `394 ms` max.
- **Takeaway:** ~294–394 ms per direct GraphQL round-trip reinforces the value of caching stable product content with Next.js Cache Components while keeping dynamic price/inventory reads targeted and bounded.

---

## 7. Separately Tracked Open Items (Non-Blocking for Checkpoint 2)

Detailed affected product IDs, SKUs, distributions, normalization rules, and provenance findings are documented in `docs/catalog-quality.md`. Key open items tracked separately from application foundation work:

1. **Catalog quality & custom-field cleanup:** Semantically invalid values (`Measurement range` with `Yes`/`No`, copied operating temperatures, mismatched units; `Connectivity` with keypad/language values; HTML tags in 39 custom-field entries across 33 products; typos/duplicates).
2. **Content provenance:** All 120 export records (`303` image URLs) reference `cdn.hach.com`, and third-party product/trademark strings appear in names, descriptions, and custom fields; requires remediation before public sharing.
3. **Complete visibility reconciliation:** Full Storefront GraphQL verification of the 18-product difference between the 120-record catalog export (which contains exactly 18 zero-inventory products: 6 product-tracked + 12 variant-tracked) and the 102 products visible in Storefront GraphQL.
4. **Multi-valued custom-field normalization:** Multi-valued attributes (`Measurement parameter` 50/120, `Application` 100/120, `Environment` 51/120) use composite strings; requires the isolated single-product indexing experiment in `docs/catalog-quality.md` before any batch normalization.

---

## 8. Qualification Decision

**Checkpoint 1B is qualified for application development.** Direct Storefront GraphQL connectivity, parameterized search variables, native faceted filtering, inventory availability/quantity semantics, variant commercial retrieval, and baseline latency are all verified. The human developer may proceed to **Checkpoint 2 (Next.js foundation)** manually.
