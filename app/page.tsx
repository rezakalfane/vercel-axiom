import { Suspense } from "react";
import ProductList from "@/components/product-list";
import type { SearchParams } from "@/lib/search-params";
import SearchForm from "@/components/search-form";
import Link from "next/link";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <main>
      <header className="header">
        <strong>AXIOM</strong>
        <Link href="/advisor">
          AI Advisor
        </Link>
        <span>Industrial Water Analysis</span>
      </header>

      <section className="hero">
        <p className="eyebrow">PRODUCT DISCOVERY</p>

        <h1>Find the right instrument.</h1>

        <p>
          Discover laboratory and field measurement
          equipment for industrial water quality.
        </p>

        <Suspense fallback={<p>Loading search…</p>}>
          <SearchForm searchParams={searchParams} />
        </Suspense> 
      </section>

      <Suspense fallback={<p>Loading instruments…</p>}>
        <ProductList searchParams={searchParams}  />
      </Suspense>

      <footer>
        AXIOM — Solutions Architecture Demonstration
      </footer>
    </main>
  );
}
