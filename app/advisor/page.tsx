import Link from "next/link";

import AdvisorChat from "@/components/advisor-chat";

import styles from "./advisor.module.css";

export const metadata = {
  title: "Technical Product Advisor | AXIOM",
  description:
    "AI-assisted industrial water quality guidance.",
};

export default function AdvisorPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>
          AXIOM
        </Link>

        <nav className={styles.navigation} aria-label="Primary">
          <Link href="/">Product catalog</Link>

          <Link href="/advisor" aria-current="page">
            AI Advisor
          </Link>
        </nav>
      </header>

      <div className={styles.mastheadWrap}>
        <section
          className={styles.masthead}
          aria-labelledby="advisor-masthead-heading"
        >
          <div className={styles.mastheadMedia}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/branding/banner-ai-advisor.webp"
              alt=""
              width={1600}
              height={800}
              fetchPriority="high"
            />
            <div className={styles.mastheadScrim} aria-hidden="true" />
          </div>

          <div className={styles.mastheadContent}>
            <h1 id="advisor-masthead-heading">
              Expertise, on demand.
            </h1>
            <p>
              Describe your measurement needs. Explore candidates from the
              instrument catalog.
            </p>
          </div>
        </section>
      </div>

      <AdvisorChat />

      <footer className={styles.footer}>
        <div>
          <strong className={styles.footerBrand}>AXIOM</strong>
          <p className={styles.footerTagline}>
            Precision instruments. Intelligent discovery.
          </p>
        </div>

        <p className={styles.footerDisclosure}>
          Solutions Architecture Demonstration
        </p>
      </footer>
    </main>
  );
}
