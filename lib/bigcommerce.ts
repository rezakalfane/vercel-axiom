import "server-only";

type GraphQLResponse<T> = {
  data?: T | null;
  errors?: { message: string }[];
};

export async function bcQuery<T>(
  query: string,
  variables: Record<string, unknown> = {}
): Promise<T> {
  const url = process.env.BC_GRAPHQL_URL;
  const token = process.env.BC_STOREFRONT_TOKEN;

  if (!url || !token) {
    throw new Error("Missing BigCommerce configuration");
  }

  const operation =
    query.match(/\bquery\s+(\w+)/)?.[1] ??
    "UnknownQuery";

  const startedAt = performance.now();

  console.info(`[BigCommerce] ${operation} started`);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`BigCommerce HTTP ${response.status}`);
  }

  const result: GraphQLResponse<T> = await response.json();

  console.info(
    `[BigCommerce] ${operation} completed in ${
      Math.round(performance.now() - startedAt)
    }ms`
  );

  if (result.errors?.length || result.data == null) {
    throw new Error("BigCommerce GraphQL request failed");
  }

  return result.data;
}
