# AXIOM — Read-Only Catalog Quality Audit (Checkpoint 1C)

This audit evaluates `data/products.json`, `data/categories.json`, and verified BigCommerce Storefront GraphQL responses (`docs/bigcommerce-verification.md`). No source data, BigCommerce records, or application code were modified. Missing specifications are never invented.

---

## 1. Executive Summary & Baseline Counts

| Metric | Value | Source |
| --- | --- | --- |
| Products in local catalog export | `120` | `data/products.json` |
| Products visible in Storefront GraphQL | `102` | `site.products.collectionInfo.totalItems` |
| Categories in category export | `25` (5 top-level, max depth 3) | `data/categories.json` |
| Products with explicit variants | `75` (`193` total variants) | `data/products.json` |
| Products without explicit variants | `45` | `data/products.json` |
| Inventory tracking: `variant` | `69` (all 69 have variants) | `data/products.json` |
| Inventory tracking: `product` | `39` (none have variants) | `data/products.json` |
| Inventory tracking: `none` | `12` (6 with variants, 6 without) | `data/products.json` |
| Export products with zero total inventory | `18` (6 product-tracked + 12 variant-tracked) | `data/products.json` |
| Price field currency mismatch | Export uses `price_usd`; live Storefront returns `EUR` (1:1 numeric values, e.g., `1880.0`) | Export vs. GraphQL |

### Category Hierarchy (`data/categories.json`)
- **Instruments & Meters** (`bc: 1140`, 2 child branches)
- **Optical Analyzers** (`bc: 1141`, 3 child branches)
- **Sensors & Probes** (`bc: 1142`, 1 child branch)
- **Reagents & Consumables** (`bc: 1143`, 1 child branch)
- **Accessories & Parts** (`bc: 1144`, 1 child branch)

### Zero-Inventory & Untracked Products (Export)
- **Product-tracked with `level = 0` (6):** `3319 (AX-BI-006)`, `3339 (AX-CM-001)`, `3345 (AX-CM-007)`, `3399 (AX-RT-016)`, `3402 (AX-RT-019)`, `3405 (AX-AC-002)`.
- **Variant-tracked with all variants `inventory_level = 0` (12):** `3299 (AX-PM-006)`, `3302 (AX-PM-009)`, `3305 (AX-PM-012)`, `3322 (AX-BI-009)`, `3325 (AX-BI-012)`, `3342 (AX-CM-004)`, `3359 (AX-PE-001)`, `3362 (AX-PE-004)`, `3365 (AX-PE-007)`, `3379 (AX-PE-021)`, `3382 (AX-PE-024)`, `3385 (AX-RT-002)`.
- **Untracked (`tracking = "none"`) (12):**
  - With variants (6): `3296 (AX-PM-003)`, `3313 (AX-PM-020)`, `3316 (AX-BI-003)`, `3333 (AX-SP-005)`, `3353 (AX-TB-005)`, `3373 (AX-PE-015)`.
  - Without variants (6): `3336 (AX-SP-008)`, `3356 (AX-TB-008)`, `3376 (AX-PE-018)`, `3393 (AX-RT-010)`, `3396 (AX-RT-013)`, `3413 (AX-AC-010)`.
- **Visibility note:** The 18 zero-inventory export records match the 18-product gap (`120 - 102`), and `3299` and `3302` were directly verified to return `product: null` in Storefront GraphQL. However, complete visibility reconciliation across all 18 records has not yet been executed in Storefront GraphQL and remains an open item.

---

## 2. Core Attribute Value Distributions

All 120 products populate `Measurement parameter`, `Application`, and `Environment`, but heavy use of composite strings fragments BigCommerce native `ProductAttributeSearchFilter` facets.

### `Environment` (120/120 populated — 4 unique values)
| Value | Count | Composite? | Notes |
| --- | --- | --- | --- |
| `Field / Laboratory` | `51` | Yes (`/`) | Cannot match a filter for `"Field"` or `"Laboratory"` alone. |
| `Field` | `29` | No | Portable meters (`3294`–`3313`), field analyzers/accessories. |
| `Laboratory` | `21` | No | Benchtop meters (`3314`–`3328`), lab spectrophotometers/turbidimeters. |
| `Industrial Process` | `19` | No | Process analyzers/sensors (`3330`, `3335`–`3338`, `3343`, `3358`–`3367`, `3371`–`3373`, `3379`). |

