import "server-only";
import { bcQuery } from "./bigcommerce";
import { cacheLife, cacheTag } from "next/cache";

export type Money = {
  value: number;
  currencyCode: string;
};

export type PriceRange = {
  min: Money | null;
  max: Money | null;
};

export type ProductPrices = {
  price: Money | null;
  priceRange?: PriceRange | null;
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

  prices: ProductPrices | null;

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
              priceRange {
                min {
                  value
                  currencyCode
                }
                max {
                  value
                  currencyCode
                }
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

export type CatalogProductContent = Pick<
  Product,
  "entityId" | "name" | "sku" | "defaultImage"
>;

export type ProductCommercialListing = Pick<
  Product,
  "entityId" | "prices" | "inventory"
>;

export type ProductCommercialSearchResult = {
  products: ProductCommercialListing[];
  totalItems: number;
  facets: ProductFacet[];
  pageInfo: PageInfo;
};

function normalizeFacets(
  edges: { node: RawSearchFacet }[]
): ProductFacet[] {
  const facets: ProductFacet[] = [];

  for (const { node } of edges) {
    if (
      node.__typename === "ProductAttributeSearchFilter" &&
      node.attributes
    ) {
      facets.push({
        name: node.name,
        values: node.attributes.edges.map(({ node }) => node),
      });
    }
  }

  return facets;
}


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
                  priceRange {
                    min {
                      value
                      currencyCode
                    }
                    max {
                      value
                      currencyCode
                    }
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
  const facets = normalizeFacets(result.filters.edges);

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

type CatalogContentResponse = {
  site: {
    products: {
      pageInfo: PageInfo;
      edges: {
        node: CatalogProductContent;
      }[];
    };
  };
};

const CATALOG_PAGE_SIZE = 50;
const MAX_CATALOG_PAGES = 20;

const CATALOG_CONTENT_QUERY = `
  query CatalogContent($first: Int!, $after: String) {
    site {
      products(first: $first, after: $after) {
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
          }
        }
      }
    }
  }
`;

export async function getCatalogContent(): Promise<
  CatalogProductContent[]
> {
  "use cache";

  cacheLife({
    stale: 300,
    revalidate: 3600,
    expire: 86400,
  });

  cacheTag("catalog-content");

  const items: CatalogProductContent[] = [];
  const seenCursors = new Set<string>();
  let after: string | undefined;

  for (let page = 0; page < MAX_CATALOG_PAGES; page++) {
    const data = await bcQuery<CatalogContentResponse>(
      CATALOG_CONTENT_QUERY,
      {
        first: CATALOG_PAGE_SIZE,
        after,
      }
    );

    const connection = data.site.products;

    for (const { node } of connection.edges) {
      items.push(node);
    }

    if (!connection.pageInfo.hasNextPage) {
      return items;
    }

    const nextCursor = connection.pageInfo.endCursor;

    if (!nextCursor || seenCursors.has(nextCursor)) {
      throw new Error(
        "Invalid or repeating catalog pagination cursor"
      );
    }

    seenCursors.add(nextCursor);
    after = nextCursor;
  }

  throw new Error(
    "Catalog pagination exceeded maximum page limit"
  );
}

type SearchCommercialResponse = {
  site: {
    search: {
      searchProducts: {
        products: {
          collectionInfo: {
            totalItems: number;
          };

          pageInfo: PageInfo;

          edges: {
            node: ProductCommercialListing;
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

const SEARCH_COMMERCIAL_QUERY = `
  query SearchProductsCommercial(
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

                prices {
                  price {
                    value
                    currencyCode
                  }
                  priceRange {
                    min {
                      value
                      currencyCode
                    }
                    max {
                      value
                      currencyCode
                    }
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

export async function searchProductsCommercial(
  filters: SearchFilters,
  first = 12,
  after?: string
): Promise<ProductCommercialSearchResult> {
  const effectiveFilters: SearchFilters =
    Object.keys(filters).length > 0
      ? filters
      : { hideOutOfStock: false };

  const data = await bcQuery<SearchCommercialResponse>(
    SEARCH_COMMERCIAL_QUERY,
    {
      filters: effectiveFilters,
      first,
      after,
    }
  );

  const result = data.site.search.searchProducts;

  return {
    products: result.products.edges.map(({ node }) => node),
    totalItems: result.products.collectionInfo.totalItems,
    facets: normalizeFacets(result.filters.edges),
    pageInfo: result.products.pageInfo,
  };
}

export type CustomField = {
  name: string;
  value: string;
};

export type ProductVariant = {
  entityId: number;
  sku: string;
  prices: Product["prices"];
  inventory: Product["inventory"];
};

export type ProductDetail = Product & {
  description: string;

  images: {
    edges: {
      node: ProductImage;
    }[];
  };

  customFields: {
    edges: {
      node: CustomField;
    }[];
  };

  variants: {
    pageInfo: {
      hasNextPage: boolean;
    };
  
    edges: {
      node: ProductVariant;
    }[];
  };
};

export type ProductContent = Pick<
  ProductDetail,
  | "entityId"
  | "name"
  | "sku"
  | "description"
  | "defaultImage"
  | "images"
  | "customFields"
>;

export type ProductCommercialData = Pick<
  ProductDetail,
  | "entityId"
  | "prices"
  | "inventory"
  | "variants"
>;


type ProductDetailResponse = {
  site: {
    product: ProductDetail | null;
  };
};

const PRODUCT_DETAIL_QUERY = `
  query ProductDetail($id: Int!) {
    site {
      product(entityId: $id) {
        entityId
        name
        sku
        description: plainTextDescription

        defaultImage {
          url(width: 800)
          altText
        }

        images(first: 10) {
          edges {
            node {
              url(width: 800)
              altText
            }
          }
        }

        customFields(first: 30) {
          edges {
            node {
              name
              value
            }
          }
        }

        prices {
          price {
            value
            currencyCode
          }
          priceRange {
            min {
              value
              currencyCode
            }
            max {
              value
              currencyCode
            }
          }
        }

        inventory {
          isInStock
          aggregated {
            availableToSell
          }
        }

        variants(first: 20) {
          pageInfo {
            hasNextPage
          }

          edges {
            node {
              entityId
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
  }
`;

export async function getProduct(
  id: number
): Promise<ProductDetail | null> {
  const data = await bcQuery<ProductDetailResponse>(
    PRODUCT_DETAIL_QUERY,
    { id }
  );

  return data.site.product;
}

type ProductContentResponse = {
  site: {
    product: ProductContent | null;
  };
};

const PRODUCT_CONTENT_QUERY = `
  query ProductContent($id: Int!) {
    site {
      product(entityId: $id) {
        entityId
        name
        sku

        description: plainTextDescription

        defaultImage {
          url(width: 800)
          altText
        }

        images(first: 10) {
          edges {
            node {
              url(width: 800)
              altText
            }
          }
        }

        customFields(first: 30) {
          edges {
            node {
              name
              value
            }
          }
        }
      }
    }
  }
`;

export async function getProductContent(
  id: number
): Promise<ProductContent | null> {
  "use cache";

  cacheTag("product-content", `product:${id}`);

  const data = await bcQuery<ProductContentResponse>(
    PRODUCT_CONTENT_QUERY,
    { id }
  );

  const product = data.site.product;

  if (product === null) {
    cacheLife({
      stale: 30,
      revalidate: 30,
      expire: 60,
    });
  } else {
    cacheLife({
      stale: 300,
      revalidate: 3600,
      expire: 86400,
    });
  }

  return product;
}

type ProductCommercialResponse = {
  site: {
    product: ProductCommercialData | null;
  };
};

const PRODUCT_COMMERCIAL_QUERY = `
  query ProductCommercialData($id: Int!) {
    site {
      product(entityId: $id) {
        entityId

        prices {
          price {
            value
            currencyCode
          }
          priceRange {
            min {
              value
              currencyCode
            }
            max {
              value
              currencyCode
            }
          }
        }

        inventory {
          isInStock
          aggregated {
            availableToSell
          }
        }

        variants(first: 20) {
          pageInfo {
            hasNextPage
          }

          edges {
            node {
              entityId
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
  }
`;

export async function getProductCommercialData(
  id: number
): Promise<ProductCommercialData | null> {
  const data = await bcQuery<ProductCommercialResponse>(
    PRODUCT_COMMERCIAL_QUERY,
    { id }
  );

  return data.site.product;
}

type ProductVisibilityResponse = {
  site: {
    product: {
      entityId: number;
    } | null;
  };
};

const PRODUCT_VISIBILITY_QUERY = `
  query ProductVisibility($id: Int!) {
    site {
      product(entityId: $id) {
        entityId
      }
    }
  }
`;

export async function isProductVisible(
  id: number
): Promise<boolean> {
  const data = await bcQuery<ProductVisibilityResponse>(
    PRODUCT_VISIBILITY_QUERY,
    { id }
  );

  return data.site.product !== null;
}
