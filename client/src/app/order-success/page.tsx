"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Order = {
  orderNumber: string;
  customer: {
    firstName: string;
    lastName: string;
    email: string;
    address: string;
    city: string;
    province: string;
    postalCode: string;
  };
  items: {
    id: number;
    name: string;
    price: number;
    quantity: number;
  }[];
  subtotal: number;
  shipping: number;
  total: number;
  date: string;
};

export default function OrderSuccessPage() {
  const [order, setOrder] = useState<Order | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedOrder = localStorage.getItem("nexora-last-order");

        if (savedOrder) {
          setOrder(JSON.parse(savedOrder) as Order);
        }
      } catch (error) {
        console.error("Could not load order:", error);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  if (!order) {
    return (
      <main className="success-page">
        <div className="success-card">
          <h1>Order information not found.</h1>
          <p>Please return to the store.</p>
          <Link href="/" className="success-button">
            BACK TO STORE
          </Link>
        </div>
      </main>
    );
  }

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
          Your order has been successfully placed.
          We appreciate your trust in NEXORA.
        </p>

        <div className="order-number">
          <span>ORDER NUMBER</span>
          <strong>{order.orderNumber}</strong>
        </div>

        <div className="success-details">
          <h2>Order Summary</h2>

          {order.items.map((item) => (
            <div className="success-item" key={item.id}>
              <span>
                {item.name} × {item.quantity}
              </span>

              <strong>
                ${(item.price * item.quantity).toFixed(2)}
              </strong>
            </div>
          ))}

          <div className="success-item">
            <span>Subtotal</span>
            <strong>${order.subtotal.toFixed(2)}</strong>
          </div>

          <div className="success-item">
            <span>Shipping</span>
            <strong>
              {order.shipping === 0
                ? "FREE"
                : `$${order.shipping.toFixed(2)}`}
            </strong>
          </div>

          <div className="success-total">
            <span>Total</span>
            <strong>${order.total.toFixed(2)}</strong>
          </div>
        </div>

        <div className="delivery-details">
          <h2>Delivery Information</h2>

          <p>
            {order.customer.firstName} {order.customer.lastName}
          </p>

          <p>{order.customer.address}</p>

          <p>
            {order.customer.city}, {order.customer.province}
          </p>

          <p>{order.customer.postalCode}</p>

          <p>{order.customer.email}</p>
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