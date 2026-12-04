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

      <section className="hero">
        <p className="eyebrow">INDUSTRIAL WATER ANALYSIS · PRODUCT DISCOVERY</p>

        <h1>Find the right instrument.</h1>

        <p>
          Search the live BigCommerce catalog by keyword, budget, and
          technical facets, or describe your measurement requirements to
          the AI Advisor.
        </p>

        <Suspense fallback={<p>Loading search…</p>}>
          <SearchForm searchParams={searchParams} />
        </Suspense>

        <p className="hero-secondary-cta">
          Need help translating technical constraints?{" "}
          <Link href="/advisor" className="inline-action-link">
            Open the AI Product Advisor →
          </Link>
        </p>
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
