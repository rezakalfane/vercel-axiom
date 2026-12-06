import { Suspense } from "react";
import Link from "next/link";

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

function getEvidenceChips(
  fields: ProductContent["customFields"]["edges"]
): string[] {
  const chips: string[] = [];
  const preferredNames = [
    "Measurement parameter",
    "Environment",
    "Protection rating",
  ];

  for (const target of preferredNames) {
    const matches = fields.filter(
      ({ node }) => node.name === target && node.value.trim().length > 0
    );

    for (const match of matches) {
      if (target === "Measurement parameter") {
        const parts = match.node.value
          .split(",")
          .map((part) => part.trim())
          .filter((part) => part.length > 0 && part.length <= 36);
        chips.push(...parts);
      } else if (match.node.value.trim().length <= 36) {
        chips.push(match.node.value.trim());
      }
    }
  }

  return [...new Set(chips)];
}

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

  const evidenceChips = getEvidenceChips(
    product.customFields.edges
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

          {evidenceChips.length > 0 && (
            <div
              className="evidence-chips"
              aria-label="Key product attributes"
            >
              {evidenceChips.map((chip) => (
                <span key={chip} className="evidence-chip">
                  {chip}
                </span>
              ))}
            </div>
          )}

          <p className="product-description">{product.description}</p>

          <Suspense fallback={<CommercialSummaryFallback />}>
            <CommercialSummary
              commercialPromise={commercialPromise}
            />
          </Suspense>

          <div className="advisor-help-box">
            <strong>Need help selecting an instrument?</strong>
            <Link href="/advisor" className="text-action-link">
              Open AXIOM Advisor
            </Link>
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

      <Suspense fallback={<CommercialVariantsFallback />}>
        <CommercialVariants
          commercialPromise={commercialPromise}
        />
      </Suspense>
    </article>
  );
}
