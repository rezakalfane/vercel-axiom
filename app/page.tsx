import { Suspense } from "react";
import ProductList from "@/components/product-list";

type SearchParams = {
  q?: string | string[];
  maxPrice?: string | string[];
};

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <main>
      <header className="header">
        <strong>AXIOM</strong>
        <span>Industrial Water Analysis</span>
      </header>

      <section className="hero">
        <p className="eyebrow">PRODUCT DISCOVERY</p>

        <h1>Find the right instrument.</h1>

        <p>
          Discover laboratory and field measurement
          equipment for industrial water quality.
        </p>

        <form action="/" method="get">
          <input
            name="q"
            placeholder="Search instruments..."
            aria-label="Search instruments"
          />

          <input
            type="number"
            name="maxPrice"
            placeholder="Max price (€)"
            aria-label="Maximum price in euros"
            min="0"
            step="0.01"
          />

          <button type="submit">Search</button>
        </form>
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
