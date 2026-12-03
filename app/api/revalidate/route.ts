import { revalidateTag } from "next/cache";
import { timingSafeEqual } from "node:crypto";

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
    process.env.AXIOM_REVALIDATION_SECRET;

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

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON" },
      { status: 400 }
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("productId" in body)
  ) {
    return Response.json(
      { error: "productId is required" },
      { status: 400 }
    );
  }

  const productId = body.productId;

  if (
    typeof productId !== "number" ||
    !Number.isInteger(productId) ||
    productId <= 0 ||
    productId > 2147483647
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
