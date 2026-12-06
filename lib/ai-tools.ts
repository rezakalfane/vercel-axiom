import "server-only";

import { tool } from "ai";

import { searchProducts } from "./products";
import { productSearchSchema } from "./ai-search-schema";
import {
  createBoundedSearchRunner,
  MAX_SEARCH_CALLS_PER_REQUEST,
  type SearchExecutionMetrics,
  type SearchProductsFn,
} from "./ai-search-executor";

export { MAX_SEARCH_CALLS_PER_REQUEST };
export type { SearchExecutionMetrics };

export type AdvisorToolDeps = {
  searchFn?: SearchProductsFn;
  onSearchComplete?: (metrics: SearchExecutionMetrics) => void;
};

export function createAdvisorTools(deps: AdvisorToolDeps = {}) {
  const runner = createBoundedSearchRunner({
    searchFn: deps.searchFn ?? searchProducts,
    onSearchComplete: deps.onSearchComplete,
  });

  const tools = {
    searchProducts: tool({
      description: [
        "Search the live AXIOM BigCommerce industrial water quality instrument catalog.",
        "Use this tool for specific AXIOM product discovery, SKUs, pricing, or availability.",
        "Verified Environment facet values: 'Field', 'Field / Laboratory', 'Laboratory', 'Industrial Process'.",
        "Note: Multiple values within one facet array use OR semantics; distinct facets use AND semantics.",
        "'Field' alone does not match 'Field / Laboratory'—include both when searching for field-capable instruments.",
        "Measurement parameter facets contain composite labels; prefer keyword 'query' when unsure of exact facet strings.",
        "Prices are parent-level EUR values; multi-variant products may have higher-priced configurations.",
      ].join(" "),
      inputSchema: productSearchSchema,
      execute: (input) => runner.execute(input),
    }),
  };

  return {
    tools,
    getState: runner.getState,
  };
}

export type AdvisorTools = ReturnType<
  typeof createAdvisorTools
>["tools"];
