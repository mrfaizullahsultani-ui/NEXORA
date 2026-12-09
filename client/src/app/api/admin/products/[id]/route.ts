import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";
import {
  getProductTextLengthError,
  isSafeProductImageUrl,
  isValidOldPrice,
} from "../validation";
import { requireAdmin } from "@/lib/admin-auth";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseProductId(value: string) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function productSelect() {
  return {
    id: true,
    name: true,
    category: { select: { name: true } },
    price: true,
    oldPrice: true,
    image: true,
    badge: true,
    description: true,
    rating: true,
    reviews: true,
    isActive: true,
  } as const;
}

function serializeProduct(product: {
  id: number;
  name: string;
  category: { name: string };
  price: number;
  oldPrice: number | null;
  image: string;
  badge: string | null;
  description: string;
  rating: number;
  reviews: number;
  isActive: boolean;
}) {
  return {
    id: product.id,
    name: product.name,
    category: product.category.name,
    price: product.price,
    oldPrice: product.oldPrice ?? 0,
    image: product.image,
    badge: product.badge ?? "",
    description: product.description,
    rating: product.rating,
    reviews: product.reviews,
    isActive: product.isActive,
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authorization = await requireAdmin();
  if (!authorization.authorized) return authorization.response;

  const { id: idValue } = await context.params;
  const id = parseProductId(idValue);

  if (!id) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  try {
    const product = await getPrismaClient().product.findUnique({
      where: { id },
      select: productSelect(),
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, product: serializeProduct(product) });
  } catch (error) {
    console.error("Product loading failed:", error);
    return NextResponse.json(
      { error: "Could not load product." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authorization = await requireAdmin();
  if (!authorization.authorized) return authorization.response;

  const { id: idValue } = await context.params;
  const id = parseProductId(idValue);

  if (!id) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  if (!isRecord(body)) {
    return NextResponse.json(
      { error: "Product details must be sent as an object." },
      { status: 400 }
    );
  }

  const allowedFields = new Set([
    "name",
    "category",
    "price",
    "oldPrice",
    "image",
    "badge",
    "description",
    "isActive",
  ]);

  if (Object.keys(body).some((field) => !allowedFields.has(field))) {
    return NextResponse.json(
      { error: "Product details contain unsupported fields." },
      { status: 400 }
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const category =
    typeof body.category === "string" ? body.category.trim() : "";
  const image = typeof body.image === "string" ? body.image.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";

  if (!name || !category || !image || !description) {
    return NextResponse.json(
      { error: "Name, category, image, and description are required." },
      { status: 400 }
    );
  }

  if (typeof body.price !== "number" || !Number.isFinite(body.price) || body.price <= 0) {
    return NextResponse.json(
      { error: "Price must be a positive number." },
      { status: 400 }
    );
  }
  const price = body.price;

  const oldPriceValue = body.oldPrice;
  if (!isValidOldPrice(oldPriceValue, price)) {
    return NextResponse.json(
      { error: "Old price must be greater than price or null." },
      { status: 400 }
    );
  }

  if (body.badge !== undefined && body.badge !== null && typeof body.badge !== "string") {
    return NextResponse.json(
      { error: "Badge must be a string or null." },
      { status: 400 }
    );
  }

  const badge =
    typeof body.badge === "string" && body.badge.trim()
      ? body.badge.trim()
      : null;
  const textLengthError = getProductTextLengthError({
    name,
    category,
    image,
    badge: badge ?? "",
    description,
  });

  if (textLengthError) {
    return NextResponse.json({ error: textLengthError }, { status: 400 });
  }

  if (body.isActive !== undefined && typeof body.isActive !== "boolean") {
    return NextResponse.json(
      { error: "Active status must be true or false." },
      { status: 400 }
    );
  }

  if (!isSafeProductImageUrl(image)) {
    return NextResponse.json(
      {
        error:
          "Image must use a safe HTTP or HTTPS URL and cannot target a local or private address.",
      },
      { status: 400 }
    );
  }

  try {
    const prisma = getPrismaClient();
    const product = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({ where: { id } });
      if (!existing) return null;

      const productCategory = await tx.category.upsert({
        where: { name: category },
        create: { name: category },
        update: {},
      });

      return tx.product.update({
        where: { id },
        data: {
          name,
          categoryId: productCategory.id,
          price,
          oldPrice:
            typeof oldPriceValue === "number" ? oldPriceValue : null,
          image,
          badge,
          description,
          isActive:
            typeof body.isActive === "boolean" ? body.isActive : existing.isActive,
        },
        select: productSelect(),
      });
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      product: serializeProduct(product),
      message: "Product updated successfully.",
    });
  } catch (error) {
    console.error("Product update failed:", error);
    return NextResponse.json(
      { error: "Could not update product." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authorization = await requireAdmin();
  if (!authorization.authorized) return authorization.response;

  const { id: idValue } = await context.params;
  const id = parseProductId(idValue);

  if (!id) {
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  try {
    const prisma = getPrismaClient();
    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id },
        select: {
          id: true,
          name: true,
          _count: { select: { orderItems: true } },
        },
      });

      if (!product) return null;

      if (product._count.orderItems > 0) {
        await tx.product.update({
          where: { id },
          data: { isActive: false },
        });

        return { action: "deactivated" as const, name: product.name };
      }

      await tx.product.delete({ where: { id } });
      return { action: "deleted" as const, name: product.name };
    });

    if (!result) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    if (result.action === "deactivated") {
      return NextResponse.json({
        success: true,
        action: "deactivated",
        message: `"${result.name}" was deactivated to preserve existing order history.`,
      });
    }

    return NextResponse.json({
      success: true,
      action: "deleted",
      message: `"${result.name}" was permanently deleted.`,
    });
  } catch (error) {
    console.error("Product deletion failed:", error);
    return NextResponse.json(
      { error: "Could not delete product." },
      { status: 500 }
    );
  }
}
