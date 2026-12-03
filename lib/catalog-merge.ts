import type {
  CatalogProductContent,
  Product,
  ProductCommercialListing,
} from "./products";

export type CatalogMergeResult =
  | {
      status: "complete";
      products: Product[];
    }
  | {
      status: "missing_content";
      missingEntityIds: number[];
    };

export function mergeCatalogWithCommercial(
  catalog: readonly CatalogProductContent[],
  commercialProducts: readonly ProductCommercialListing[]
): CatalogMergeResult {
  const catalogById = new Map<number, CatalogProductContent>();

  for (const item of catalog) {
    catalogById.set(item.entityId, item);
  }

  const merged: Product[] = [];
  const missingEntityIds: number[] = [];

  for (const dynamicItem of commercialProducts) {
    const stable = catalogById.get(dynamicItem.entityId);

    if (!stable) {
      missingEntityIds.push(dynamicItem.entityId);
      continue;
    }

    merged.push({
      entityId: dynamicItem.entityId,
      name: stable.name,
      sku: stable.sku,
      defaultImage: stable.defaultImage,
      prices: dynamicItem.prices,
      inventory: dynamicItem.inventory,
    });
  }

  if (missingEntityIds.length > 0) {
    return {
      status: "missing_content",
      missingEntityIds,
    };
  }

  return {
    status: "complete",
    products: merged,
  };
}
