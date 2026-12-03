import type { Product } from "@/lib/products";
import Link from "next/link";

export default function ProductCard({
  product,
}: {
  product: Product;
}) {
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
    <article className="product-card">
      <div className="product-image">
        {product.defaultImage ? (
          <Link
            href={`/products/${product.entityId}`}
            aria-label={`View ${product.name}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.defaultImage.url}
              alt={product.defaultImage.altText || product.name}
              width={640}
              height={480}
              loading="lazy"
            />
          </Link>
        ) : (
          <span>No image available</span>
        )}
      </div>

      <div className="product-info">
        <p className="product-sku">{product.sku}</p>

        <h3>
          <Link href={`/products/${product.entityId}`}>
            {product.name}
          </Link>
        </h3>

        <strong className="product-price">
          {formattedPrice}
        </strong>

        <p className="product-stock">
          {stockStatus}
        </p>

        <p className="product-quantity">
          {quantity != null
            ? `${quantity} available`
            : "Quantity unavailable"}
        </p>
      </div>
    </article>
  );
}
