import type { ProductDetail } from "@/lib/products";

export default function ProductDetailView({
  product,
}: {
  product: ProductDetail;
}) {
  const price = product.prices?.price;

  const quantity =
    product.inventory?.aggregated?.availableToSell;

  const inStock = product.inventory?.isInStock;

  const formattedPrice = price
    ? new Intl.NumberFormat("en-IE", {
      style: "currency",
      currency: price.currencyCode,
    }).format(price.value)
    : "Price unavailable";

  const stockStatus =
    inStock === true
      ? "In stock"
      : inStock === false
        ? "Out of stock"
        : "Availability unknown";

  const additionalImages = product.images.edges
    .map(({ node }) => node)
    .filter(
      (image) => image.url !== product.defaultImage?.url
    );

  return (
    <article className="product-detail">
      <div className="product-detail-layout">

        <div className="product-gallery">
          <div className="product-main-image">
            {product.defaultImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.defaultImage.url}
                alt={
                  product.defaultImage.altText ||
                  product.name
                }
                width={800}
                height={600}
              />
            ) : (
              <p>No image available</p>
            )}
          </div>

          {additionalImages.length > 0 && (
            <div className="product-thumbnails">
              {additionalImages.map((image, index) => (
                <a
                  key={`${image.url}-${index}`}
                  href={image.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="product-thumbnail"
                  aria-label={`View product image ${index + 2}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.url}
                    alt={
                      image.altText ||
                      `${product.name} - Image ${index + 2}`
                    }
                    width={160}
                    height={120}
                    loading="lazy"
                  />
                </a>
              ))}
            </div>
          )}
        </div>

        <div className="product-summary">
          <p className="product-sku">
            {product.sku}
          </p>

          <h1>{product.name}</h1>

          <p>{product.description}</p>

          <div className="commercial-info">
            <strong className="detail-price">
              {formattedPrice}
            </strong>

            <p>{stockStatus}</p>

            <p>
              {quantity != null
                ? `${quantity} available`
                : "Quantity unavailable"}
            </p>
          </div>
        </div>
      </div>

      <section className="specifications">
        <h2>Technical specifications</h2>

        {product.customFields.edges.length === 0 ? (
          <p>No technical specifications available.</p>
        ) : (
          <dl>
            {product.customFields.edges.map(
              ({ node }, index) => (
                <div
                  key={`${node.name}-${index}`}
                  className="specification-row"
                >
                  <dt>{node.name}</dt>
                  <dd>{node.value}</dd>
                </div>
              )
            )}
          </dl>
        )}
      </section>

      <section className="variants">
        <h2>Product variants</h2>

        {product.variants.edges.length === 0 ? (
          <p>No separate variants available.</p>
        ) : (
          <div className="variant-list">
            {product.variants.edges.map(({ node }) => {
              const price = node.prices?.price;

              const quantity =
                node.inventory?.aggregated?.availableToSell;

              const inStock = node.inventory?.isInStock;

              return (
                <div
                  className="variant-row"
                  key={node.entityId}
                >
                  <strong>{node.sku}</strong>

                  <span>
                    {price
                      ? new Intl.NumberFormat("en-IE", {
                        style: "currency",
                        currency: price.currencyCode,
                      }).format(price.value)
                      : "Price unavailable"}
                  </span>

                  <span>
                    {inStock === true
                      ? "In stock"
                      : inStock === false
                        ? "Out of stock"
                        : "Availability unknown"}
                  </span>

                  <span>
                    {quantity != null
                      ? `${quantity} available`
                      : "Quantity unavailable"}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {product.variants.pageInfo.hasNextPage && (
          <p>
            Additional variants are available.
            Showing the first 20.
          </p>
        )}
      </section>

    </article>
  );
}
