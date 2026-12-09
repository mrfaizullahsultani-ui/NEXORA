"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "../CartContext";
import { useState } from "react";

export default function CheckoutPage() {
  const router = useRouter();

  const { cart, subtotal, clearCart } = useCart();

  const [loading, setLoading] = useState(false);

  const shipping = subtotal >= 100 || subtotal === 0 ? 0 : 15;
  const total = subtotal + shipping;

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    province: "",
    postalCode: "",
    country: "Canada",
  });

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
  }

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (cart.length === 0) {
      alert("Your shopping bag is empty.");
      router.push("/cart");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customer: form,
          items: cart.map((item) => ({
            id: item.id,
            quantity: item.quantity,
          })),
        }),
      });

      const result = (await response.json()) as {
        orderReference?: unknown;
        error?: unknown;
      };

      if (!response.ok) {
        throw new Error(
          typeof result.error === "string"
            ? result.error
            : "Unable to place your order."
        );
      }

      if (
        typeof result.orderReference !== "string" ||
        !/^[A-Za-z0-9_-]{1,128}$/.test(result.orderReference)
      ) {
        throw new Error("The order confirmation reference was invalid.");
      }

      clearCart();

      router.push(
        `/order-success?order=${encodeURIComponent(result.orderReference)}`
      );
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : "Unable to save your order. Please try again."
      );

      setLoading(false);
    }
  }

  if (cart.length === 0) {
    return (
      <main className="checkout-page">
        <div className="checkout-empty">
          <h1>Your bag is empty.</h1>
          <p>Add some products before checkout.</p>

          <Link href="/#shop" className="checkout-submit">
            EXPLORE COLLECTION
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <header className="header">
        <Link href="/" className="logo">
          NEXORA<span>.</span>
        </Link>

        <Link href="/cart" className="back-link">
          BACK TO BAG
        </Link>
      </header>

      <div className="checkout-container">
        <div className="checkout-title">
          <span className="eyebrow">ALMOST THERE</span>
          <h1>Checkout</h1>
          <p>Complete your information to place your order.</p>
        </div>

        <div className="checkout-layout">
          <form
            className="checkout-form"
            onSubmit={handleSubmit}
          >
            <section className="checkout-section">
              <h2>01. Contact Information</h2>

              <div className="checkout-grid">
                <input
                  name="firstName"
                  placeholder="First Name"
                  value={form.firstName}
                  onChange={handleChange}
                  required
                />

                <input
                  name="lastName"
                  placeholder="Last Name"
                  value={form.lastName}
                  onChange={handleChange}
                  required
                />

                <input
                  name="email"
                  type="email"
                  placeholder="Email Address"
                  value={form.email}
                  onChange={handleChange}
                  required
                />

                <input
                  name="phone"
                  type="tel"
                  placeholder="Phone Number"
                  value={form.phone}
                  onChange={handleChange}
                  required
                />
              </div>
            </section>

            <section className="checkout-section">
              <h2>02. Delivery Address</h2>

              <div className="checkout-grid">
                <input
                  className="full-width"
                  name="address"
                  placeholder="Street Address"
                  value={form.address}
                  onChange={handleChange}
                  required
                />

                <input
                  name="city"
                  placeholder="City"
                  value={form.city}
                  onChange={handleChange}
                  required
                />

                <select
                  name="province"
                  value={form.province}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Province</option>
                  <option value="Alberta">Alberta</option>
                  <option value="British Columbia">
                    British Columbia
                  </option>
                  <option value="Ontario">Ontario</option>
                  <option value="Quebec">Quebec</option>
                  <option value="Manitoba">Manitoba</option>
                  <option value="Saskatchewan">
                    Saskatchewan
                  </option>
                  <option value="Nova Scotia">Nova Scotia</option>
                  <option value="New Brunswick">
                    New Brunswick
                  </option>
                  <option value="Newfoundland and Labrador">
                    Newfoundland and Labrador
                  </option>
                  <option value="Prince Edward Island">
                    Prince Edward Island
                  </option>
                </select>

                <input
                  name="postalCode"
                  placeholder="Postal Code"
                  value={form.postalCode}
                  onChange={handleChange}
                  required
                />

                <select
                  name="country"
                  value={form.country}
                  onChange={handleChange}
                  required
                >
                  <option value="Canada">Canada</option>
                </select>
              </div>
            </section>

            <button
              type="submit"
              className="checkout-submit"
              disabled={loading}
            >
              {loading ? "PROCESSING..." : "PLACE ORDER →"}
            </button>

            <p className="checkout-security">
              Your information is used for this demo order only.
            </p>
          </form>

          <aside className="checkout-summary">
            <h2>Order Summary</h2>

            {cart.map((item) => (
              <div className="checkout-product" key={item.id}>
                <div>
                  <h3>{item.name}</h3>
                  <p>Quantity: {item.quantity}</p>
                </div>

                <strong>
                  ${(item.price * item.quantity).toFixed(2)}
                </strong>
              </div>
            ))}

            <div className="checkout-total-row">
              <span>Subtotal</span>
              <strong>${subtotal.toFixed(2)}</strong>
            </div>

            <div className="checkout-total-row">
              <span>Shipping</span>
              <strong>
                {shipping === 0
                  ? "FREE"
                  : `$${shipping.toFixed(2)}`}
              </strong>
            </div>

            <div className="checkout-grand-total">
              <span>Total</span>
              <strong>${total.toFixed(2)}</strong>
            </div>

            <Link href="/cart" className="edit-cart">
              EDIT SHOPPING BAG
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}