### `Measurement parameter` (120/120 populated — 57 unique values; 50/120 composite)
- **Fragmentation:** 57 distinct strings across 120 products. 50 products use comma- or slash-separated composites (e.g., `"pH, Conductivity"`, `"pH, Conductivity, Dissolved Oxygen (DO)"`, `"Ammonia / Nitrite / Nitrate / Multi-Parameter Colorimetry"`).
- **Generic catch-all:** `17` products use `"Water Quality"` (`3304`, `3318`, `3328`, `3335`, `3344`, `3347`, `3358`, `3367`, `3370`, `3404`–`3413` subset, etc.) and `6` use `"Multi-Parameter"` (`3315`, `3320`, `3341`, `3343`, `3344` subset, etc.), reducing technical filter precision.
- **Top values:** `Water Quality` (17), `pH` (10), `Turbidity` (8), `Multi-Parameter` (6), `Turbidity, Suspended Solids` (6), `pH, Conductivity` (4), `SAC` (4), `Conductivity / TDS` (4), `pH/Oxydo Reduction Potential (ORP)` (3), `mV/pH, Conductivity, Temperature (°C or °F)` (3), `Multi-Parameter Colorimetry` (3).
- **Impact on discovery:** Filtering `Measurement parameter = "pH"` matches only the 10 products whose exact string is `"pH"`, missing `pH, Conductivity` (4), `pH, Conductivity, Dissolved Oxygen (DO)` (2), `pH/ORP` (1), `pH/Oxidation Reduction Potential (ORP)` (1), `pH/Oxydo Reduction Potential (ORP)` (3), `pH, Temp` (1), `Turbidity, pH` (1), and `mV/pH, Conductivity, Temperature...` (4).

### `Application` (120/120 populated — 42 unique values; 100/120 composite)
- **Fragmentation:** 100 of 120 products store comma-delimited lists of 2–3 applications (e.g., `"Groundwater, Influent for Wastewater, Municipal Water"` [17], `"Municipal Water, Production Water, QA/QC Lab"` [7], `"Industrial Wastewater, Municipal Water, Nutrient Monitoring"` [7]).
- **Only 20 products** have single-value applications (`Field & Laboratory Support` [10], `Municipal Water` [5], `Pre-Treatment` [2], `Membrane Protection` [2], `Petrochemical` [1]).
- **Impact on discovery:** A filter for `"Municipal Water"` matches only 5 products instead of the dozens of municipal-water products buried in comma-separated combinations.

---

## 3. Spelling, Terminology & Formatting Inconsistencies

