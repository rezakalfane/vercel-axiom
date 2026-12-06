import type { Product } from "./products";

export type InventoryPresentation = {
  statusLabel: "In stock" | "Out of stock" | "Availability unknown";
  quantityLabel: string;
};

export function formatInventory(
  inventory: Product["inventory"] | null | undefined
): InventoryPresentation {
  const inStock = inventory?.isInStock;
  const rawQuantity = inventory?.aggregated?.availableToSell;
  const hasValidQuantity =
    typeof rawQuantity === "number" &&
    Number.isFinite(rawQuantity) &&
    rawQuantity >= 0;

  if (inStock === true) {
    return {
      statusLabel: "In stock",
      quantityLabel:
        hasValidQuantity && rawQuantity > 0
          ? `${rawQuantity} available`
          : "Quantity unavailable",
    };
  }

  if (inStock === false) {
    return {
      statusLabel: "Out of stock",
      quantityLabel:
        hasValidQuantity && rawQuantity === 0
          ? "0 available"
          : "Quantity unavailable",
    };
  }

  return {
    statusLabel: "Availability unknown",
    quantityLabel: "Quantity unavailable",
  };
}
