import Link from "next/link";

import {
  createPageUrl,
  parseSearchFilters,
  type SearchParams,
} from "@/lib/search-params";

const APPLICATION_CARDS = [
  {
    title: "Field measurement",
    description: "Portable instruments for water sampling.",
    image: "/images/branding/application-field.webp",
    alt: "Scientist collecting a water sample at a riverbank",
    href: createPageUrl({
      environment: ["Field", "Field / Laboratory"],
    }),
  },
  {
    title: "Laboratory analysis",
    description: "Instrumentation for the analytical bench.",
    image: "/images/branding/application-laboratory.webp",
    alt: "Water samples and instruments on a laboratory bench",
    href: createPageUrl({
      environment: ["Laboratory", "Field / Laboratory"],
    }),
  },
  {
    title: "Industrial process",
    description: "Instruments for continuous monitoring.",
    image: "/images/branding/application-industrial.webp",
    alt: "Industrial pipework with an inline monitoring sensor",
    href: createPageUrl({
      environment: ["Industrial Process"],
    }),
  },
] as const;

export default async function HomeShowcase({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const filters = parseSearchFilters(params);
  const hasPagination =
    typeof params.after === "string" && params.after.trim().length > 0;

  if (Object.keys(filters).length > 0 || hasPagination) {
    return null;
  }

  return (
    <div className="home-showcase">
      <section className="hero-banner" aria-label="AXIOM water analysis">
        <div className="hero-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/branding/hero-water-analysis.webp"
            alt="Water treatment hall with stainless steel tanks and pipework"
            width={2400}
            height={1000}
            fetchPriority="high"
          />
          <div className="hero-scrim" aria-hidden="true" />
        </div>

        <div className="hero-content">
          <p className="hero-eyebrow">Precision in water analysis</p>
          <h1>Intelligence meets instrumentation.</h1>
          <p className="hero-subtitle">
            Professional measurement solutions for field, laboratory and
            industrial process applications.
          </p>
          <div className="hero-actions">
            <a href="#catalog" className="btn-hero-primary">
              Explore instruments
            </a>
            <Link href="/advisor" className="btn-hero-secondary">
              Ask AXIOM Advisor
            </Link>
          </div>
        </div>
      </section>

      <section
        id="applications"
        className="applications-section"
        aria-labelledby="applications-heading"
      >
        <div className="section-header-row">
          <h2 id="applications-heading">
            Solutions for every environment.
          </h2>
          <p className="section-meta">Field, laboratory &amp; process</p>
        </div>

        <div className="applications-grid">
          {APPLICATION_CARDS.map((card) => (
            <article key={card.title} className="application-card">
              <div className="application-image">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.image}
                  alt={card.alt}
                  width={1200}
                  height={800}
                  loading="lazy"
                />
              </div>
              <div className="application-body">
                <h3>{card.title}</h3>
                <p>{card.description}</p>
                <Link href={card.href} className="text-action-link">
                  Explore instruments
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        className="advisor-promo"
        aria-labelledby="advisor-promo-heading"
      >
        <div className="advisor-promo-media">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/branding/banner-ai-advisor.webp"
            alt=""
            width={1600}
            height={800}
            loading="lazy"
          />
          <div className="advisor-promo-scrim" aria-hidden="true" />
        </div>

        <div className="advisor-promo-content">
          <p className="hero-eyebrow">AXIOM Intelligence</p>
          <h2 id="advisor-promo-heading">
            Not sure which instrument you need?
          </h2>
          <p className="advisor-promo-copy">
            Describe your measurement requirements. Our AI Advisor searches
            the live catalog to help you discover relevant instruments.
          </p>
          <Link href="/advisor" className="btn-hero-primary">
            Start a conversation
          </Link>
        </div>
      </section>
    </div>
  );
}
