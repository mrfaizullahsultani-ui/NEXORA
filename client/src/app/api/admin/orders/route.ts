import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

// GET: Load orders from Supabase
export async function GET() {
  const authorization = await requireAdmin();
  if (!authorization.authorized) return authorization.response;

  try {
    const prisma = getPrismaClient();

    const orders = await prisma.order.findMany({
      include: {
        items: {
          include: {
            product: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const statusLabels: Record<string, string> = {
      PENDING: "Pending",
      PROCESSING: "Processing",
      SHIPPED: "Shipped",
      DELIVERED: "Delivered",
      CANCELLED: "Cancelled",
    };

    const formattedOrders = orders.map((order) => {
      const nameParts = order.customerName.split(" ");
      const addressParts = order.address.split(", ");
      const subtotal = order.items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );

      return {
        orderNumber: order.id,
        customer: {
          firstName: nameParts[0] ?? "",
          lastName: nameParts.slice(1).join(" "),
          email: order.email,
          phone: order.phone,
          address: addressParts[0] ?? order.address,
          city: addressParts[1] ?? "",
          province: addressParts[2] ?? "",
          postalCode: addressParts[3] ?? "",
          country: addressParts[4] ?? "",
        },
        items: order.items.map((item) => ({
          id: item.productId,
          name: item.product.name,
          price: item.price,
          quantity: item.quantity,
        })),
        subtotal,
        shipping: order.total - subtotal,
        total: order.total,
        date: order.createdAt.toISOString(),
        status: statusLabels[order.status] ?? "Pending",
      };
    });

    return NextResponse.json({
      success: true,
      orders: formattedOrders,
    });
  } catch (error) {
    console.error("Products loading failed:", error);

    return NextResponse.json(
      { error: "Could not load products." },
      { status: 500 }
    );
  }
}

// POST: Add a new product to Supabase
export async function POST(request: Request) {
  const authorization = await requireAdmin();
  if (!authorization.authorized) return authorization.response;

  try {
    const body = await request.json();

    const name = String(body.name ?? "").trim();
    const categoryName = String(body.category ?? "").trim();
    const image = String(body.image ?? "").trim();
    const description = String(body.description ?? "").trim();
    const badge = String(body.badge ?? "NEW").trim();

    const price = Number(body.price);
    const oldPrice =
      body.oldPrice === "" || body.oldPrice == null
        ? null
        : Number(body.oldPrice);

    if (
      !name ||
      !categoryName ||
      !image ||
      !description ||
      !Number.isFinite(price) ||
      price <= 0 ||
      (oldPrice !== null &&
        (!Number.isFinite(oldPrice) || oldPrice < 0))
    ) {
      return NextResponse.json(
        { error: "Please provide valid product information." },
        { status: 400 }
      );
    }

    const prisma = getPrismaClient();

    const category = await prisma.category.upsert({
      where: {
        name: categoryName,
      },
      update: {},
      create: {
        name: categoryName,
      },
    });

    const product = await prisma.product.create({
      data: {
        name,
        categoryId: category.id,
        price,
        oldPrice,
        image,
        badge,
        description,
        rating: 5,
        reviews: 0,
        isActive: true,
      },
      include: {
        category: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Product added successfully.",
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
      { error: "Could not add product." },
      { status: 500 }
    );
  }
}
