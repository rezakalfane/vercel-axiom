"use client";

import Link from "next/link";

import {
  isApprovedImageUrl,
  isSafeCatalogUrl,
  parseProductSearchToolResult,
  type ProductSearchToolResult,
} from "@/lib/ai-product-result";

import styles from "@/app/advisor/advisor.module.css";

type AdvisorProductResultsProps =
  | { state: "loading" }
  | { state: "interrupted" }
  | { state: "error" }
  | { state: "output"; output: unknown };

function formatAppliedFilterLabels(
  filters: ProductSearchToolResult["appliedFilters"]
): string[] {
  const labels: string[] = [];

  if (filters.query) {
    labels.push(`Keyword: ${filters.query}`);
  }
  if (filters.maxPrice !== undefined) {
    labels.push(`Max price: €${filters.maxPrice.toLocaleString("en-IE")}`);
  }
  if (filters.inStock) {
    labels.push("In stock only");
  }
  if (filters.environment?.length) {
    labels.push(`Environment: ${filters.environment.join(", ")}`);
  }
  if (filters.parameter?.length) {
    labels.push(`Parameter: ${filters.parameter.join(", ")}`);
  }
  if (filters.application?.length) {
    labels.push(`Application: ${filters.application.join(", ")}`);
  }

  return labels;
}

export default function AdvisorProductResults(
  props: AdvisorProductResultsProps
) {
  if (props.state === "loading") {
    return (
      <div className={styles.toolBlock} role="status" aria-live="polite">
        <div className={styles.toolStatus}>
          <span className={styles.loadingDot} aria-hidden="true" />
          Searching the AXIOM catalog…
        </div>
      </div>
    );
  }

  if (props.state === "interrupted") {
    return (
      <div className={styles.toolBlock} role="status">
        <p className={styles.toolNotice}>
          Catalog search was cancelled before completion.
        </p>
      </div>
    );
  }

  if (props.state === "error") {
    return (
      <div className={styles.toolBlock} role="status">
        <p className={styles.toolNotice}>
          Catalog search could not be completed. Please try again.
        </p>
      </div>
    );
  }

  const parsed = parseProductSearchToolResult(props.output);

  if (!parsed) {
    return (
      <div className={styles.toolBlock} role="status">
        <p className={styles.toolNotice}>
          Catalog search results could not be displayed.
        </p>
      </div>
    );
  }

  if (parsed.status === "unavailable") {
    return (
      <div className={styles.toolBlock} role="status">
        <p className={styles.toolNotice}>
          The AXIOM product catalog is temporarily unavailable. Please try
          again later.
        </p>
      </div>
    );
  }

  if (parsed.status === "limit-reached") {
    return (
      <div className={styles.toolBlock} role="status">
        <p className={styles.toolNotice}>
          Catalog search limit reached for this response.
        </p>
      </div>
    );
  }

  const filterLabels = formatAppliedFilterLabels(parsed.appliedFilters);
  const catalogUrl = isSafeCatalogUrl(parsed.catalogUrl)
    ? parsed.catalogUrl
    : "/";

  if (parsed.products.length === 0) {
    return (
      <section
        className={styles.toolBlock}
        aria-label="Catalog search results"
      >
        <div className={styles.toolHeader}>
          <span className={styles.toolBadge}>Catalog candidates</span>
          <span className={styles.toolCount}>0 matching products</span>
        </div>

        {filterLabels.length > 0 && (
          <div className={styles.toolFilters}>
            {filterLabels.map((label) => (
              <span key={label} className={styles.toolFilterChip}>
                {label}
              </span>
            ))}
          </div>
        )}

        <p className={styles.toolNotice}>
          No matching products were found in the AXIOM catalog for these
          filters.
        </p>

        <div className={styles.toolActions}>
          <Link href={catalogUrl} className={styles.toolCatalogLink}>
            Refine in product catalog →
          </Link>
        </div>
      </section>
    );
  }

  const countSummary =
    parsed.totalItems !== null
      ? `Showing ${parsed.products.length} of ${parsed.totalItems} matching products`
      : `Showing ${parsed.products.length} catalog candidates`;

  return (
    <section
      className={styles.toolBlock}
      aria-label="Catalog search candidates"
    >
      <div className={styles.toolHeader}>
        <span className={styles.toolBadge}>Catalog candidates</span>
        <span className={styles.toolCount}>{countSummary}</span>
      </div>

      {filterLabels.length > 0 && (
        <div className={styles.toolFilters}>
          {filterLabels.map((label) => (
            <span key={label} className={styles.toolFilterChip}>
              {label}
            </span>
          ))}
        </div>
      )}

      <div className={styles.toolGrid}>
        {parsed.products.map((product) => {
          const safeImageUrl = isApprovedImageUrl(product.imageUrl)
            ? product.imageUrl
            : null;

          return (
            <article key={product.entityId} className={styles.toolCard}>
              <div className={styles.toolCardImage}>
                {safeImageUrl ? (
                  <Link
                    href={product.productUrl}
                    aria-label={`View ${product.name}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={safeImageUrl}
                      alt={product.imageAlt || product.name}
                      width={320}
                      height={240}
                      loading="lazy"
                    />
                  </Link>
                ) : (
                  <span className={styles.toolCardNoImage}>
                    No image available
                  </span>
                )}
              </div>

              <div className={styles.toolCardBody}>
                {product.sku && (
                  <p className={styles.toolCardSku}>{product.sku}</p>
                )}

                <h3 className={styles.toolCardTitle}>
                  <Link href={product.productUrl}>{product.name}</Link>
                </h3>

                <strong className={styles.toolCardPrice}>
                  {product.formattedPrice}
                </strong>

                {product.hasPriceVariation && (
                  <p className={styles.toolCardPriceNote}>
                    Price varies by configuration
                  </p>
                )}

                <p
                  className={
                    product.statusLabel === "In stock"
                      ? `${styles.toolCardStock} ${styles.toolCardStockPositive}`
                      : styles.toolCardStock
                  }
                >
                  {product.statusLabel}
                  {" · "}
                  <span className={styles.toolCardQty}>
                    {product.quantityLabel}
                  </span>
                </p>

                <Link
                  href={product.productUrl}
                  className={styles.toolCardLink}
                >
                  View details
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      <div className={styles.toolActions}>
        <Link href={catalogUrl} className={styles.toolCatalogLink}>
          {parsed.hasMore
            ? "View all matching products →"
            : "Refine in product catalog →"}
        </Link>
      </div>

      <p className={styles.toolDisclaimer}>
        Discovery candidates — prices and availability reflect a snapshot at
        search time. Price ranges cover multiple configurations; verify
        technical compatibility and variant pricing on the product page.
      </p>
    </section>
  );
}
