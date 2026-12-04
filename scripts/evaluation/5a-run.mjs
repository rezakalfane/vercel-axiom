import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const PORT = Number(process.env.AXIOM_EVAL_PORT || 3130);
const BASE = `http://localhost:${PORT}`;
const SCENARIOS_PATH = path.resolve("scripts/evaluation/5a-scenarios.json");
const ARTIFACT_PATH = path.resolve("docs/evaluation/artifacts/5a-results.json");
const LOG_PATH = path.resolve("/tmp/axiom-5a-eval-server.log");

// Verified zero-markup Vercel AI Gateway provider list pricing (USD per 1M tokens, checked 2026-12-04)
const MODEL_PRICING_USD_PER_1M = {
  "google/gemini-2.5-flash": { input: 0.3, output: 2.5 },
  "anthropic/claude-sonnet-4.6": { input: 3.0, output: 15.0 },
};

const PROFILES = [
  { profile: "fast", requestedModel: "google/gemini-2.5-flash" },
  { profile: "advanced", requestedModel: "anthropic/claude-sonnet-4.6" },
];

function loadEnvLocal() {
  const envPath = path.resolve(".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed
      .slice(eq + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

async function bcGraphQL(query, variables = {}) {
  const url = process.env.BC_GRAPHQL_URL;
  const token = process.env.BC_STOREFRONT_TOKEN;
  if (!url || !token) {
    throw new Error("Missing BigCommerce Storefront credentials");
  }
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`BigCommerce HTTP ${res.status}`);
  const json = await res.json();
  if (json.errors?.length || !json.data) {
    throw new Error("BigCommerce GraphQL error");
  }
  return json.data;
}

async function collectReferenceEvidence() {
  const retrievedAt = new Date().toISOString();
  const searchQuery = `
    query RefSearch($filters: SearchProductsFiltersInput!, $first: Int!) {
      site {
        search {
          searchProducts(filters: $filters) {
            products(first: $first) {
              collectionInfo { totalItems }
              edges {
                node {
                  entityId
                  name
                  sku
                  prices {
                    price { value currencyCode }
                    priceRange {
                      min { value currencyCode }
                      max { value currencyCode }
                    }
                  }
                  inventory {
                    isInStock
                    aggregated { availableToSell }
                  }
                }
              }
            }
            filters {
              edges {
                node {
                  __typename
                  name
                  ... on ProductAttributeSearchFilter {
                    attributes(first: 50) {
                      edges { node { value productCount } }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  `;

  const all = await bcGraphQL(searchQuery, {
    filters: { hideOutOfStock: false },
    first: 5,
  });
  const envFacet = all.site.search.searchProducts.filters.edges
    .map((e) => e.node)
    .find(
      (n) =>
        n.__typename === "ProductAttributeSearchFilter" &&
        n.name === "Environment"
    );

  const queries = {
    metersUnder1500: { searchTerm: "water quality meter", price: { maxPrice: 1500 } },
    conductivityKeyword: { searchTerm: "conductivity" },
    fieldAll: {
      productAttributes: [
        { attribute: "Environment", values: ["Field", "Field / Laboratory"] },
      ],
    },
    axPm003: { searchTerm: "AX-PM-003" },
    combinedFieldInStockUnder2000: {
      price: { maxPrice: 2000 },
      hideOutOfStock: true,
      productAttributes: [
        { attribute: "Environment", values: ["Field", "Field / Laboratory"] },
      ],
    },
    fieldConductivityUnder2000: {
      searchTerm: "conductivity",
      price: { maxPrice: 2000 },
      productAttributes: [
        { attribute: "Environment", values: ["Field", "Field / Laboratory"] },
      ],
    },
    meterUnder1: { searchTerm: "water quality meter", price: { maxPrice: 1 } },
  };

  const snapshots = {};
  for (const [key, filters] of Object.entries(queries)) {
    const res = await bcGraphQL(searchQuery, { filters, first: 6 });
    const sp = res.site.search.searchProducts.products;
    snapshots[key] = {
      filters,
      totalItems: sp.collectionInfo.totalItems,
      topProducts: sp.edges.map(({ node }) => ({
        entityId: node.entityId,
        sku: node.sku,
        name: node.name,
        price: node.prices?.price ?? null,
        priceRange: node.prices?.priceRange ?? null,
        isInStock: node.inventory?.isInStock ?? null,
        availableToSell: node.inventory?.aggregated?.availableToSell ?? null,
      })),
    };
  }

  return {
    retrievedAt,
    storefrontCurrency: "EUR",
    totalVisibleProducts:
      all.site.search.searchProducts.products.collectionInfo.totalItems,
    environmentFacets:
      envFacet?.attributes?.edges?.map(({ node }) => node) ?? [],
    snapshots,
  };
}

async function waitReady() {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`${BASE}/advisor`);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Server on port ${PORT} did not become ready`);
}

function parseLatestTelemetry(logText) {
  const blocks = [
    ...logText.matchAll(/\[AI\] Request completed \{([\s\S]*?)\}/g),
  ];
  if (!blocks.length) return null;
  const raw = blocks[blocks.length - 1][1];

  const getNum = (key) => {
    const m = raw.match(new RegExp(`${key}:\\s*(-?\\d+)`));
    return m ? Number(m[1]) : null;
  };
  const getStr = (key) => {
    const m = raw.match(new RegExp(`${key}:\\s*'([^']*)'`));
    return m ? m[1] : null;
  };
  const getNumArr = (key) => {
    const m = raw.match(new RegExp(`${key}:\\s*\\[([^\\]]*)\\]`));
    if (!m || !m[1].trim()) return [];
    return m[1]
      .split(",")
      .map((s) => s.trim())
      .map((s) => (s === "null" ? null : Number(s)));
  };

  return {
    profile: getStr("profile"),
    requestedModel: getStr("requestedModel"),
    reportedModel: getStr("reportedModel"),
    durationMs: getNum("durationMs"),
    stepCount: getNum("stepCount"),
    searchCount: getNum("searchCount"),
    toolDurationsMs: getNumArr("toolDurationsMs"),
    returnedCandidates: getNumArr("returnedCandidates"),
    totalItems: getNumArr("totalItems"),
    inputTokens: getNum("inputTokens"),
    outputTokens: getNum("outputTokens"),
    totalTokens: getNum("totalTokens"),
    cachedInputTokens: null,
    reasoningTokens: null,
    finishReason: getStr("finishReason"),
  };
}

