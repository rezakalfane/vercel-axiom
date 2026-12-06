import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";

const MAX_BODY_BYTES = 1024;
const MAX_GRAPHQL_INT = 2147483647;

function isAuthorized(
  authorization: string | null,
  secret: string
): boolean {
  if (!authorization) {
    return false;
  }

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(authorization);

  if (expected.length !== received.length) {
    return false;
  }

  return timingSafeEqual(expected, received);
}

export async function POST(request: Request) {
  const secret =
    process.env.AXIOM_REVALIDATION_SECRET?.trim();

  if (!secret) {
    return Response.json(
      { error: "Revalidation unavailable" },
      { status: 503 }
    );
  }

  const authorization =
    request.headers.get("authorization");

  if (!isAuthorized(authorization, secret)) {
    return Response.json(
      { error: "Unauthorized" },
      { status: 401 }
    );
  }

  const contentLength = request.headers.get("content-length");
  if (
    contentLength !== null &&
    Number(contentLength) > MAX_BODY_BYTES
  ) {
    return Response.json(
      { error: "Request payload too large" },
      { status: 413 }
    );
  }

  let rawBody: string;

  try {
    rawBody = await request.text();
  } catch {
    return Response.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return Response.json(
      { error: "Request payload too large" },
      { status: 413 }
    );
  }

  let body: unknown;

  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json(
      { error: "Invalid JSON" },
      { status: 400 }
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    return Response.json(
      { error: "JSON object body is required" },
      { status: 400 }
    );
  }

  const keys = Object.keys(body);

  if (!("productId" in body)) {
    return Response.json(
      { error: "productId is required" },
      { status: 400 }
    );
  }

  if (keys.length !== 1 || keys[0] !== "productId") {
    return Response.json(
      { error: "Unexpected request properties" },
      { status: 400 }
    );
  }

  const productId = (body as { productId: unknown }).productId;

  if (
    typeof productId !== "number" ||
    !Number.isInteger(productId) ||
    productId <= 0 ||
    productId > MAX_GRAPHQL_INT
  ) {
    return Response.json(
      { error: "Invalid productId" },
      { status: 400 }
    );
  }

  const tags = [
    `product:${productId}`,
    "catalog-content",
  ];

  try {
    for (const tag of tags) {
      revalidateTag(tag, { expire: 0 });
    }
  } catch {
    console.error("[Cache] Revalidation failed", {
      productId,
    });

    return Response.json(
      { error: "Revalidation failed" },
      { status: 500 }
    );
  }

  console.info("[Cache] Invalidated", {
    productId,
    tags,
  });

  return Response.json({
    revalidated: true,
    productId,
    tags,
    timestamp: new Date().toISOString(),
  });
}