| Issue | Field | Affected Products (`bc_product_id (SKU)`) |
| --- | --- | --- |
| **Misspelling: `Oxydo`** instead of `Oxidation` (`pH/Oxydo Reduction Potential (ORP)`) | `Measurement parameter` | `3321 (AX-BI-008)`, `3322 (AX-BI-009)`, `3323 (AX-BI-010)` (3) |
| **Duplicate token: `Conductivity / TDS / TDS`** | `Measurement parameter` | `3316 (AX-BI-003)` (1) |
| **Duplicate token: `Membrane Protection, Nutrient Monitoring, Nutrient Monitoring`** | `Application` | `3362 (AX-PE-004)`, `3363 (AX-PE-005)`, `3382 (AX-PE-024)`, `3383 (AX-PE-025)` (4) |
| **Inconsistent parameter naming** (`pH/ORP` vs `pH/Oxidation Reduction Potential (ORP)` vs `pH/Oxydo Reduction Potential (ORP)`; `Dissolved Oxygen (DO)` vs `Dissolved Oxygen`; `Temp` vs `Temperature` vs `Temperature (°C or °F)`) | `Measurement parameter` | `3299 (AX-PM-006)`, `3301 (AX-PM-008)`, `3302 (AX-PM-009)`, `3303 (AX-PM-010)`, `3306 (AX-PM-013)`, `3313 (AX-PM-020)`, `3317 (AX-BI-004)`, `3321`–`3326`, `3368 (AX-PE-010)` |
| **Missing space: `AXIOM P-SeriesStandard Laboratory or Rugged Field`** | `Compatible probes` | `3294`–`3302`, `3307`–`3313` (`AX-PM-001`–`009`, `AX-PM-014`–`020`) (16) |
| **Missing space: `>200 ReagentKeytests per full battery charge`** | `Power requirements` | `3304 (AX-PM-011)`, `3340 (AX-CM-002)`, `3346 (AX-CM-008)`, `3347 (AX-CM-009)` (4) |
| **Double prefix: `AX-AX-TU5300`** | `Measurement range`, `Compatible probes` | `3351 (AX-TB-003)`, `3356 (AX-TB-008)` (2) |
| **Concatenated product name: `AX-BenchPortable`** | `name` | `3407 (AX-AC-004)` (1) |
| **Case/formatting drift in keypad & logging strings** (`Soft keypad (silicone)` vs `Soft keypad (Silicone)`; `5,000 data points` vs `5000 data points`; `50/60 Hz` vs `50 - 60 Hz`) | `Connectivity`, `Data logging`, `Power requirements` | `3317 (AX-BI-004)` vs `3324`–`3327`; `3301 (AX-PM-008)`, `3313 (AX-PM-020)` vs `3299`, `3300`, `3302`, `3312`; `3318`, `3328` vs `3317`, `3324`–`3326` |
| **Case drift in variant option names** (`Body material` [5] vs `Body Material` [3]) | `variants[].options` | 8 variants across sensor/probe products |
| **Raw HTML tags (`<br />`, `<sup>`, `<sub>`) in custom fields** | `Accuracy`, `Measurement range`, `Method / Compliance`, `Measurement parameter`, `Compatible probes`, `Power requirements` | **39 entries across 33 products**, including `3303`, `3305`, `3330`, `3333`, `3336`–`3339`, `3341`, `3342`, `3348`, `3350`–`3352`, `3355`–`3357`, `3359`–`3361`, `3363`–`3366`, `3371`–`3373`, `3381`, `3393`, `3398`, `3399`, `3402`, `3403` |

---

## 4. Missing or Semantically Invalid Technical Attributes

### Custom Field Coverage (out of 120 products)
- **100% populated:** `Measurement parameter` (120), `Application` (120), `Environment` (120).
- **Partially populated:** `Measurement range` (102), `Method / Compliance` (79), `Operating temperature` (70), `Compatible probes` (53), `Protection rating` (51), `Connectivity` (51), `Accuracy` (36), `Data logging` (35), `Cable length` (32), `Number of tests` (26), `Power requirements` (23), `Dimensions` (15), `Light source` (13).

### Semantically Invalid Values (with Affected IDs & SKUs)

1. **`Measurement range` contains boolean `Yes` / `No` (10 products):**
   - `Yes` (8): `3294 (AX-PM-001)`, `3295 (AX-PM-002)`, `3296 (AX-PM-003)`, `3300 (AX-PM-007)`, `3307 (AX-PM-014)`, `3308 (AX-PM-015)`, `3309 (AX-PM-016)`, `3312 (AX-PM-019)`.
   - `No` (2): `3299 (AX-PM-006)`, `3301 (AX-PM-008)`.
