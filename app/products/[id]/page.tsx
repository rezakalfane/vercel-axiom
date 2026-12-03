import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";

import {
  isProductVisible,
  getProductContent,
  getProductCommercialData,
  type ProductContent,
} from "@/lib/products";

import ProductDetailView from "@/components/product-detail";

type ProductParams = {
  id: string;
};

async function ProductSection({
  params,
}: {
  params: Promise<ProductParams>;
}) {
  await connection();

  const { id } = await params;

  if (!/^[1-9]\d*$/.test(id)) {
    notFound();
  }

  const productId = Number(id);

  if (
    !Number.isSafeInteger(productId) ||
    productId > 2147483647
  ) {
    notFound();
  }

  const visibilityPromise = isProductVisible(productId);
  const contentPromise = getProductContent(productId);
  const commercialPromise = getProductCommercialData(productId);

  void commercialPromise.catch(() => {});

  let visible: boolean;
  let content: ProductContent | null;

  try {
    [visible, content] = await Promise.all([
      visibilityPromise,
      contentPromise,
    ]);
  } catch (error) {
    console.error("Product retrieval failed:", error);

    return (
      <section>
        <h1>Product temporarily unavailable</h1>
        <p>Please try again later.</p>
      </section>
    );
  }

  if (!visible || !content) {
    notFound();
  }

  return (
    <ProductDetailView
      product={content}
      commercialPromise={commercialPromise}
    />
  );
}

export default function ProductPage({
  params,
}: {
  params: Promise<ProductParams>;
}) {
  return (
    <main>
      <header className="header">
        <Link href="/">AXIOM</Link>
        <Link href="/advisor">
          AI Advisor
        </Link>
        <span>Industrial Water Analysis</span>
      </header>

      <p>
        <Link href="/">Back to catalog</Link>
      </p>

      <Suspense fallback={<p>Loading product…</p>}>
        <ProductSection params={params} />
      </Suspense>
    </main>
  );
}
