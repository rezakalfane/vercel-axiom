import { Suspense } from "react";

import type {
  ProductContent,
  ProductCommercialData,
} from "@/lib/products";

import {
  CommercialSummary,
  CommercialSummaryFallback,
  CommercialVariants,
  CommercialVariantsFallback,
} from "./product-commercial";

export default function ProductDetailView({
  product,
  commercialPromise,
}: {
  product: ProductContent;
  commercialPromise: Promise<ProductCommercialData | null>;
}) {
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

          <Suspense fallback={<CommercialSummaryFallback />}>
            <CommercialSummary
              commercialPromise={commercialPromise}
            />
          </Suspense>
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

      <Suspense fallback={<CommercialVariantsFallback />}>
        <CommercialVariants
          commercialPromise={commercialPromise}
        />
      </Suspense>
    </article>
  );
}