2. **`Measurement range` contains environmental operating temperature/humidity or pressure instead of analyte range (39 products):**
   - Identical copy of `Operating temperature` (37): `3304 (AX-PM-011)`, `3305 (AX-PM-012)`, `3318 (AX-BI-005)`, `3327 (AX-BI-014)`, `3328 (AX-BI-015)`, `3329 (AX-SP-001)`, `3330 (AX-SP-002)`, `3334 (AX-SP-006)`, `3335 (AX-SP-007)`, `3336 (AX-SP-008)`, `3337 (AX-SP-009)`, `3338 (AX-SP-010)`, `3340 (AX-CM-002)`, `3347 (AX-CM-009)`, `3349 (AX-TB-001)`, `3350 (AX-TB-002)`, `3352 (AX-TB-004)`, `3353 (AX-TB-005)`, `3354 (AX-TB-006)`, `3355 (AX-TB-007)`, `3357 (AX-TB-009)`, `3359 (AX-PE-001)`, `3360 (AX-PE-002)`, `3361 (AX-PE-003)`, `3364 (AX-PE-006)`, `3365 (AX-PE-007)`, `3366 (AX-PE-008)`, `3370 (AX-PE-012)`, `3371 (AX-PE-013)`, `3372 (AX-PE-014)`, `3376 (AX-PE-018)`, `3377 (AX-PE-019)`, `3378 (AX-PE-020)`, `3379 (AX-PE-021)`, `3380 (AX-PE-022)`, `3382 (AX-PE-024)`, `3383 (AX-PE-025)`.
   - Maximum pressure string instead of pH range (2): `3362 (AX-PE-004)`, `3363 (AX-PE-005)`.
3. **`Measurement range` unit appears mismatched with `Measurement parameter` (7 products):**
   - Dissolved Oxygen range (`0.1 - 20.0 mg/L (ppm), 1 - 200% saturation`) assigned to `pH`-only portable meters (4): `3297 (AX-PM-004)`, `3298 (AX-PM-005)`, `3310 (AX-PM-017)`, `3311 (AX-PM-018)`.
   - Conductivity range (`0.01 µS/cm - 200.0 mS/cm`) assigned to `BOD` meter (1) and generic `Multi-Parameter` benchtop meters (2): `3314 (AX-BI-001)`, `3315 (AX-BI-002)`, `3320 (AX-BI-007)`.
4. **`Measurement range` is unitless (3 products):**
   - `-1500 - 1500` (likely mV for ORP, unit omitted): `3321 (AX-BI-008)`, `3322 (AX-BI-009)`, `3323 (AX-BI-010)`.
5. **`Measurement range` missing (18 products):**
   - 10 accessories (`3404`–`3413`, `AX-AC-001`–`010` — expected) and 8 instruments/sensors (`3319 (AX-BI-006)`, `3343 (AX-CM-005)`, `3344 (AX-CM-006)`, `3345 (AX-CM-007)`, `3346 (AX-CM-008)`, `3358 (AX-TB-010)`, `3367 (AX-PE-009)`, `3374 (AX-PE-016)`).
6. **`Connectivity` contains UI/language values instead of connectivity interfaces (22 of 51 populated):**
   - `Soft Touch Keypad` (16): `3294`–`3302`, `3307`–`3313` (`AX-PM-001`–`009`, `AX-PM-014`–`020`).
   - `Soft keypad (silicone)` / `Soft keypad (Silicone)` (5): `3317 (AX-BI-004)`, `3324 (AX-BI-011)`, `3325 (AX-BI-012)`, `3326 (AX-BI-013)`, `3327 (AX-BI-014)`.
   - `English` (1): `3303 (AX-PM-010)`.
   - *(Note: `3357 (AX-TB-009)` uses vendor-specific `Link2sc`; `3352 (AX-TB-004)` and `3355 (AX-TB-007)` list `None`.)*
7. **`Protection rating` contains non-IP values (2 of 51 populated):**
   - `III` (electrical protection class, not IP rating): `3340 (AX-CM-002)`.
   - `PC/ABS Blend Plastic` (housing material, not IP rating): `3357 (AX-TB-009)`.
8. **`Power requirements` contains ambiguous/unqualified values:**
   - `heavy typical day use; 68°F (20°C)`: `3305 (AX-PM-012)`.
   - `200` (missing unit): `3306 (AX-PM-013)`.
   - `50/60 Hz` or `50 - 60 Hz` without voltage (8): `3317`, `3318`, `3324`–`3328`, `3320` subset.

---

## 5. Product-Level vs. Variant-Level Risks

