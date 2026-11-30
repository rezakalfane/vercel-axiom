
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

      <footer>
        AXIOM — Solutions Architecture Demonstration
      </footer>
    </main>
  );
}
