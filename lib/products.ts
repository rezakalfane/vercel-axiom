import "server-only";
import { bcQuery } from "./bigcommerce";

export type Money = {
  value: number;
  currencyCode: string;
};

export type Product = {
  entityId: number;
  name: string;
  sku: string;

  prices: {
    price: Money | null;
  } | null;

  inventory: {
    isInStock: boolean | null;

    aggregated: {
      availableToSell: number | null;
    } | null;
  } | null;
};

type ProductsResponse = {
  site: {
    products: {
      edges: {
        node: Product;
      }[];
    };
  };
};

const PRODUCTS_QUERY = `
  query FirstProducts($first: Int!) {
    site {
      products(first: $first) {
        edges {
          node {
            entityId
            name
            sku

            prices {
              price {
                value
                currencyCode
              }
            }

            inventory {
              isInStock
              aggregated {
                availableToSell
              }
            }
          }
        }
      }
    }
  }
`;

export async function getProducts(
  first = 10
): Promise<Product[]> {
  const data = await bcQuery<ProductsResponse>(
    PRODUCTS_QUERY,
    { first }
  );

  return data.site.products.edges.map(
    ({ node }) => node
  );
}