1. **Price dispersion across all variant products (75/75):**
   - Every single one of the 75 products with explicit variants has **multiple distinct variant prices**.
   - In all 75 cases, product-level `price_usd` equals `min(variant.price)`. Treating product-level price as the exact price of a specific configuration is incorrect (verified on `3294`: product-level EUR `1880.00` vs. variant `18013` / `AX-PM-001-V2` at EUR `2030.40`).
2. **Inventory aggregation mismatch in export vs. Storefront GraphQL (57/69):**
   - In `data/products.json`, 57 of 69 variant-tracked products have a product-level `inventory.level` that does **not** equal the sum of their `variants[].inventory_level` (e.g., `3294` has export `level: 5` vs. variants `3 + 6 = 9`).
   - Live BigCommerce Storefront GraphQL aggregates the variant counts (`availableToSell: 9` for `3294`). However, aggregated quantity still hides per-variant stock (`3` vs. `6`).
3. **Variant-level technical divergence from product-level custom fields:**
   - Variant options encode core technical specifications: `Parameter` (49 variants), `Range` (23), `Probes included` (15), `Model` (11), `Measurement Method` (10), `Sensor` (9), `Mounting Configurations` (9), `Instrument` (8), `Application` (5), `Body material`/`Body Material` (8), `Cable Length` (3), `Probe Type` (3).
   - Example: Product `3294 (AX-PM-001)` has product-level `Measurement parameter = "pH, Conductivity"`, while its variant `18013 (AX-PM-001-V2)` has option `Parameter = "pH, Dissolved Oxygen (DO)"`.
   - **Risk for AI & search:** BigCommerce custom fields live at the **product level**, not the variant level. Neither traditional faceted search nor the AI `searchProducts` tool should claim a specific variant satisfies a constraint or recommend a variant-specific purchase without displaying variant options, prices, and inventory explicitly on the PDP.
4. **Untracked variant products (6/75):**
   - Six products with explicit variants have `inventory.tracking = "none"` (`3296`, `3313`, `3316`, `3333`, `3353`, `3373`). Storefront GraphQL confirmed `3296` and `3313` return `isInStock: true` with `aggregated: null`—availability is known (`true`), while quantity is unknown (`null`).

---

## 6. Minimal Normalization Strategy (BigCommerce Native Facet Compatible)

To improve search and AI grounding without inventing missing technical specs or introducing external search infrastructure:

1. **Remove or clear provably invalid attribute values (do not invent replacements):**
   - Remove `Measurement range` values that are `Yes`/`No` (10 products), duplicates of `Operating temperature` (37 products), pressure strings (2 products), or clearly mismatched parameter units (7 products) unless verified against authoritative specs.
   - Remove non-connectivity values from `Connectivity` (`Soft Touch Keypad`, `Soft keypad (silicone)`/`(Silicone)`, `English` — 22 products) and move housing/class values out of `Protection rating` (`III`, `PC/ABS Blend Plastic` — 2 products).
2. **Apply mechanical text hygiene only:**
   - Strip HTML tags (`<br />`, `<sup>`, `<sub>`) from custom fields (39 entries across 33 products) to prevent broken facet labels.
   - Fix mechanical typos/duplicates: `Oxydo` -> `Oxidation`, `Conductivity / TDS / TDS` -> `Conductivity / TDS`, duplicate `Nutrient Monitoring`, `P-SeriesStandard` -> `P-Series Standard`, `ReagentKeytests` -> `ReagentKey tests`, `AX-AX-TU5300` -> `AX-TU5300`, `AX-BenchPortable` -> `AX-Bench Portable`, `5000` -> `5,000`.
3. **Restrict faceted attributes to low-cardinality controlled vocabularies:**
   - Keep **only** `Environment`, `Measurement parameter`, `Application`, `Protection rating`, and `Connectivity` as candidate faceted custom fields.
   - Treat high-cardinality/heterogeneous fields (`Measurement range`, `Accuracy`, `Operating temperature`, `Data logging`, `Method / Compliance`, `Power requirements`) as **display-only PDP attributes**, not storefront facets.
