
import { connection } from "next/server";

import {
  searchProducts,
  type ProductSearchResult,
} from "@/lib/products";

import {
  parseSearchFilters,
  type SearchParams,
} from "@/lib/search-params";

import ProductCard from "./product-card";
import FacetSidebar from "./facet-sidebar";
import Link from "next/link";

export default async function ProductList({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  const params = await searchParams;

  const filters = parseSearchFilters(params);

  const isSearch = Object.keys(filters).length > 0;

  const heading = filters.searchTerm
    ? `Results for "${filters.searchTerm}"`
    : isSearch
      ? "Search results"
      : "Explore our instruments";

  let result: ProductSearchResult;

  try {
    result = await searchProducts(filters, 12);
  } catch (error) {
    console.error("Product retrieval failed:", error);

    return (
      <section>
        <h2>{heading}</h2>

        <p role="status">
          Products are temporarily unavailable.
          Please try again later.
        </p>

        {isSearch && <Link href="/">Clear search</Link>}
      </section>
    );
  }

  return (
    <section>
      <h2>{heading}</h2>

      <p>
        Showing {result.products.length} of{" "}
        {result.totalItems} matching products
      </p>

      {isSearch && <Link href="/">Clear search</Link>}

      <div className="catalog-layout">
        <FacetSidebar
          facets={result.facets}
          params={params}
        />

        <div>
          {result.products.length === 0 && (
            <p>No matching products found.</p>
          )}

          <div className="product-grid">
            {result.products.map((product) => (
              <ProductCard
                key={product.entityId}
                product={product}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
