import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";

import {
  getProductContent,
  getProductCommercialData,
  type ProductDetail,
} from "@/lib/products";

import ProductDetailView from "@/components/product-detail";

type ProductParams = {
  id: string;
};


async function ProductContent({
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

  let product: ProductDetail | null;

  try {
    const [content, commercial] = await Promise.all([
      getProductContent(productId),
      getProductCommercialData(productId),
    ]);

    if (content === null || commercial === null) {
      product = null;
    } else {
      product = {
        ...content,
        ...commercial,
      };
    }
  } catch (error) {
    console.error("Product retrieval failed:", error);

    return (
      <section>
        <h1>Product temporarily unavailable</h1>
        <p>Please try again later.</p>
      </section>
    );
  }

  if (!product) {
    notFound();
  }

  return <ProductDetailView product={product} />;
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
        <span>Industrial Water Analysis</span>
      </header>

      <p>
        <Link href="/">Back to catalog</Link>
      </p>

      <Suspense fallback={<p>Loading product…</p>}>
        <ProductContent params={params} />
      </Suspense>
    </main>
  );
}
