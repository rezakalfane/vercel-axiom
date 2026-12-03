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
        <Link
          href="/"
          className={styles.brand}
        >
          AXIOM
        </Link>

        <nav className={styles.navigation}>
          <Link href="/">Product catalog</Link>

          <Link
            href="/advisor"
            aria-current="page"
          >
            AI Advisor
          </Link>
        </nav>
      </header>

      <AdvisorChat />
    </main>
  );
}
