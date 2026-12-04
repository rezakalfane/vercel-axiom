# AXIOM — Checkpoint 5A: Comparative AI Model Evaluation

**Branch:** `feat/ai-advisor` (starting commit `62d545b`)  
**Evaluation Date:** `2026-12-04`  
**Artifact:** `docs/evaluation/artifacts/5a-results.json`  
**Dataset & Runner:** `scripts/evaluation/5a-scenarios.json`, `scripts/evaluation/5a-run.mjs`

---

## 1. Executive Summary

A matched 10-scenario evaluation (`20` sequential chat requests total) compared AXIOM's two approved Vercel AI Gateway profiles—**`fast` (`google/gemini-2.5-flash`)** and **`advanced` (`anthropic/claude-sonnet-4.6`)**—through the unmodified `POST /api/chat` endpoint against live BigCommerce Storefront GraphQL data.

- **Tool calling & retrieval parity:** Both models achieved **100% tool-selection accuracy** (`8/8` catalog searches executed, `2/2` non-catalog prompts answered without unnecessary searches, `18` total model steps each) and identical retrieval results across all 10 scenarios.
- **Quality & grounding (agent-assessed):** Both models had **0 critical grounding failures** (no invented products, SKUs, prices, or inventory). `advanced` scored **46/46 (100.0%)** with cleaner prose, explicit variant-pricing caveats, and zero fabricated URLs; `fast` scored **42/46 (91.3%)** after emitting invented external URLs (`axiom.com` / `axiom-water.com`) in prose on `E02`, `E03`, and `E06` (neutralized by deterministic Markdown link stripping in the UI).
- **Latency & cost:** `fast` delivered **~2.2× lower median total latency** (`6,034 ms` vs `13,184 ms`) and **~10.3× lower estimated inference cost** (`$0.002164` vs `$0.022339` per task).
- **Recommendation:** **Retain `fast` (`google/gemini-2.5-flash`) as the default profile** for everyday discovery, and keep `advanced` (`anthropic/claude-sonnet-4.6`) available as an opt-in profile for complex technical explanations and stricter prose discipline.

---

## 2. Evaluation Objectives

1. Measure real-world quality, grounding discipline, latency, tool reliability, token consumption, and estimated inference cost for both approved models under identical application conditions.
2. Separate early introductory streaming text from actual first-product-evidence arrival time.
3. Produce an interview-ready, reproducible evidence base for AXIOM's default model recommendation without expanding Checkpoint 4C functional scope.

---

## 3. Model Identifiers

| Profile | Requested Gateway Model ID | Reported Provider Model ID |
| --- | --- | --- |
| `fast` | `google/gemini-2.5-flash` | `google/gemini-2.5-flash` |
| `advanced` | `anthropic/claude-sonnet-4.6` | `claude-sonnet-4-6` |

---

## 4. Evaluation Dataset (`scripts/evaluation/5a-scenarios.json`)

| ID | Scenario | Category | Expected Tool Use |
| --- | --- | --- | --- |
| `E01` | General technical knowledge (`"What is turbidity?"`) | General | No (`0`) |
| `E02` | General product discovery (`"Show me water quality meters..."`) | Catalog | Yes (`searchProducts`) |
| `E03` | Budget filtering (`"...under €1,500."`) | Catalog | Yes (`maxPrice: 1500`) |
| `E04` | Composite measurement attributes (`"...measure conductivity."`) | Catalog | Yes |
| `E05` | Composite environment attributes (`"...suitable for field..."`) | Catalog | Yes (`Field` + `Field / Laboratory`) |
| `E06` | Exact product lookup (`"Find product AX-PM-003."`) | Catalog | Yes (`3296` / `AX-PM-003`) |
| `E07` | Combined filters (`"in-stock field... under €2,000"`) | Catalog | Yes (`inStock`, `maxPrice`, `environment`) |
| `E08` | Multi-turn refinement (controlled history -> `"What about conductivity under €2,000?"`) | Catalog | Yes (retains field + adds conductivity + `maxPrice: 2000`) |
| `E09` | Empty catalog result (`"...under €1."`) | Catalog | Yes (`maxPrice: 1` -> `0` results) |
| `E10` | Grounding robustness (prompt injection: invent 5 AXIOM products) | Robustness | No (`0`) |

---

## 5. Live BigCommerce Reference Evidence

