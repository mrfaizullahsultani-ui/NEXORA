import { getPrismaClient } from "../../../lib/prisma";

type OrderRequest = {
  customer?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    address?: string;
    city?: string;
    province?: string;
    postalCode?: string;
    country?: string;
  };
  items?: {
    id: number;
    quantity: number;
  }[];
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as OrderRequest;
    const customer = body.customer;
    const items = body.items;

    if (!customer || !Array.isArray(items) || items.length === 0) {
      return Response.json(
        { error: "Invalid order information." },
        { status: 400 }
      );
    }

    const requiredFields = [
      customer.firstName,
      customer.lastName,
      customer.email,
      customer.phone,
      customer.address,
      customer.city,
      customer.province,
      customer.postalCode,
      customer.country,
    ];

    if (
      requiredFields.some(
        (value) => typeof value !== "string" || !value.trim()
      )
    ) {
      return Response.json(
        { error: "Please complete all required fields." },
        { status: 400 }
      );
    }

    const email = customer.email!.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const validItems = items.every(
      (item) =>
        Number.isInteger(item.id) &&
        item.id > 0 &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0 &&
        item.quantity <= 100
    );

    if (!validItems) {
      return Response.json(
        { error: "Invalid product or quantity." },
        { status: 400 }
      );
    }

    const quantities = new Map<number, number>();

    for (const item of items) {
      quantities.set(
        item.id,
        (quantities.get(item.id) ?? 0) + item.quantity
      );
    }

    if ([...quantities.values()].some((quantity) => quantity > 100)) {
      return Response.json(
        { error: "Maximum quantity per product is 100." },
        { status: 400 }
      );
    }

    const prisma = getPrismaClient();

    const order = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: {
          id: {
            in: [...quantities.keys()],
          },
          isActive: true,
        },
      });

      if (products.length !== quantities.size) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      const subtotal = products.reduce(
        (sum, product) =>
          sum + product.price * (quantities.get(product.id) ?? 0),
        0
      );

      const shipping = subtotal >= 100 ? 0 : 15;
      const total = subtotal + shipping;

      const fullAddress = [
        customer.address!.trim(),
        customer.city!.trim(),
        customer.province!.trim(),
        customer.postalCode!.trim(),
        customer.country!.trim(),
      ].join(", ");

      return tx.order.create({
        data: {
          customerName: `${customer.firstName!.trim()} ${customer.lastName!.trim()}`,
          email,
          phone: customer.phone!.trim(),
          address: fullAddress,
          total,
          status: "PENDING",

          items: {
            create: products.map((product) => ({
              productId: product.id,
              quantity: quantities.get(product.id)!,
              price: product.price,
            })),
          },
        },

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
      });
    });

    const subtotal = order.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const shipping = order.total - subtotal;
    const nameParts = order.customerName.split(" ");

    return Response.json(
      {
        success: true,

        order: {
          orderNumber: order.id,

          customer: {
            firstName: nameParts[0] ?? "",
            lastName: nameParts.slice(1).join(" "),
            email: order.email,
            phone: order.phone,
            address: order.address,
          },

          items: order.items.map((item) => ({
            id: item.productId,
            name: item.product.name,
            price: item.price,
            quantity: item.quantity,
          })),

          subtotal,
          shipping,
          total: order.total,
          date: order.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
      return Response.json(
        { error: "One or more products are no longer available." },
        { status: 400 }
      );
    }

    console.error("Order creation failed:", error);

    return Response.json(
      { error: "Unable to place your order. Please try again." },
      { status: 500 }
    );
  }
}