import { connection } from "next/server";

import {
  getProducts,
  searchProducts,
  type Product,
  type SearchFilters,
} from "@/lib/products";
import Link from "next/link";

type SearchParams = {
  q?: string | string[];
  maxPrice?: string | string[];
};

export default async function ProductList({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  const params = await searchParams;

  // Validate keyword
  const query =
    typeof params.q === "string"
      ? params.q.trim().slice(0, 200)
      : "";

  // Validate maximum price
  const rawPrice = params.maxPrice;

  const parsedPrice =
    typeof rawPrice === "string" && rawPrice.trim() !== ""
      ? Number(rawPrice)
      : NaN;

  const maxPrice =
    Number.isFinite(parsedPrice) && parsedPrice >= 0
      ? parsedPrice
      : undefined;

  // Construct native BigCommerce filters
  const filters: SearchFilters = {};

  if (query) {
    filters.searchTerm = query;
  }

  if (maxPrice !== undefined) {
    filters.price = { maxPrice };
  }

  // Determine search mode
  const isSearch =
    query !== "" || maxPrice !== undefined;

  const heading = isSearch
    ? query
      ? `Results for "${query}"`
      : "Search results"
    : "Featured instruments";

  let products: Product[];
  let totalItems: number | null = null;

  // Retrieve products
  try {
    if (isSearch) {
      const result = await searchProducts(filters);

      products = result.products;
      totalItems = result.totalItems;
    } else {
      products = await getProducts(10);
    }
  } catch (error) {
    console.error("Product retrieval failed:", error);

    return (
      <section>
        <h2>{heading}</h2>

        <p role="status">
          Products are temporarily unavailable.
          Please try again later.
        </p>
      </section>
    );
  }

  // Render products
  return (
    <section>
      <h2>{heading}</h2>

      {maxPrice !== undefined && (
        <p>Maximum price: €{maxPrice.toFixed(2)}</p>
      )}

      {totalItems !== null && (
        <p>
          Showing {products.length} of {totalItems} results
        </p>
      )}

      {isSearch && <Link href="/">Clear search</Link>}

      {products.length === 0 && (
        <p>No products found.</p>
      )}

      <ul>
        {products.map((product) => {
          const price = product.prices?.price;

          const quantity =
            product.inventory?.aggregated?.availableToSell;

          const inStock = product.inventory?.isInStock;

          const stockStatus =
            inStock === true
              ? "In stock"
              : inStock === false
                ? "Out of stock"
                : "Availability unknown";

          const formattedPrice = price
            ? new Intl.NumberFormat("en-IE", {
                style: "currency",
                currency: price.currencyCode,
              }).format(price.value)
            : "Price unavailable";

          return (
            <li key={product.entityId}>
              <strong>{product.name}</strong>

              <p>{product.sku}</p>
              <p>{formattedPrice}</p>
              <p>{stockStatus}</p>

              <p>
                {quantity != null
                  ? `${quantity} available`
                  : "Quantity unavailable"}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
