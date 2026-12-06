import Link from "next/link";

export default function ProductNotFound() {
  return (
    <section>
      <h1>Product not found</h1>

      <p>
        This product does not exist or is no longer
        available in our catalog.
      </p>

      <Link href="/">
        Return to catalog
      </Link>
    </section>
  );
}
