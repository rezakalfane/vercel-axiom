import type { SearchFilters } from "./products";

export type SearchParams = {
  q?: string | string[];
  maxPrice?: string | string[];
  inStock?: string | string[];

  environment?: string | string[];
  parameter?: string | string[];
  application?: string | string[];

  after?: string | string[];
};

export const FACET_FIELDS = [
  {
    name: "Environment",
    param: "environment",
  },
  {
    name: "Measurement parameter",
    param: "parameter",
  },
  {
    name: "Application",
    param: "application",
  },
] as const;

export function getValues(
  value: string | string[] | undefined
): string[] {
  const values = Array.isArray(value)
    ? value
    : value
      ? [value]
      : [];

  return [...new Set(
    values
      .map((item) => item.trim().slice(0, 200))
      .filter(Boolean)
  )].slice(0, 20);
}

export function parseSearchFilters(
  params: SearchParams
): SearchFilters {
  const filters: SearchFilters = {};

  const query =
    typeof params.q === "string"
      ? params.q.trim().slice(0, 200)
      : "";

  if (query) {
    filters.searchTerm = query;
  }

  const rawPrice = params.maxPrice;

  const maxPrice =
    typeof rawPrice === "string" &&
    rawPrice.trim() !== ""
      ? Number(rawPrice)
      : NaN;

  if (Number.isFinite(maxPrice) && maxPrice >= 0) {
    filters.price = { maxPrice };
  }

  if (params.inStock === "true") {
    filters.hideOutOfStock = true;
  }

  const attributes: NonNullable<
    SearchFilters["productAttributes"]
  > = [];

  for (const field of FACET_FIELDS) {
    const values = getValues(params[field.param]);

    if (values.length > 0) {
      attributes.push({
        attribute: field.name,
        values,
      });
    }
  }

  if (attributes.length > 0) {
    filters.productAttributes = attributes;
  }

  return filters;
}

export function createPageUrl(
  params: SearchParams,
  after?: string
): string {
  const url = new URLSearchParams();

  const fields = [
    "q",
    "maxPrice",
    "inStock",
    "environment",
    "parameter",
    "application",
  ] as const;

  for (const field of fields) {
    const value = params[field];

    if (Array.isArray(value)) {
      for (const item of value) {
        url.append(field, item);
      }
    } else if (typeof value === "string" && value) {
      url.set(field, value);
    }
  }

  if (after) {
    url.set("after", after);
  }

  const query = url.toString();

  return query ? `/?${query}` : "/";
}