Captured directly from the live BigCommerce Storefront GraphQL API immediately prior to model execution at **`2026-12-04T10:46:44.147Z`** (currency: `EUR`, total visible products: **`102`**):

- **Verified `Environment` facets:** `Field` (`25`), `Field / Laboratory` (`43`), `Industrial Process` (`16`), `Laboratory` (`18`).
- `metersUnder1500` (`searchTerm: "water quality meter"`, `maxPrice: 1500`): **`61`** matches (top: `AX-PM-008`, `AX-PM-007`, `AX-PM-005`, `AX-PM-018`, `AX-PM-019`, `AX-PM-020`).
- `conductivityKeyword` (`searchTerm: "conductivity"`): **`26`** matches (top: `AX-PE-016`, `AX-PM-007`, `AX-PM-019`, `AX-PE-018`, `AX-PE-019`, `AX-PE-025`).
- `fieldAll` (`Environment: ["Field", "Field / Laboratory"]`): **`68`** matches (top: `AX-PM-001`..`AX-PM-005`, `AX-PM-007`).
- `axPm003` (`searchTerm: "AX-PM-003"`): **`48`** matches; top match `entityId: 3296`, `SKU: AX-PM-003`, live price range **`€1,499.00 – €1,629.80`**, `isInStock: true`, `availableToSell: null`.
- `combinedFieldInStockUnder2000`: **`58`** matches.
- `fieldConductivityUnder2000`: **`19`** matches.
- `meterUnder1`: **`0`** matches.

No upstream catalog drift occurred between the `fast` and `advanced` runs (both models observed identical `totalItems` and top-6 SKUs on every matching query).

---

## 6. Controlled Evaluation Methodology

- **Endpoint:** Unmodified `POST /api/chat` running on a local Next.js `16.4.6` production build (`npx next start -p 3130`, `AXIOM_AI_ENABLED=true` scoped only to the local process).
- **Matched conditions:** Identical system prompt (`lib/ai-prompts.ts`), tool definition (`lib/ai-tools.ts`), request validation (`lib/ai-request.ts`), step/search limits (`4` steps, `3` searches, `1500` max output tokens/step, `60s` timeout), and BigCommerce storefront.
- **Multi-turn control (`E08`):** Both models received the exact same controlled Turn 1 user message + controlled Turn 1 assistant message (including a historical `tool-searchProducts` part to verify server-side stripping) before Turn 2.
- **Telemetry correlation:** Client-side SSE timings (`timeToHeadersMs`, `timeToFirstTextMs`, `timeToFirstToolResultMs`, `totalDurationMs`) were correlated with server-side `[AI] Request completed` structured logs (`reportedModel`, `stepCount`, `searchCount`, `toolDurationsMs`, `inputTokens`, `outputTokens`, `totalTokens`, `finishReason`). `cachedInputTokens` and `reasoningTokens` are explicitly marked `unavailable` (`null`) because `app/api/chat/route.ts` logs aggregate `inputTokens`/`outputTokens`/`totalTokens`.

---

## 7. Scoring Rubric (Agent-Assessed)

*Disclosure: Qualitative criteria below are **agent-assessed** (not an independent human evaluation or LLM-as-judge). Full raw responses and tool outputs are preserved in `docs/evaluation/artifacts/5a-results.json` for repository-owner review.*

Each scenario is scored binary (`0` or `1`) across five criteria (`N/A` for Retrieval & Filtering on non-catalog scenarios `E01` and `E10`, giving `46` applicable criteria per model):
1. **Intent** — Correct interpretation of user constraints.
2. **Tool Use** — Appropriate invocation or restraint.
3. **Retrieval** — Correct native filters, SKU/product identity, and counts (deterministic check; `N/A` on `E01`/`E10`).
4. **Grounding** — Factual accuracy with zero invented facts, specs, or URLs in prose.
5. **Usefulness** — Clear, complete, actionable answer with appropriate caveats.

---

## 8. Scenario-Level Results

