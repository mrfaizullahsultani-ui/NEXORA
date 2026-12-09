import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";
import {
  getProductTextLengthError,
  isSafeProductImageUrl,
  isValidOldPrice,
} from "./validation";
import { requireAdmin } from "@/lib/admin-auth";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET() {
  const authorization = await requireAdmin();
  if (!authorization.authorized) return authorization.response;

  try {
    const products = await getPrismaClient().product.findMany({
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
        isActive: true,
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
        isActive: product.isActive,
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
  const authorization = await requireAdmin();
  if (!authorization.authorized) return authorization.response;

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

  const price = body.price;

  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) {
    return NextResponse.json(
      { error: "Price must be a positive number." },
      { status: 400 }
    );
  }

  const oldPriceValue = body.oldPrice;

  if (!isValidOldPrice(oldPriceValue, price)) {
    return NextResponse.json(
      { error: "Old price must be greater than price or null." },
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

  const isActive =
    typeof body.isActive === "boolean" ? body.isActive : true;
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
          isActive,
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
          isActive: true,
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
          isActive: product.isActive,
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
