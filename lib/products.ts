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
  first = 12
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

export type FacetValue = {
  value: string;
  isSelected: boolean;
  productCount: number;
};

export type ProductFacet = {
  name: string;
  values: FacetValue[];
};

type RawSearchFacet = {
  __typename: string;
  name: string;

  attributes?: {
    edges: {
      node: FacetValue;
    }[];
  };
};

export type PageInfo = {
  hasNextPage: boolean;
  endCursor: string | null;
};

type SearchResponse = {
  site: {
    search: {
      searchProducts: {
        products: {
          collectionInfo: {
            totalItems: number;
          };

          pageInfo: PageInfo;

          edges: {
            node: Product;
          }[];
        };

        filters: {
          edges: {
            node: RawSearchFacet;
          }[];
        };
      };
    };
  };
};

export type ProductSearchResult = {
  products: Product[];
  totalItems: number;
  facets: ProductFacet[];
  pageInfo: PageInfo;
};


const SEARCH_QUERY = `
  query SearchProducts(
    $filters: SearchProductsFiltersInput!
    $first: Int!
    $after: String
  ) {
    site {
      search {
        searchProducts(filters: $filters) {
          products(first: $first, after: $after) {
            collectionInfo {
              totalItems
            }

            pageInfo {
              hasNextPage
              endCursor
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

          filters {
            edges {
              node {
                __typename
                name

                ... on ProductAttributeSearchFilter {
                  attributes(first: 50) {
                    edges {
                      node {
                        value
                        isSelected
                        productCount
                      }
                    }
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
  first = 12,
  after?: string
): Promise<ProductSearchResult> {
  const effectiveFilters: SearchFilters =
    Object.keys(filters).length > 0
      ? filters
      : { hideOutOfStock: false };

    const data = await bcQuery<SearchResponse>(
      SEARCH_QUERY,
      {
        filters: effectiveFilters,
        first,
        after,
      }
    );

  const result = data.site.search.searchProducts;

  const facets: ProductFacet[] = [];

  for (const { node } of result.filters.edges) {
    if (
      node.__typename === "ProductAttributeSearchFilter" &&
      node.attributes
    ) {
      facets.push({
        name: node.name,

        values: node.attributes.edges.map(
          ({ node }) => node
        ),
      });
    }
  }

  return {
    products: result.products.edges.map(
      ({ node }) => node
    ),
  
    totalItems:
      result.products.collectionInfo.totalItems,
  
    facets,
  
    pageInfo: result.products.pageInfo,
  };
}
