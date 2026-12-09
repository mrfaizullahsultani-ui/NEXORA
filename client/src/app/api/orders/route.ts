import { NextResponse } from "next/server";
import {
  ORDER_CONFIRMATION_TTL_SECONDS,
  createOrderConfirmationToken,
  getOrderConfirmationCookieName,
  hashOrderConfirmationToken,
} from "../../../lib/order-confirmation";
import { getPrismaClient } from "../../../lib/prisma";
import { validateOrderRequest } from "./validation";

const MAX_ORDER_REQUEST_BYTES = 16 * 1024;

async function readOrderRequestBody(request: Request): Promise<
  | { success: true; body: unknown }
  | { success: false; tooLarge: boolean }
> {
  const contentLength = request.headers.get("content-length");
  if (contentLength && /^\d+$/.test(contentLength)) {
    const declaredLength = Number(contentLength);
    if (declaredLength > MAX_ORDER_REQUEST_BYTES) {
      return { success: false, tooLarge: true };
    }
  }

  if (!request.body) {
    return { success: false, tooLarge: false };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      totalBytes += value.byteLength;
      if (totalBytes > MAX_ORDER_REQUEST_BYTES) {
        await reader.cancel();
        return { success: false, tooLarge: true };
      }

      chunks.push(value);
    }
  } catch {
    return { success: false, tooLarge: false };
  }

  const bodyBytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bodyBytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return {
      success: true,
      body: JSON.parse(new TextDecoder().decode(bodyBytes)) as unknown,
    };
  } catch {
    return { success: false, tooLarge: false };
  }
}

export async function POST(request: Request) {
  const parsedRequest = await readOrderRequestBody(request);

  if (!parsedRequest.success && parsedRequest.tooLarge) {
    return Response.json(
      { error: "Request body is too large." },
      { status: 413 }
    );
  }

  if (!parsedRequest.success) {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const body = parsedRequest.body;

  const validation = validateOrderRequest(body);

  if (!validation.success) {
    return Response.json(
      { error: validation.error },
      { status: 400 }
    );
  }

  const { customer, items } = validation.data;
  const email = customer.email;
  const quantities = new Map<number, number>();

  for (const item of items) {
    quantities.set(
      item.id,
      (quantities.get(item.id) ?? 0) + item.quantity
    );
  }

  try {
    const confirmationToken = createOrderConfirmationToken();
    const confirmationTokenExpiresAt = new Date(
      Date.now() + ORDER_CONFIRMATION_TTL_SECONDS * 1000
    );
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
        customer.address,
        customer.city,
        customer.province,
        customer.postalCode,
        customer.country,
      ].join(", ");

      return tx.order.create({
        data: {
          customerName: `${customer.firstName} ${customer.lastName}`,
          email,
          phone: customer.phone,
          address: fullAddress,
          total,
          status: "PENDING",
          confirmationTokenHash:
            hashOrderConfirmationToken(confirmationToken),
          confirmationTokenExpiresAt,

          items: {
            create: products.map((product) => ({
              productId: product.id,
              quantity: quantities.get(product.id)!,
              price: product.price,
            })),
          },
        },

        select: { id: true },
      });
    });

    const response = NextResponse.json(
      { success: true, orderReference: order.id },
      { status: 201 }
    );

    response.cookies.set({
      name: getOrderConfirmationCookieName(order.id),
      value: confirmationToken,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/order-success",
      maxAge: ORDER_CONFIRMATION_TTL_SECONDS,
    });

    return response;
  } catch (error) {
    if (error instanceof Error && error.message === "PRODUCT_NOT_FOUND") {
      return Response.json(
        { error: "One or more products are no longer available." },
        { status: 400 }
      );
    }

    console.error(
      "Order creation failed:",
      error instanceof Error ? error.name : "Unknown error"
    );

    return Response.json(
      { error: "Unable to place your order. Please try again." },
      { status: 500 }
    );
  }
}
