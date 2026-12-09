import { NextResponse } from "next/server";
import { getPrismaClient } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin-auth";

const orderStatuses = {
  Pending: "PENDING",
  Processing: "PROCESSING",
  Shipped: "SHIPPED",
  Delivered: "DELIVERED",
  Cancelled: "CANCELLED",
} as const;

type OrderStatusLabel = keyof typeof orderStatuses;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOrderStatusLabel(value: unknown): value is OrderStatusLabel {
  return (
    typeof value === "string" &&
    Object.prototype.hasOwnProperty.call(orderStatuses, value)
  );
}

function isValidOrderId(value: string): boolean {
  return /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authorization = await requireAdmin();
  if (!authorization.authorized) return authorization.response;

  const { id: orderId } = await context.params;

  if (!isValidOrderId(orderId)) {
    return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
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

  if (
    !isRecord(body) ||
    Object.keys(body).some((field) => field !== "status") ||
    !isOrderStatusLabel(body.status)
  ) {
    return NextResponse.json(
      { error: "Please provide a valid order status." },
      { status: 400 }
    );
  }

  const statusLabel = body.status;
  const status = orderStatuses[statusLabel];

  try {
    const result = await getPrismaClient().order.updateMany({
      where: { id: orderId },
      data: { status },
    });

    if (result.count === 0) {
      return NextResponse.json(
        { error: "Order not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      order: { orderNumber: orderId, status: statusLabel },
    });
  } catch (error) {
    console.error(
      "Order status update failed:",
      error instanceof Error ? error.name : "Unknown error"
    );

    return NextResponse.json(
      { error: "Could not update order status." },
      { status: 500 }
    );
  }
}
