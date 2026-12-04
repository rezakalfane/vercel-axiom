import { randomUUID } from "node:crypto";

import { formatInventory } from "./inventory";
import {
  formatProductPrice,
  hasPriceVariation,
} from "./pricing";
import type {
  Product,
  ProductSearchResult,
  SearchFilters,
} from "./products";
import { parseSearchFilters } from "./search-params";
import {
  buildCatalogUrl,
  normalizeProductSearchInput,
  toSearchParams,
  type ProductSearchInput,
} from "./ai-search-schema";
import {
  buildProductUrl,
  isApprovedImageUrl,
  MAX_CANDIDATES_PER_SEARCH,
  type ProductCandidate,
  type ProductSearchToolResult,
} from "./ai-product-result";

export const MAX_SEARCH_CALLS_PER_REQUEST = 3;

export type SearchExecutionMetrics = {
  searchId: string;
  status: ProductSearchToolResult["status"];
  durationMs: number;
  returnedCount: number;
  totalItems: number | null;
};

export type SearchProductsFn = (
  filters: SearchFilters,
  first?: number,
  after?: string
) => Promise<ProductSearchResult>;

function toProductCandidate(product: Product): ProductCandidate {
  const inventory = formatInventory(product.inventory);
  const rawImageUrl = product.defaultImage?.url;
  const safeImageUrl = isApprovedImageUrl(rawImageUrl)
    ? rawImageUrl
    : null;

  return {
    entityId: product.entityId,
    name: product.name,
    sku: product.sku,
    imageUrl: safeImageUrl,
    imageAlt: product.defaultImage?.altText || product.name,
    prices: product.prices,
    formattedPrice: formatProductPrice(product.prices),
    hasPriceVariation: hasPriceVariation(product.prices),
    inventory: {
      isInStock: product.inventory?.isInStock ?? null,
      availableToSell:
        product.inventory?.aggregated?.availableToSell ?? null,
    },
    statusLabel: inventory.statusLabel,
    quantityLabel: inventory.quantityLabel,
    productUrl: buildProductUrl(product.entityId),
  };
}

export function createBoundedSearchRunner(options: {
  searchFn: SearchProductsFn;
  onSearchComplete?: (metrics: SearchExecutionMetrics) => void;
}) {
  let searchCount = 0;
  const metrics: SearchExecutionMetrics[] = [];

  async function execute(
    rawInput: ProductSearchInput
  ): Promise<ProductSearchToolResult> {
    const searchId = randomUUID();
    const searchedAt = new Date().toISOString();
    const appliedFilters = normalizeProductSearchInput(rawInput);

    if (searchCount >= MAX_SEARCH_CALLS_PER_REQUEST) {
      const limited: ProductSearchToolResult = {
        status: "limit-reached",
        searchId,
        searchedAt,
        appliedFilters,
        totalItems: null,
        hasMore: false,
        products: [],
      };

      const entry: SearchExecutionMetrics = {
        searchId,
        status: "limit-reached",
        durationMs: 0,
        returnedCount: 0,
        totalItems: null,
      };
      metrics.push(entry);
      options.onSearchComplete?.(entry);

      return limited;
    }

    searchCount += 1;
    const startedAt = performance.now();

    try {
      const searchParams = toSearchParams(appliedFilters);
      const filters = parseSearchFilters(searchParams);

      const response = await options.searchFn(
        filters,
        MAX_CANDIDATES_PER_SEARCH
      );

      const products = response.products
        .slice(0, MAX_CANDIDATES_PER_SEARCH)
        .map(toProductCandidate);

      const hasMore =
        response.pageInfo.hasNextPage ||
        response.totalItems > products.length;

      const result: ProductSearchToolResult = {
        status: "ok",
        searchId,
        searchedAt,
        appliedFilters,
        totalItems: response.totalItems,
        hasMore,
        products,
        catalogUrl: buildCatalogUrl(appliedFilters),
      };

      const entry: SearchExecutionMetrics = {
        searchId,
        status: "ok",
        durationMs: Math.round(performance.now() - startedAt),
        returnedCount: products.length,
        totalItems: response.totalItems,
      };
      metrics.push(entry);
      options.onSearchComplete?.(entry);

      return result;
    } catch {
      const unavailable: ProductSearchToolResult = {
        status: "unavailable",
        searchId,
        searchedAt,
        appliedFilters,
        totalItems: null,
        hasMore: false,
        products: [],
      };

      const entry: SearchExecutionMetrics = {
        searchId,
        status: "unavailable",
        durationMs: Math.round(performance.now() - startedAt),
        returnedCount: 0,
        totalItems: null,
      };
      metrics.push(entry);
      options.onSearchComplete?.(entry);

      return unavailable;
    }
  }

  return {
    execute,
    getState: () => ({
      searchCount,
      limitReached: searchCount >= MAX_SEARCH_CALLS_PER_REQUEST,
      metrics: [...metrics],
    }),
  };
}