4. **Normalize multi-valued facets (`Environment`, `Measurement parameter`, `Application`) ONLY after isolated verification:**
   - Split composite values (e.g., `"Field / Laboratory"` -> `"Field"` + `"Laboratory"`; `"pH, Conductivity"` -> `"pH"` + `"Conductivity"`) into repeated BigCommerce custom-field entries sharing the same field name—**contingent on the isolated experiment in Section 7 confirming BigCommerce indexes multiple custom-field entries per key.**
5. **Align local export currency metadata:**
   - Rename or document `price_usd` in export tooling to match the store's actual currency (`EUR`) so future audits do not confuse USD and EUR.

---

## 7. Isolated Single-Product Experiment (Multi-Valued Custom Field Indexing)

Before normalizing composite custom fields across the catalog, run this read-safe experiment on **one isolated product** (e.g., `3294` / `AX-PM-001`, or a dedicated test product):

1. **Baseline capture:** Record the current `customFields` and `searchProducts` facet output for `3294` (currently `Measurement parameter = "pH, Conductivity"`).
2. **Isolated update:** In BigCommerce (single product only), replace the single custom field `Measurement parameter = "pH, Conductivity"` with **two separate custom-field entries** sharing the exact same key:
   - `Measurement parameter` = `pH`
   - `Measurement parameter` = `Conductivity`
3. **Reindex wait & GraphQL verification:** After allowing BigCommerce search indexing to propagate, execute three predefined GraphQL `searchProducts` queries:
   - **Query A:** `productAttributes: [{ attribute: "Measurement parameter", values: ["pH"] }]` -> Check whether `3294` is returned and `ProductAttributeSearchFilter` increments `"pH"`.
   - **Query B:** `productAttributes: [{ attribute: "Measurement parameter", values: ["Conductivity"] }]` -> Check whether `3294` is returned and `"Conductivity"` appears as an atomic facet value.
   - **Query C:** `productAttributes: [{ attribute: "Measurement parameter", values: ["pH", "Conductivity"] }]` -> Observe whether multiple values within one `ProductAttributeSearchFilter` entry evaluate as OR or AND.
4. **Pass / Fallback criteria:**
   - **Pass:** Both Query A and Query B return `3294` and facets list atomic values cleanly -> safe to normalize composite fields via repeated custom-field keys.
   - **Fail (overwrite/collapse/ignore):** Do not split via duplicate keys; instead keep a single primary `Measurement parameter` / `Environment` value for faceting and rely on keyword search + PDP specs for secondary attributes.
5. **Cleanup:** Revert the isolated product to its baseline state if the test fails or before any final catalog batch update.

---

## 8. Content Provenance Risks

| Finding | Scope | Risk Assessment |
| --- | --- | --- |
| **Third-party image CDN URLs (`cdn.hach.com`)** | **120/120 products (`303/303` image URLs)** in `data/products.json` | **High.** Source images originate from `cdn.hach.com`, and BigCommerce-hosted copies retain original manufacturer filenames (`HQ_Claros-11_V2`, `HQ_Series_...`, `TNTplus`, `Intellical`, `SL1000`, `TU5`). Public reuse without explicit permission is an IP risk. |
| **Manufacturer model/trademark remnants in names, specs & copy** | `sc200` (10 descriptions), `TU5` (7 names, 7 descriptions, 2 custom fields), `PHC101` (5 names), `PHC201` (5 names), `HQ411` (3 names/descriptions), `LDO` (1), `FH950` (1), `Chemkey` (1 description), `Link2sc` (1 custom field on `3357`) | **High.** Indicates product copy and model identifiers were lightly adapted from a real manufacturer catalog rather than purely synthetic records. |
| **Manufacturer heritage claim in descriptions** | `"over 80 years of electrochemistry expertise"` in **16 product descriptions** | **Medium.** Residual brand copy that contradicts synthetic demo provenance. |

**Recommendation:** Before any public deployment or external sharing of the AXIOM demo, review and replace third-party product imagery with licensed/placeholder/synthetic assets, strip residual third-party model/trademark strings (`Link2sc`, `sc200`, `Chemkey`, `HQ411`, `TU5`, `PHC101`, `PHC201`, `"80 years"`), and clearly label all catalog records as synthetic demonstration data.
