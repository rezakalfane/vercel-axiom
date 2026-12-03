import assert from "node:assert/strict";
import test from "node:test";

import { mergeCatalogWithCommercial } from "./catalog-merge.ts";

const sampleCatalog = [
  {
    entityId: 3294,
    name: "AXIOM AX-P4200",
    sku: "AX-PM-001",
    defaultImage: { url: "https://example.com/3294.jpg", altText: "3294" },
  },
  {
    entityId: 3296,
    name: "AXIOM AX-P2200",
    sku: "AX-PM-003",
    defaultImage: { url: "https://example.com/3296.jpg", altText: "3296" },
  },
  {
    entityId: 3298,
    name: "AXIOM AX-P4100",
    sku: "AX-PM-005",
    defaultImage: null,
  },
];

test("merges in exact live search order and excludes non-matching cached products", () => {
  const dynamicProducts = [
    {
      entityId: 3296,
      prices: {
        price: { value: 1499, currencyCode: "EUR" },
        priceRange: {
          min: { value: 1499, currencyCode: "EUR" },
          max: { value: 1629.8, currencyCode: "EUR" },
        },
      },
      inventory: { isInStock: true, aggregated: null },
    },
    {
      entityId: 3294,
      prices: {
        price: { value: 1880, currencyCode: "EUR" },
        priceRange: {
          min: { value: 1880, currencyCode: "EUR" },
          max: { value: 2030.4, currencyCode: "EUR" },
        },
      },
      inventory: { isInStock: true, aggregated: { availableToSell: 9 } },
    },
  ];

  const merged = mergeCatalogWithCommercial(sampleCatalog, dynamicProducts);

  assert.equal(merged.status, "complete");
  assert.deepEqual(
    merged.products.map((p) => p.entityId),
    [3296, 3294]
  );
  assert.equal(merged.products[0].sku, "AX-PM-003");
  assert.equal(merged.products[0].prices?.price?.value, 1499);
  assert.equal(merged.products[1].inventory?.aggregated?.availableToSell, 9);
});

test("empty live search returns empty list without leaking cached catalog items", () => {
  const merged = mergeCatalogWithCommercial(sampleCatalog, []);

  assert.equal(merged.status, "complete");
  assert.deepEqual(merged.products, []);
});

test("detects newly visible product missing from cached catalog for safe fallback", () => {
  const dynamicProducts = [
    {
      entityId: 3294,
      prices: { price: { value: 1880, currencyCode: "EUR" } },
      inventory: { isInStock: true, aggregated: { availableToSell: 9 } },
    },
    {
      entityId: 9999,
      prices: { price: { value: 500, currencyCode: "EUR" } },
      inventory: { isInStock: true, aggregated: { availableToSell: 2 } },
    },
  ];

  const merged = mergeCatalogWithCommercial(sampleCatalog, dynamicProducts);

  assert.equal(merged.status, "missing_content");
  assert.deepEqual(merged.missingEntityIds, [9999]);
});