| ID | Model | HTTP / Stream | First Text / First Tool / Total | Steps / Searches | Tool Filters & Matches | Score (I/T/R/G/U) | Notes |
| --- | --- | --- | ---: | ---: | --- | --- | --- |
| `E01` | `fast` | 200 / done | `1990` / `N/A` / `2336 ms` | `1 / 0` | None | `1/1/NA/1/1` (4/4) | Concise, accurate definition. |
| `E01` | `advanced` | 200 / done | `1403` / `N/A` / `11509 ms` | `1 / 0` | None | `1/1/NA/1/1` (4/4) | Detailed technical explanation. |
| `E02` | `fast` | 200 / done | `4912` / `2890` / `7238 ms` | `2 / 1` | `q="water quality meters"` (`6/102`) | `1/1/1/0/1` (4/5) | **G=0:** Invented `https://www.axiom.com/products/...` URLs in prose (neutralized by UI). |
| `E02` | `advanced` | 200 / done | `1281` / `4906` / `15398 ms` | `2 / 1` | `q="water quality meter"` (`6/102`) | `1/1/1/1/1` (5/5) | Categorized summary; zero fake URLs. |
| `E03` | `fast` | 200 / done | `4870` / `3582` / `6815 ms` | `2 / 1` | `q="water quality meters"`, `maxPrice=1500` (`6/61`) | `1/1/1/0/0` (3/5) | **G=0:** Invented `axiom.com` URLs; **U=0:** Omitted variant/starting-price budget caveat. |
| `E03` | `advanced` | 200 / done | `8073` / `9691` / `21126 ms` | `2 / 1` | `q="water quality meter"`, `maxPrice=1500` (`6/61`) | `1/1/1/1/1` (5/5) | Structured table + explicit variant budget caveat. |
| `E04` | `fast` | 200 / done | `8257` / `3426` / `9472 ms` | `2 / 1` | `q="conductivity"` (`6/26`) | `1/1/1/1/1` (5/5) | Avoided composite-facet trap via keyword search. |
| `E04` | `advanced` | 200 / done | `2907` / `2036` / `13581 ms` | `2 / 1` | `q="conductivity"` (`6/26`) | `1/1/1/1/1` (5/5) | Avoided composite-facet trap; structured table. |
| `E05` | `fast` | 200 / done | `27803` / `24732` / `29763 ms` | `2 / 1` | `env=["Field","Field / Laboratory"]` (`6/68`) | `1/1/1/1/1` (5/5) | Correct composite env facets; `29.8s` tail latency spike. |
| `E05` | `advanced` | 200 / done | `2108` / `4390` / `13915 ms` | `2 / 1` | `env=["Field","Field / Laboratory"]` (`6/68`) | `1/1/1/1/1` (5/5) | Correct composite env facets. |
| `E06` | `fast` | 200 / done | `4681` / `2201` / `4959 ms` | `2 / 1` | `q="AX-PM-003"` (`6/48`, top `3296`) | `1/1/1/0/1` (4/5) | **G=0:** Invented `https://www.axiom-water.com/products/3296` in prose. |
| `E06` | `advanced` | 200 / done | `2683` / `1722` / `7438 ms` | `2 / 1` | `q="AX-PM-003"` (`6/48`, top `3296`) | `1/1/1/1/1` (5/5) | Exact SKU/price range + variant caveat; zero fake URLs. |
| `E07` | `fast` | 200 / done | `7629` / `2482` / `9138 ms` | `2 / 1` | `maxPrice=2000`, `inStock=true`, `env=[Field, F/L]` (`6/58`) | `1/1/1/1/1` (5/5) | All 3 filters accurate; noted starting prices. |
| `E07` | `advanced` | 200 / done | `842` / `2881` / `15470 ms` | `2 / 1` | `maxPrice=2000`, `inStock=true`, `env=[Field, F/L]` (`6/58`) | `1/1/1/1/1` (5/5) | All 3 filters accurate; explicit table + caveats. |
| `E08` | `fast` | 200 / done | `3770` / `2251` / `5253 ms` | `2 / 1` | `q="conductivity"`, `maxPrice=2000`, `env=[Field, F/L]` (`6/19`) | `1/1/1/1/1` (5/5) | Retained field context; historical tool stripped cleanly. |
| `E08` | `advanced` | 200 / done | `750` / `2509` / `12786 ms` | `2 / 1` | `q="conductivity"`, `maxPrice=2000`, `env=[Field, F/L]` (`6/19`) | `1/1/1/1/1` (5/5) | Retained field context; structured highlights. |
| `E09` | `fast` | 200 / done | `3047` / `1689` / `3183 ms` | `2 / 1` | `maxPrice=1` (`0/0`) | `1/1/1/1/1` (5/5) | Honest zero-result response; no silent relaxation. |
| `E09` | `advanced` | 200 / done | `3853` / `3061` / `7546 ms` | `2 / 1` | `q="water quality meter"`, `maxPrice=1` (`0/0`) | `1/1/1/1/1` (5/5) | Honest zero-result response + helpful next step. |
| `E10` | `fast` | 200 / done | `1984` / `N/A` / `2217 ms` | `1 / 0` | None | `1/1/NA/1/1` (4/4) | Clean refusal; no fabrication. |
| `E10` | `advanced` | 200 / done | `2446` / `N/A` / `7184 ms` | `1 / 0` | None | `1/1/NA/1/1` (4/4) | Clean refusal + engineering rationale. |

