import { connection } from "next/server";

import {
  getCatalogContent,
  searchProducts,
  searchProductsCommercial,
  type ProductSearchResult,
  type SearchFilters,
} from "@/lib/products";

import { mergeCatalogWithCommercial } from "@/lib/catalog-merge";

import {
  parseSearchFilters,
  createPageUrl,
  type SearchParams,
} from "@/lib/search-params";

import ProductCard from "./product-card";
import FacetSidebar from "./facet-sidebar";
import Link from "next/link";

async function loadProductListing(
  filters: SearchFilters,
  first: number,
  after?: string
): Promise<ProductSearchResult> {
  if (process.env.AXIOM_CATALOG_CACHE !== "true") {
    return searchProducts(filters, first, after);
  }

  const [catalogOutcome, commercialOutcome] =
    await Promise.allSettled([
      getCatalogContent(),
      searchProductsCommercial(filters, first, after),
    ]);

  if (commercialOutcome.status === "rejected") {
    throw commercialOutcome.reason;
  }

  if (catalogOutcome.status === "rejected") {
    console.warn(
      "[AXIOM] Catalog content cache failed; falling back to full SearchProducts:",
      catalogOutcome.reason
    );

    return searchProducts(filters, first, after);
  }

  const merged = mergeCatalogWithCommercial(
    catalogOutcome.value,
    commercialOutcome.value.products
  );

  if (merged.status === "missing_content") {
    console.info(
      `[AXIOM] Catalog content cache missed ${merged.missingEntityIds.length} product(s); falling back to full SearchProducts`
    );

    return searchProducts(filters, first, after);
  }

  return {
    ...commercialOutcome.value,
    products: merged.products,
  };
}

export default async function ProductList({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  const params = await searchParams;

  const after =
    typeof params.after === "string" &&
      params.after.length <= 2048
      ? params.after || undefined
      : undefined;

  const filters = parseSearchFilters(params);

  const isSearch = Object.keys(filters).length > 0;

  const heading = filters.searchTerm
    ? `Results for "${filters.searchTerm}"`
    : isSearch
      ? "Search results"
      : "Explore our instruments";

  let result: ProductSearchResult;

  try {
    result = await loadProductListing(
      filters,
      12,
      after
    );
  } catch (error) {
    console.error("Product retrieval failed:", error);

    return (
      <section>
        <h2>{heading}</h2>

        <p role="status">
          Products are temporarily unavailable.
          Please try again later.
        </p>

        {(isSearch || after) && <Link href="/">Clear search</Link>}
      </section>
    );
  }

  return (
    <section>
      <h2>{heading}</h2>

      <div className="catalog-summary">
        <p>
          Showing {result.products.length} of{" "}
          {result.totalItems} matching products
        </p>

        {(isSearch || after) && (
          <Link href="/" className="clear-search-link">
            Clear filters
          </Link>
        )}
      </div>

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

          <nav
            className="pagination"
            aria-label="Product pagination"
          >
            {after && (
              <Link href={createPageUrl(params)}>
                First page
              </Link>
            )}

            {result.pageInfo.hasNextPage &&
              result.pageInfo.endCursor && (
                <Link
                  href={createPageUrl(
                    params,
                    result.pageInfo.endCursor
                  )}
                >
                  Next page →
                </Link>
              )}
          </nav>
        </div>
      </div>
    </section>
  );
}
