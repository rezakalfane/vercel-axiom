import { getProducts } from "@/lib/products";
import { connection } from "next/server";

export default async function ProductList() {
  await connection();

  let products;

  try {
    products = await getProducts(10);
  } catch (error) {
    console.error("Product retrieval failed:", error);

    return (
      <section>
        <h2>Featured instruments</h2>
        <p role="status">
          Products are temporarily unavailable.
          Please try again later.
        </p>
      </section>
    );
  }

  return (
    <section>
      <h2>Featured instruments</h2>

      {products.length === 0 && (
        <p>No products found.</p>
      )}

      <ul>
        {products.map((product) => {
          const price = product.prices?.price;

          const quantity =
            product.inventory?.aggregated?.availableToSell;

          const inStock = product.inventory?.isInStock;

          const stockStatus =
            inStock === true
              ? "In stock"
              : inStock === false
                ? "Out of stock"
                : "Availability unknown";

          const formattedPrice = price
            ? new Intl.NumberFormat("en-IE", {
                style: "currency",
                currency: price.currencyCode,
              }).format(price.value)
            : "Price unavailable";

          return (
            <li key={product.entityId}>
              <strong>{product.name}</strong>

              <p>{product.sku}</p>
              <p>{formattedPrice}</p>
              <p>{stockStatus}</p>

              <p>
                {quantity != null
                  ? `${quantity} available`
                  : "Quantity unavailable"}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
