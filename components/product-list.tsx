export default async function ProductList() {
  const url = process.env.BC_GRAPHQL_URL;
  const token = process.env.BC_STOREFRONT_TOKEN;

  if (!url || !token) {
    throw new Error("Missing BigCommerce configuration");
  }

  // await new Promise(resolve => setTimeout(resolve, 2000));

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: `
        query FirstProducts {
          site {
            products(first: 10) {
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
      `,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`BigCommerce HTTP ${response.status}`);
  }

  const result = await response.json();

  if (result.errors?.length || !result.data) {
    throw new Error("BigCommerce GraphQL request failed");
  }

  const products = result.data.site.products.edges;

  return (
    <section>
      <h2>Featured instruments</h2>

      <ul>
        {products.map(({ node }: {
          node: {
            entityId: number;
            name: string;
            sku: string;
            prices: {
              price: {
                value: number;
                currencyCode: string;
              };
            };
            inventory: {
              isInStock: boolean;
              aggregated: {
                availableToSell: number;
              } | null;
            };
          };
        }) => {
          const availableToSell = node.inventory.aggregated?.availableToSell;
    
          return (
            <li key={node.entityId}>
              <strong>{node.name}</strong>
              <p>{node.sku}</p>
              <p>{node.prices.price.value} {node.prices.price.currencyCode}</p>
              <p>{node.inventory.isInStock ? "In Stock" : "Out of Stock"}</p>
              <p>
                {availableToSell != null
                  ? `${availableToSell} available`
                  : "Quantity not tracked"}
              </p>
            </li>
          );
        })}
        
      </ul>
    </section>
  );
}

