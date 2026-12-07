import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET() {
  try {
    const products = await getPrismaClient().product.findMany({
      where: {
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        category: {
          select: {
            name: true,
          },
        },
        price: true,
        oldPrice: true,
        image: true,
        badge: true,
        description: true,
        rating: true,
        reviews: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      products: products.map((product) => ({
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
      })),
    });
  } catch (error) {
    console.error("Products loading failed:", error);

    return NextResponse.json(
      { error: "Could not load products." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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

  const price = body.price;

  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) {
    return NextResponse.json(
      { error: "Price must be a positive number." },
      { status: 400 }
    );
  }

  const oldPriceValue = body.oldPrice;

  if (
    oldPriceValue !== undefined &&
    oldPriceValue !== null &&
    (typeof oldPriceValue !== "number" ||
      !Number.isFinite(oldPriceValue) ||
      oldPriceValue < 0)
  ) {
    return NextResponse.json(
      { error: "Old price must be a non-negative number or null." },
      { status: 400 }
    );
  }

  const badgeValue = body.badge;

  if (
    badgeValue !== undefined &&
    badgeValue !== null &&
    typeof badgeValue !== "string"
  ) {
    return NextResponse.json(
      { error: "Badge must be a string or null." },
      { status: 400 }
    );
  }

  const oldPrice =
    typeof oldPriceValue === "number" ? oldPriceValue : null;
  const badge =
    typeof badgeValue === "string" && badgeValue.trim()
      ? badgeValue.trim()
      : null;

  try {
    const prisma = getPrismaClient();
    const product = await prisma.$transaction(async (transaction) => {
      const productCategory = await transaction.category.upsert({
        where: { name: category },
        create: { name: category },
        update: {},
      });

      return transaction.product.create({
        data: {
          name,
          categoryId: productCategory.id,
          price,
          oldPrice,
          image,
          badge,
          description,
          rating: 5,
          reviews: 0,
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          category: {
            select: {
              name: true,
            },
          },
          price: true,
          oldPrice: true,
          image: true,
          badge: true,
          description: true,
          rating: true,
          reviews: true,
        },
      });
    });

    return NextResponse.json(
      {
        success: true,
        product: {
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
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Product creation failed:", error);

    return NextResponse.json(
      { error: "Could not create product." },
      { status: 500 }
    );
  }
}