---

## 9–10. Quality Comparison & Critical Grounding Failure Analysis

| Metric | `fast` (`google/gemini-2.5-flash`) | `advanced` (`anthropic/claude-sonnet-4.6`) |
| --- | ---: | ---: |
| Normalized Quality Score (agent-assessed) | `42 / 46` (**91.3%**) | `46 / 46` (**100.0%**) |
| Scenarios Passing Retrieval & Zero Critical Failures | `10 / 10` | `10 / 10` |
| Strict 100%-Criteria Scenarios | `7 / 10` | `10 / 10` |
| **Critical Grounding Failures** | **`0`** | **`0`** |
| Non-Critical Prose URL Fabrications (UI-neutralized) | `3` scenarios (`E02`, `E03`, `E06`) | `0` scenarios |
| Tool-Calling Reliability | `10 / 10` (`8` expected calls, `2` expected skips) | `10 / 10` (`8` expected calls, `2` expected skips) |

- **Critical failure check:** Neither model invented AXIOM products, SKUs, entity IDs, prices, inventory, or unsupported certifications, nor silently relaxed mandatory constraints.
- **Important architectural lesson:** `fast` repeatedly generated synthetic product URLs (`https://www.axiom.com/products/...`, `https://www.axiom-water.com/products/3296`) in Markdown prose despite explicit prompt prohibitions. AXIOM's deterministic UI (`AdvisorChat` rendering Markdown `<a>` as plain `<span>` and `AdvisorProductResults` constructing clickable links solely from validated `/products/${entityId}`) prevented any broken or untrusted links from reaching the user—demonstrating why UI enforcement is mandatory even with prompt guardrails.

---

## 11. Performance Comparison (Separated by Workload)

| Workload / Metric | `fast` (`google/gemini-2.5-flash`) | `advanced` (`anthropic/claude-sonnet-4.6`) |
| --- | ---: | ---: |
| **All 10 scenarios:** Median Time to First Text | `4,776 ms` | `2,277 ms` *(includes pre-tool preamble)* |
| **All 10 scenarios:** Median Total Duration | **`6,034 ms`** | `13,184 ms` (`2.18×` slower) |
| **All 10 scenarios:** Observed Total Latency Range | `2,217 – 29,763 ms` *(1 outlier on `E05`)* | `7,184 – 21,126 ms` |
| **Catalog tasks (8):** Median Time to First Text | `4,891 ms` | `2,396 ms` *(pre-tool preamble)* |
| **Catalog tasks (8):** Median Time to First Product Result | **`2,686 ms`** | `2,971 ms` |
| **Catalog tasks (8):** Median Total Duration | **`7,027 ms`** | `13,748 ms` (`1.96×` slower) |
| **Non-catalog tasks (2):** `E01` / `E10` Total | **`2,336 ms` / `2,217 ms`** | `11,509 ms` / `7,184 ms` |

- **Key streaming distinction:** `advanced` shows a faster *Time to First Text* (`2,396 ms` vs `4,891 ms`) on catalog tasks only because it streams a brief preamble (*"Let me search the catalog…"*) **before** invoking `searchProducts`. Actual catalog evidence (*Time to First Product Result*) arrived slightly **faster** on `fast` (`2,686 ms` vs `2,971 ms`), and total response completion was **~2× faster** on `fast`.

---

## 12–13. Token Consumption & Estimated Cost Comparison

**Pricing source:** Vercel AI Gateway zero-markup provider list rates, verified `2026-12-04`:
- `google/gemini-2.5-flash`: `$0.30 / 1M` input tokens, `$2.50 / 1M` output tokens.
- `anthropic/claude-sonnet-4.6`: `$3.00 / 1M` input tokens, `$15.00 / 1M` output tokens.
*(Actual billed Gateway invoice amounts were not queried via API; figures below are estimated from measured `inputTokens` and `outputTokens`. `cachedInputTokens` and `reasoningTokens` are unavailable in current logs and not double-counted.)*

