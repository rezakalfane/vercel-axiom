import "server-only";
import { bcQuery } from "./bigcommerce";

export type Money = {
  value: number;
  currencyCode: string;
};

export type ProductImage = {
  url: string;
  altText?: string;
};

export type Product = {
  entityId: number;
  name: string;
  sku: string;

  defaultImage: ProductImage | null;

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

            defaultImage {
              url(width: 640)
              altText
            }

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

export type SearchFilters = {
  searchTerm?: string;

  categoryEntityId?: number;

  searchSubCategories?: boolean;

  price?: {
    minPrice?: number;
    maxPrice?: number;
  };

  hideOutOfStock?: boolean;

  productAttributes?: {
    attribute: string;
    values: string[];
  }[];
};

type SearchResponse = {
  site: {
    search: {
      searchProducts: {
        products: {
          collectionInfo: {
            totalItems: number;
          };
          edges: {
            node: Product;
          }[];
        };
      };
    };
  };
};

export type ProductSearchResult = {
  products: Product[];
  totalItems: number;
};

const SEARCH_QUERY = `
    query SearchProducts(
      $filters: SearchProductsFiltersInput!
      $first: Int!
    ) {
      site {
        search {
          searchProducts(filters: $filters) {
            products(first: $first) {
              collectionInfo {
                totalItems
              }
  
              edges {
                node {
                  entityId
                  name
                  sku
  
                  defaultImage {
                    url(width: 640)
                    altText
                  }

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
      }
    }
  `;

export async function searchProducts(
  filters: SearchFilters,
  first = 12
): Promise<ProductSearchResult> {
  const data = await bcQuery<SearchResponse>(
    SEARCH_QUERY,
    { filters, first }
  );

  const result =
    data.site.search.searchProducts.products;

  return {
    products: result.edges.map(({ node }) => node),
    totalItems: result.collectionInfo.totalItems,
  };
}
