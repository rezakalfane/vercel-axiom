import { z } from "zod";
import { productSearchSchema } from "./ai-search-schema";

export const MAX_GRAPHQL_INT = 2_147_483_647;
export const MAX_CANDIDATES_PER_SEARCH = 6;

export const APPROVED_IMAGE_HOSTS = new Set([
  "cdn11.bigcommerce.com",
]);

export function isApprovedImageUrl(
  value: unknown
): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > 2048) {
    return false;
  }

  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" &&
      APPROVED_IMAGE_HOSTS.has(parsed.hostname)
    );
  } catch {
    return false;
  }
}

export function isSafeCatalogUrl(
  value: unknown
): value is string {
  if (typeof value !== "string" || value.length === 0 || value.length > 2048) {
    return false;
  }

  return value === "/" || value.startsWith("/?");
}

export function buildProductUrl(entityId: number): string {
  return `/products/${entityId}`;
}

const moneySchema = z.object({
  value: z.number().finite().min(0),
  currencyCode: z.string().regex(/^[A-Z]{3}$/),
});

const priceRangeSchema = z.object({
  min: moneySchema.nullable(),
  max: moneySchema.nullable(),
});

const productPricesSchema = z.object({
  price: moneySchema.nullable(),
  priceRange: priceRangeSchema.nullable().optional(),
});

export const productCandidateSchema = z.object({
  entityId: z.number().int().min(1).max(MAX_GRAPHQL_INT),
  name: z.string().min(1).max(300),
  sku: z.string().max(100),
  imageUrl: z
    .string()
    .refine(isApprovedImageUrl, "Unsupported image URL")
    .nullable(),
  imageAlt: z.string().max(300),
  prices: productPricesSchema.nullable(),
  formattedPrice: z.string().min(1).max(100),
  hasPriceVariation: z.boolean(),
  inventory: z.object({
    isInStock: z.boolean().nullable(),
    availableToSell: z.number().int().min(0).nullable(),
  }),
  statusLabel: z.enum([
    "In stock",
    "Out of stock",
    "Availability unknown",
  ]),
  quantityLabel: z.string().min(1).max(80),
  productUrl: z.string().regex(/^\/products\/[1-9]\d*$/),
});

export type ProductCandidate = z.infer<
  typeof productCandidateSchema
>;

export const productSearchToolResultSchema = z.object({
  status: z.enum(["ok", "unavailable", "limit-reached"]),
  searchId: z.string().min(1).max(64),
  searchedAt: z.string().min(1).max(64),
  appliedFilters: productSearchSchema,
  totalItems: z.number().int().min(0).nullable(),
  hasMore: z.boolean(),
  products: z
    .array(productCandidateSchema)
    .max(MAX_CANDIDATES_PER_SEARCH),
  catalogUrl: z
    .string()
    .refine(isSafeCatalogUrl, "Invalid catalog URL")
    .optional(),
});

export type ProductSearchToolResult = z.infer<
  typeof productSearchToolResultSchema
>;

export function parseProductSearchToolResult(
  value: unknown
): ProductSearchToolResult | null {
  const parsed = productSearchToolResultSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