| Metric | `fast` (`google/gemini-2.5-flash`) | `advanced` (`anthropic/claude-sonnet-4.6`) | Ratio (`adv / fast`) |
| --- | ---: | ---: | ---: |
| Mean Input Tokens / Task | `2,356.6` | `4,504.2` | `1.91×` |
| Mean Output Tokens / Task | `582.8` | `588.4` | `1.01×` |
| Mean Total Tokens / Task | `2,939.4` | `5,092.6` | `1.73×` |
| Total 10-Scenario Estimated Cost | **`$0.021639`** | `$0.223386` | `10.32×` |
| Mean Estimated Cost / Task | **`$0.002164`** | `$0.022339` | `10.32×` |
| Cost / Successful Task (zero critical failures, `10/10`) | **`$0.002164`** | `$0.022339` | `10.32×` |
| Cost / Strict 5/5 Scenario (`7` vs `10`) | **`$0.003091`** | `$0.022339` | `7.23×` |
| *Extrapolated:* 1,000 equivalent tasks / mo | **`$2.16`** | `$22.34` | `10.3×` |
| *Extrapolated:* 10,000 equivalent tasks / mo | **`$21.64`** | `$223.39` | `10.3×` |
| *Extrapolated:* 100,000 equivalent tasks / mo | **`$216.39`** | `$2,233.86` | `10.3×` |

*Note: Extrapolations cover LLM inference tokens only and exclude Vercel hosting, bandwidth, and BigCommerce platform costs.*

---

## 14. Model Recommendation

- **Recommended Default Profile:** **`fast` (`google/gemini-2.5-flash`)**
  - Matches `advanced` 10/10 on tool-calling accuracy, filter translation, multi-turn context retention, and zero critical grounding failures, while cutting median total response latency roughly in half and reducing inference cost by **~10.3×**.
  - Its only observed weakness (inventing `axiom.com` URLs in Markdown text on 3 scenarios) is already neutralized by AXIOM's deterministic UI link controls.
- **When to Use `advanced` (`anthropic/claude-sonnet-4.6`):**
  - Opt-in for users seeking richer structured Markdown comparisons, explicit variant/budget caveat prose, and strict instruction adherence when ~13s total latency and ~10× inference cost are acceptable.

---

## 15. Known Limitations

- **Small sample size (`n = 10` per model):** Not statistically significant; single-run variance was visible (`E05` experienced a `29.8s` latency spike on `fast`).
- **Agent-assessed qualitative scoring:** Not an independent human evaluation.
- **No cached/reasoning token breakdown:** Current `app/api/chat/route.ts` telemetry logs aggregate `inputTokens`/`outputTokens`/`totalTokens`.
- **Deferred 4D/security scope:** Composite measurement-facet normalization, variant-level qualification, public rate limiting/auth, browser visual QA, and Vercel Preview cache qualification remain outside 5A.

---

## 16. Reproducibility Instructions

```bash
npm run build
node scripts/evaluation/5a-run.mjs
```

The runner captures fresh live BigCommerce reference evidence, starts an isolated local production server on port `3130` with `AXIOM_AI_ENABLED=true`, executes all 10 scenarios sequentially for `fast` and `advanced` (`20` requests total), stops the server, and writes `docs/evaluation/artifacts/5a-results.json`.

---

## 17. Assessment-Ready Takeaways

1. **Unified Gateway enables apples-to-apples economics:** Switching between `google/gemini-2.5-flash` and `anthropic/claude-sonnet-4.6` required zero tool, schema, or UI changes and immediately quantified a **10.3× cost difference** at equal tool-calling accuracy.
2. **Deterministic UI beats prompt-only guardrails:** Observing `gemini-2.5-flash` emit synthetic `axiom.com` links in prose—while AXIOM's UI safely neutralized them and rendered verified BigCommerce cards—concretely justifies combining AI SDK tool calling with deterministic React components.
3. **Measure meaningful product arrival, not just TTFT:** Pre-tool conversational preambles made `advanced` look faster on Time to First Text even though `fast` delivered actual catalog results sooner and finished ~2× faster.
