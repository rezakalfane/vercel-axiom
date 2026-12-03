import { Suspense } from "react";
import ProductList from "@/components/product-list";

export default function Home() {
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

        <form action="/">
          <input
            name="q"
            placeholder="Search instruments..."
            aria-label="Search instruments"
          />
          <button type="submit">Search</button>
        </form>
      </section>

      <Suspense fallback={<p>Loading instruments…</p>}>
        <ProductList />
      </Suspense>

      <footer>
        AXIOM — Solutions Architecture Demonstration
      </footer>
    </main>
  );
}
