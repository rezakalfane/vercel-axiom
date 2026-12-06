import type { ProductCommercialData } from "@/lib/products";

import {
  formatProductPrice,
  formatMoney,
  hasPriceVariation,
} from "@/lib/pricing";

import { formatInventory } from "@/lib/inventory";

export function ProductCommercialSummary({
  commercial,
}: {
  commercial: ProductCommercialData;
}) {
  const formattedPrice = formatProductPrice(commercial.prices);
  const inventory = formatInventory(commercial.inventory);

  return (
    <div className="commercial-info">
      <strong className="detail-price">
        {formattedPrice}
      </strong>

      {hasPriceVariation(commercial.prices) && (
        <p className="price-note">
          Price varies by configuration
        </p>
      )}

      <p
        className={
          inventory.statusLabel === "In stock"
            ? "stock-positive"
            : undefined
        }
      >
        {inventory.statusLabel}
        {" · "}
        <span className="quantity-muted">
          {inventory.quantityLabel}
        </span>
      </p>
    </div>
  );
}

export function ProductVariants({
  commercial,
}: {
  commercial: ProductCommercialData;
}) {
  return (
    <section className="variants">
      <h2>Available configurations</h2>

      {commercial.variants.edges.length === 0 ? (
        <p>No separate variants available.</p>
      ) : (
        <div
          className="variant-list"
          role="table"
          aria-label="Available product configurations"
        >
          <div className="variant-row variant-header" role="row">
            <span role="columnheader">Configuration SKU</span>
            <span role="columnheader">Price</span>
            <span role="columnheader">Availability</span>
            <span role="columnheader">Quantity</span>
          </div>

          {commercial.variants.edges.map(({ node }) => {
            const inventory = formatInventory(node.inventory);

            return (
              <div
                className="variant-row"
                role="row"
                key={node.entityId}
              >
                <strong role="cell" data-label="Configuration SKU">
                  {node.sku}
                </strong>

                <span role="cell" data-label="Price">
                  {formatMoney(node.prices?.price)}
                </span>

                <span
                  role="cell"
                  data-label="Availability"
                  className={
                    inventory.statusLabel === "In stock"
                      ? "stock-positive"
                      : undefined
                  }
                >
                  {inventory.statusLabel}
                </span>
                <span role="cell" data-label="Quantity">
                  {inventory.quantityLabel}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {commercial.variants.pageInfo.hasNextPage && (
        <p>
          Additional variants are available.
          Showing the first 20.
        </p>
      )}
    </section>
  );
}

type CommercialProps = {
  commercialPromise: Promise<ProductCommercialData | null>;
};

export async function CommercialSummary({
  commercialPromise,
}: CommercialProps) {
  let commercial: ProductCommercialData | null;

  try {
    commercial = await commercialPromise;
  } catch (error) {
    console.error(
      "Commercial data retrieval failed:",
      error
    );

    return (
      <div className="commercial-info">
        <p role="status">
          Current pricing and availability are temporarily
          unavailable.
        </p>
      </div>
    );
  }

  if (!commercial) {
    return (
      <div className="commercial-info">
        <p role="status">
          Current pricing and availability are unavailable.
        </p>
      </div>
    );
  }

  return (
    <ProductCommercialSummary commercial={commercial} />
  );
}

export async function CommercialVariants({
  commercialPromise,
}: CommercialProps) {
  let commercial: ProductCommercialData | null;

  try {
    commercial = await commercialPromise;
  } catch {
    return (
      <section className="variants">
        <h2>Product variants</h2>
        <p role="status">
          Configuration information is temporarily
          unavailable.
        </p>
      </section>
    );
  }

  if (!commercial) {
    return (
      <section className="variants">
        <h2>Product variants</h2>
        <p role="status">
          Configuration information is unavailable.
        </p>
      </section>
    );
  }

  return <ProductVariants commercial={commercial} />;
}

export function CommercialSummaryFallback() {
  return (
    <div
      className="commercial-info"
      role="status"
      aria-live="polite"
    >
      <div
        className="skeleton-line skeleton-price"
        aria-hidden="true"
      />
      <div
        className="skeleton-line skeleton-short"
        aria-hidden="true"
      />
      <p className="loading-status">
        Checking price and availability…
      </p>
    </div>
  );
}

export function CommercialVariantsFallback() {
  return (
    <section
      className="variants"
      role="status"
      aria-live="polite"
    >
      <h2>Product variants</h2>
      <p className="loading-status">
        Retrieving current configurations…
      </p>
      <div className="variant-list" aria-hidden="true">
        <div className="skeleton-variant-row" />
        <div className="skeleton-variant-row" />
      </div>
    </section>
  );
}
