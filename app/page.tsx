import { Suspense } from "react";
import Link from "next/link";

import HomeShowcase from "@/components/home-showcase";
import ProductList from "@/components/product-list";
import SearchForm from "@/components/search-form";
import type { SearchParams } from "@/lib/search-params";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <main>
      <header className="header">
        <Link href="/" className="brand">
          AXIOM
        </Link>

        <nav className="site-nav" aria-label="Primary">
          <Link href="/" aria-current="page">
            Product catalog
          </Link>

          <Link href="/advisor">
            AI Advisor
          </Link>
        </nav>
      </header>

      <Suspense fallback={null}>
        <HomeShowcase searchParams={searchParams} />
      </Suspense>

      <section id="catalog" className="catalog-search-section">
        <h2 className="catalog-search-heading">
          Find the right instrument.
        </h2>

        <p className="catalog-search-subtitle">
          Search by keyword, budget and technical parameters.
        </p>

        <Suspense fallback={<p className="loading-status">Loading search…</p>}>
          <SearchForm searchParams={searchParams} />
        </Suspense>
      </section>

      <Suspense
        fallback={<p className="loading-status">Loading instruments…</p>}
      >
        <ProductList searchParams={searchParams} />
      </Suspense>

      <footer className="site-footer">
        <div>
          <strong className="footer-brand">AXIOM</strong>
          <p className="footer-tagline">
            Precision instruments. Intelligent discovery.
          </p>
        </div>

        <p className="footer-disclosure">
          Solutions Architecture Demonstration
        </p>
      </footer>
    </main>
  );
}