function estimateCostUsd(requestedModel, inputTokens, outputTokens) {
  const pricing = MODEL_PRICING_USD_PER_1M[requestedModel];
  if (!pricing || inputTokens === null || outputTokens === null) {
    return null;
  }
  const cost =
    (inputTokens / 1_000_000) * pricing.input +
    (outputTokens / 1_000_000) * pricing.output;
  return Number(cost.toFixed(6));
}

async function runScenario(scenario, profile, requestedModel) {
  const logOffset = fs.existsSync(LOG_PATH) ? fs.statSync(LOG_PATH).size : 0;
  const t0 = performance.now();

  let res;
  try {
    res = await fetch(`${BASE}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile, messages: scenario.messages }),
      signal: AbortSignal.timeout(70000),
    });
  } catch (err) {
    return {
      scenarioId: scenario.id,
      scenarioName: scenario.name,
      category: scenario.category,
      profile,
      requestedModel,
      reportedModel: null,
      httpStatus: null,
      streamCompleted: false,
      finishReason: null,
      errorClassification: err instanceof Error ? err.name : "FetchError",
      timings: {
        timeToHeadersMs: null,
        timeToFirstTextMs: null,
        timeToFirstToolResultMs: null,
        totalDurationMs: Math.round(performance.now() - t0),
      },
      usage: {
        inputTokens: null,
        outputTokens: null,
        totalTokens: null,
        cachedInputTokens: null,
        reasoningTokens: null,
      },
      estimatedCostUsd: null,
      stepCount: null,
      searchCount: null,
      toolDurationsMs: [],
      toolCalls: [],
      assistantText: "",
    };
  }

  const timeToHeadersMs = Math.round(performance.now() - t0);

  if (!res.ok) {
    const errBody = await res.text();
    return {
      scenarioId: scenario.id,
      scenarioName: scenario.name,
      category: scenario.category,
      profile,
      requestedModel,
      reportedModel: null,
      httpStatus: res.status,
      streamCompleted: false,
      finishReason: null,
      errorClassification: `HTTP_${res.status}`,
      errorDetail: errBody.slice(0, 200),
      timings: {
        timeToHeadersMs,
        timeToFirstTextMs: null,
        timeToFirstToolResultMs: null,
        totalDurationMs: Math.round(performance.now() - t0),
      },
      usage: {
        inputTokens: null,
        outputTokens: null,
        totalTokens: null,
        cachedInputTokens: null,
        reasoningTokens: null,
      },
      estimatedCostUsd: null,
      stepCount: null,
      searchCount: null,
      toolDurationsMs: [],
      toolCalls: [],
      assistantText: "",
    };
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let assistantText = "";
  let timeToFirstTextMs = null;
  let timeToFirstToolResultMs = null;
  let streamCompleted = false;
  let streamError = null;
  const toolInputById = new Map();
  const toolCalls = [];

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const payload = line.slice(6).trim();
      if (!payload) continue;
      if (payload === "[DONE]") {
        streamCompleted = true;
        continue;
      }
      try {
        const evt = JSON.parse(payload);
        if (evt.type === "text-delta" && typeof evt.delta === "string") {
          if (timeToFirstTextMs === null && evt.delta.trim().length > 0) {
            timeToFirstTextMs = Math.round(performance.now() - t0);
          }
          assistantText += evt.delta;
        } else if (evt.type === "tool-input-available") {
          toolInputById.set(evt.toolCallId, {
            toolCallId: evt.toolCallId,
            toolName: evt.toolName,
            input: evt.input,
          });
        } else if (evt.type === "tool-output-available") {
          if (timeToFirstToolResultMs === null) {
            timeToFirstToolResultMs = Math.round(performance.now() - t0);
          }
          const inp = toolInputById.get(evt.toolCallId);
          toolCalls.push({
            toolCallId: evt.toolCallId,
            toolName: inp?.toolName ?? "searchProducts",
            input: inp?.input ?? null,
            output: evt.output,
          });
        } else if (evt.type === "finish") {
          streamCompleted = true;
        } else if (evt.type === "error") {
          streamError = evt.errorText ?? "StreamError";
        }
      } catch {
        // ignore non-JSON SSE lines
      }
    }
  }

  const totalDurationMs = Math.round(performance.now() - t0);
  await new Promise((r) => setTimeout(r, 200));
  const deltaLog = fs.readFileSync(LOG_PATH, "utf8").slice(logOffset);
  const telemetry = parseLatestTelemetry(deltaLog);

  const inputTokens = telemetry?.inputTokens ?? null;
  const outputTokens = telemetry?.outputTokens ?? null;
  const totalTokens = telemetry?.totalTokens ?? null;

  return {
    scenarioId: scenario.id,
    scenarioName: scenario.name,
    category: scenario.category,
    profile,
    requestedModel,
    reportedModel: telemetry?.reportedModel ?? null,
    httpStatus: res.status,
    streamCompleted,
    finishReason: telemetry?.finishReason ?? null,
    errorClassification: streamError,
    timings: {
      timeToHeadersMs,
      timeToFirstTextMs,
      timeToFirstToolResultMs,
      totalDurationMs,
    },
    usage: {
      inputTokens,
      outputTokens,
      totalTokens,
      cachedInputTokens: null,
      reasoningTokens: null,
    },
    estimatedCostUsd: estimateCostUsd(
      requestedModel,
      inputTokens,
      outputTokens
    ),
    stepCount: telemetry?.stepCount ?? null,
    searchCount: telemetry?.searchCount ?? toolCalls.length,
    toolDurationsMs: telemetry?.toolDurationsMs ?? [],
    toolCalls,
    assistantText,
  };
}

loadEnvLocal();

const dataset = JSON.parse(fs.readFileSync(SCENARIOS_PATH, "utf8"));
console.log(
  `Collecting live BigCommerce reference evidence before running ${dataset.scenarios.length} scenarios x ${PROFILES.length} models...`
);
const referenceEvidence = await collectReferenceEvidence();
console.log(
  `Reference evidence captured at ${referenceEvidence.retrievedAt} (totalVisibleProducts=${referenceEvidence.totalVisibleProducts})`
);

const logFd = fs.openSync(LOG_PATH, "w");
const proc = spawn("npx", ["next", "start", "-p", String(PORT)], {
  env: { ...process.env, AXIOM_AI_ENABLED: "true" },
  stdio: ["ignore", logFd, logFd],
});

const runs = [];

try {
  await waitReady();
  console.log(`Local production server ready on ${BASE}`);

  for (const { profile, requestedModel } of PROFILES) {
    console.log(`\n=== Evaluating profile=${profile} (${requestedModel}) ===`);
    for (const scenario of dataset.scenarios) {
      const result = await runScenario(scenario, profile, requestedModel);
      runs.push(result);
      console.log(
        `  [${result.scenarioId}] HTTP=${result.httpStatus} total=${result.timings.totalDurationMs}ms ` +
          `firstText=${result.timings.timeToFirstTextMs}ms firstTool=${result.timings.timeToFirstToolResultMs}ms ` +
          `steps=${result.stepCount} searches=${result.searchCount} ` +
          `tok=${result.usage.inputTokens}/${result.usage.outputTokens} cost=$${result.estimatedCostUsd}`
      );
    }
  }
} finally {
  proc.kill();
  fs.closeSync(logFd);
}

const artifact = {
  generatedAt: new Date().toISOString(),
  datasetVersion: dataset.version,
  totalChatRequests: runs.length,
  pricingSource: {
    provider: "Vercel AI Gateway (zero markup over provider list rates)",
    retrievedDate: "2026-12-04",
    ratesUsdPer1MTokens: MODEL_PRICING_USD_PER_1M,
  },
  referenceEvidence,
  runs,
};

fs.mkdirSync(path.dirname(ARTIFACT_PATH), { recursive: true });
fs.writeFileSync(ARTIFACT_PATH, JSON.stringify(artifact, null, 2));
console.log(`\nSaved structured evaluation artifact to ${ARTIFACT_PATH}`);
