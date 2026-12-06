import { z } from "zod";
import {
  createPageUrl,
  type SearchParams,
} from "./search-params";

export const MAX_QUERY_LENGTH = 200;
export const MAX_PRICE_EUR = 1_000_000;
export const MAX_FACET_VALUES = 5;
export const MAX_FACET_VALUE_LENGTH = 100;

export const VERIFIED_ENVIRONMENT_VALUES = [
  "Field",
  "Field / Laboratory",
  "Laboratory",
  "Industrial Process",
] as const;

const facetArraySchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, "Facet value cannot be empty")
      .max(MAX_FACET_VALUE_LENGTH)
  )
  .max(MAX_FACET_VALUES)
  .optional();

export const productSearchSchema = z
  .object({
    query: z
      .string()
      .trim()
      .max(MAX_QUERY_LENGTH)
      .optional()
      .describe(
        "Keyword or SKU search term (e.g. 'turbidity meter', 'AX-PM-003', 'conductivity')."
      ),
    maxPrice: z
      .number()
      .finite()
      .min(0)
      .max(MAX_PRICE_EUR)
      .optional()
      .describe(
        "Maximum parent-product price in EUR (current storefront currency)."
      ),
    inStock: z
      .boolean()
      .optional()
      .describe(
        "Set true to filter only products marked in stock on the storefront."
      ),
    parameter: facetArraySchema.describe(
      "Exact BigCommerce 'Measurement parameter' facet values (OR within array). Prefer keyword query when unsure of exact composite labels."
    ),
    environment: facetArraySchema.describe(
      "Exact BigCommerce 'Environment' facet values: 'Field', 'Field / Laboratory', 'Laboratory', 'Industrial Process' (OR within array)."
    ),
    application: facetArraySchema.describe(
      "Exact BigCommerce 'Application' facet values (OR within array)."
    ),
  })
  .strict();

export type ProductSearchInput = z.infer<
  typeof productSearchSchema
>;

function normalizeFacetValues(
  values: string[] | undefined
): string[] | undefined {
  if (!values || values.length === 0) {
    return undefined;
  }

  const cleaned = [
    ...new Set(
      values
        .map((v) => v.trim().slice(0, MAX_FACET_VALUE_LENGTH))
        .filter(Boolean)
    ),
  ].slice(0, MAX_FACET_VALUES);

  return cleaned.length > 0 ? cleaned : undefined;
}

export function normalizeProductSearchInput(
  input: ProductSearchInput
): ProductSearchInput {
  const normalized: ProductSearchInput = {};

  const query = input.query?.trim().slice(0, MAX_QUERY_LENGTH);
  if (query) {
    normalized.query = query;
  }

  if (
    typeof input.maxPrice === "number" &&
    Number.isFinite(input.maxPrice) &&
    input.maxPrice >= 0 &&
    input.maxPrice <= MAX_PRICE_EUR
  ) {
    normalized.maxPrice = input.maxPrice;
  }

  if (input.inStock === true) {
    normalized.inStock = true;
  }

  const parameter = normalizeFacetValues(input.parameter);
  if (parameter) {
    normalized.parameter = parameter;
  }

  const environment = normalizeFacetValues(input.environment);
  if (environment) {
    normalized.environment = environment;
  }

  const application = normalizeFacetValues(input.application);
  if (application) {
    normalized.application = application;
  }

  return normalized;
}

export function toSearchParams(
  input: ProductSearchInput
): SearchParams {
  const normalized = normalizeProductSearchInput(input);
  const params: SearchParams = {};

  if (normalized.query) {
    params.q = normalized.query;
  }

  if (normalized.maxPrice !== undefined) {
    params.maxPrice = String(normalized.maxPrice);
  }

  if (normalized.inStock === true) {
    params.inStock = "true";
  }

  if (normalized.parameter) {
    params.parameter = normalized.parameter;
  }

  if (normalized.environment) {
    params.environment = normalized.environment;
  }

  if (normalized.application) {
    params.application = normalized.application;
  }

  return params;
}

export function buildCatalogUrl(
  input: ProductSearchInput
): string {
  return createPageUrl(toSearchParams(input));
}
