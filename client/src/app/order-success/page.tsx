import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { getPrismaClient } from "../../lib/prisma";
import {
  getOrderConfirmationCookieName,
  isValidOrderReference,
  verifyOrderConfirmationToken,
} from "../../lib/order-confirmation";

type OrderSuccessPageProps = {
  searchParams: Promise<{ order?: string | string[] }>;
};

const orderDetailsSelection = {
  id: true,
  createdAt: true,
  total: true,
  confirmationTokenHash: true,
  confirmationTokenExpiresAt: true,
  items: {
    select: {
      productId: true,
      quantity: true,
      price: true,
      product: {
        select: { name: true },
      },
    },
  },
} as const;

function OrderConfirmationUnavailable() {
  return (
    <main className="success-page">
      <header className="success-header">
        <Link href="/" className="logo">
          NEXORA<span>.</span>
        </Link>
      </header>

      <section className="success-card">
        <h1>Order confirmation unavailable.</h1>
        <p className="success-message">
          We could not verify this order. Return to the store or contact
          support for help.
        </p>

        <Link href="/" className="success-button">
          BACK TO STORE
        </Link>
      </section>

      <footer className="success-footer">
        © 2026 NEXORA. All rights reserved.
      </footer>
    </main>
  );
}

async function loadOrder(orderReference: string) {
  try {
    return await getPrismaClient().order.findUnique({
      where: { id: orderReference },
      select: orderDetailsSelection,
    });
  } catch (error) {
    console.error(
      "Order confirmation lookup failed:",
      error instanceof Error ? error.name : "Unknown error"
    );
    return null;
  }
}

async function VerifiedOrderConfirmation({
  searchParams,
}: OrderSuccessPageProps) {
  const params = await searchParams;
  const orderReference = params.order;

  if (!isValidOrderReference(orderReference)) {
    return <OrderConfirmationUnavailable />;
  }

  const confirmationToken = (await cookies()).get(
    getOrderConfirmationCookieName(orderReference)
  )?.value;

  if (!confirmationToken) {
    return <OrderConfirmationUnavailable />;
  }

  const order = await loadOrder(orderReference);

  if (
    !order ||
    !verifyOrderConfirmationToken(
      confirmationToken,
      order.confirmationTokenHash,
      order.confirmationTokenExpiresAt
    )
  ) {
    return <OrderConfirmationUnavailable />;
  }

  const subtotal = order.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const shipping = order.total - subtotal;

  return (
    <main className="success-page">
      <header className="success-header">
        <Link href="/" className="logo">
          NEXORA<span>.</span>
        </Link>
      </header>

      <section className="success-card">
        <div className="success-icon">✓</div>

        <span className="eyebrow">ORDER CONFIRMED</span>

        <h1>Thank you for your order.</h1>

        <p className="success-message">
          Your order has been successfully placed. We appreciate your trust in
          NEXORA.
        </p>

        <div className="order-number">
          <span>ORDER NUMBER</span>
          <strong>{order.id}</strong>
        </div>

        <div className="success-details">
          <h2>Order Summary</h2>

          {order.items.map((item) => (
            <div className="success-item" key={item.productId}>
              <span>
                {item.product.name} × {item.quantity}
              </span>
              <strong>${(item.price * item.quantity).toFixed(2)}</strong>
            </div>
          ))}

          <div className="success-item">
            <span>Order date</span>
            <strong>{order.createdAt.toLocaleDateString()}</strong>
          </div>

          <div className="success-item">
            <span>Subtotal</span>
            <strong>${subtotal.toFixed(2)}</strong>
          </div>

          <div className="success-item">
            <span>Shipping</span>
            <strong>
              {shipping === 0 ? "FREE" : `$${shipping.toFixed(2)}`}
            </strong>
          </div>

          <div className="success-total">
            <span>Total</span>
            <strong>${order.total.toFixed(2)}</strong>
          </div>
        </div>

        <Link href="/" className="success-button">
          CONTINUE SHOPPING →
        </Link>
      </section>

      <footer className="success-footer">
        © 2026 NEXORA. All rights reserved.
      </footer>
    </main>
  );
}

export default function OrderSuccessPage(props: OrderSuccessPageProps) {
  return (
    <Suspense
      fallback={
        <main className="success-page">
          <section className="success-card">
            <h1>Verifying your order...</h1>
          </section>
        </main>
      }
    >
      <VerifiedOrderConfirmation searchParams={props.searchParams} />
    </Suspense>
  );
}
