import assert from "node:assert/strict";
import test from "node:test";

import { formatInventory } from "./inventory.ts";
import {
  formatMoney,
  formatProductPrice,
  hasPriceVariation,
} from "./pricing.ts";

test("1. No pricing data returns Price unavailable", () => {
  assert.equal(formatProductPrice(null), "Price unavailable");
  assert.equal(formatProductPrice(undefined), "Price unavailable");
  assert.equal(
    formatProductPrice({ price: null, priceRange: null }),
    "Price unavailable"
  );
  assert.equal(hasPriceVariation(null), false);
});

test("2. Valid single price formats with returned currency", () => {
  assert.equal(
    formatMoney({ value: 1405, currencyCode: "EUR" }),
    "€1,405.00"
  );
  assert.equal(
    formatProductPrice({
      price: { value: 1405, currencyCode: "EUR" },
    }),
    "€1,405.00"
  );
  assert.equal(
    hasPriceVariation({
      price: { value: 1405, currencyCode: "EUR" },
    }),
    false
  );
});

test("3. Identical minimum and maximum prices display a single price", () => {
  const prices = {
    price: { value: 1405, currencyCode: "EUR" },
    priceRange: {
      min: { value: 1405, currencyCode: "EUR" },
      max: { value: 1405, currencyCode: "EUR" },
    },
  };

  assert.equal(formatProductPrice(prices), "€1,405.00");
  assert.equal(hasPriceVariation(prices), false);
});

test("4. Different minimum and maximum prices display a formatted range", () => {
  const prices = {
    price: { value: 1405, currencyCode: "EUR" },
    priceRange: {
      min: { value: 1405, currencyCode: "EUR" },
      max: { value: 1629.8, currencyCode: "EUR" },
    },
  };

  assert.equal(
    formatProductPrice(prices),
    "€1,405.00 – €1,629.80"
  );
  assert.equal(hasPriceVariation(prices), true);
});

test("5. Missing priceRange falls back to product-level price", () => {
  const prices = {
    price: { value: 1880, currencyCode: "EUR" },
    priceRange: null,
  };

  assert.equal(formatProductPrice(prices), "€1,880.00");
  assert.equal(hasPriceVariation(prices), false);
});

test("6. Reversed price range is rejected and falls back safely", () => {
  const prices = {
    price: { value: 1499, currencyCode: "EUR" },
    priceRange: {
      min: { value: 1629.8, currencyCode: "EUR" },
      max: { value: 1405, currencyCode: "EUR" },
    },
  };

  assert.equal(formatProductPrice(prices), "€1,499.00");
  assert.equal(hasPriceVariation(prices), false);
});

test("7. Mixed currencies are never combined into one range", () => {
  const prices = {
    price: { value: 1405, currencyCode: "EUR" },
    priceRange: {
      min: { value: 1405, currencyCode: "EUR" },
      max: { value: 1629.8, currencyCode: "USD" },
    },
  };

  assert.equal(formatProductPrice(prices), "€1,405.00");
  assert.equal(hasPriceVariation(prices), false);
});

test("8. Zero price is preserved as a valid price", () => {
  assert.equal(
    formatMoney({ value: 0, currencyCode: "EUR" }),
    "€0.00"
  );
  assert.equal(
    formatProductPrice({
      price: { value: 0, currencyCode: "EUR" },
      priceRange: {
        min: { value: 0, currencyCode: "EUR" },
        max: { value: 0, currencyCode: "EUR" },
      },
    }),
    "€0.00"
  );
  assert.equal(
    formatProductPrice({
      price: { value: 0, currencyCode: "EUR" },
      priceRange: {
        min: { value: 0, currencyCode: "EUR" },
        max: { value: 250, currencyCode: "EUR" },
      },
    }),
    "€0.00 – €250.00"
  );
});

test("9. Invalid, negative, non-finite, and malformed currency values never throw", () => {
  assert.equal(
    formatMoney({ value: Number.NaN, currencyCode: "EUR" }),
    "Price unavailable"
  );
  assert.equal(
    formatMoney({ value: Number.POSITIVE_INFINITY, currencyCode: "EUR" }),
    "Price unavailable"
  );
  assert.equal(
    formatMoney({ value: -50, currencyCode: "EUR" }),
    "Price unavailable"
  );
  assert.equal(
    formatMoney({ value: 100, currencyCode: "INVALID" }),
    "Price unavailable"
  );
  assert.equal(
    formatProductPrice({
      price: { value: -1, currencyCode: "EUR" },
      priceRange: {
        min: { value: Number.NaN, currencyCode: "EUR" },
        max: { value: 100, currencyCode: "EUR" },
      },
    }),
    "Price unavailable"
  );
});

test("10. Malformed or missing range endpoints fall back safely", () => {
  assert.equal(
    formatProductPrice({
      price: { value: 1405, currencyCode: "EUR" },
      priceRange: {
        min: { value: 1405, currencyCode: "EUR" },
        max: null,
      },
    }),
    "€1,405.00"
  );
  assert.equal(
    formatProductPrice({
      price: null,
      priceRange: {
        min: null,
        max: { value: 1629.8, currencyCode: "EUR" },
      },
    }),
    "Price unavailable"
  );
});

test("11. Inventory presentation handles normal and contradictory states conservatively", () => {
  assert.deepEqual(
    formatInventory({
      isInStock: true,
      aggregated: { availableToSell: 6 },
    }),
    { statusLabel: "In stock", quantityLabel: "6 available" }
  );

  assert.deepEqual(
    formatInventory({
      isInStock: true,
      aggregated: null,
    }),
    { statusLabel: "In stock", quantityLabel: "Quantity unavailable" }
  );

  assert.deepEqual(
    formatInventory({
      isInStock: true,
      aggregated: { availableToSell: 0 },
    }),
    { statusLabel: "In stock", quantityLabel: "Quantity unavailable" }
  );

  assert.deepEqual(
    formatInventory({
      isInStock: false,
      aggregated: { availableToSell: 0 },
    }),
    { statusLabel: "Out of stock", quantityLabel: "0 available" }
  );

  assert.deepEqual(
    formatInventory({
      isInStock: false,
      aggregated: { availableToSell: 5 },
    }),
    { statusLabel: "Out of stock", quantityLabel: "Quantity unavailable" }
  );
});

test("12. Unknown inventory status never implies confirmed purchasability", () => {
  assert.deepEqual(
    formatInventory({
      isInStock: null,
      aggregated: { availableToSell: 10 },
    }),
    {
      statusLabel: "Availability unknown",
      quantityLabel: "Quantity unavailable",
    }
  );

  assert.deepEqual(formatInventory(null), {
    statusLabel: "Availability unknown",
    quantityLabel: "Quantity unavailable",
  });
});
