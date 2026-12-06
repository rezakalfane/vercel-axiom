import type { Product } from "@/lib/products";
import { formatInventory } from "@/lib/inventory";
import {
  formatProductPrice,
  hasPriceVariation,
} from "@/lib/pricing";
import Link from "next/link";

export default function ProductCard({
  product,
}: {
  product: Product;
}) {
  const formattedPrice = formatProductPrice(product.prices);
  const priceVaries = hasPriceVariation(product.prices);
  const inventory = formatInventory(product.inventory);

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

        {priceVaries && (
          <p className="price-note">
            Price varies by configuration
          </p>
        )}

        <p
          className={
            inventory.statusLabel === "In stock"
              ? "product-stock stock-positive"
              : "product-stock"
          }
        >
          {inventory.statusLabel}
          {" · "}
          <span className="product-quantity-inline">
            {inventory.quantityLabel}
          </span>
        </p>

        <Link
          href={`/products/${product.entityId}`}
          className="card-details-link"
        >
          View details
        </Link>
      </div>
    </article>
  );
}
