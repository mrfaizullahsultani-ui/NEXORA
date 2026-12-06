"use client";

import Link from "next/link";
import Image from "next/image";
import { useCart } from "../CartContext";

export default function CartPage() {
  const {
    cart,
    cartCount,
    subtotal,
    removeFromCart,
    updateQuantity,
  } = useCart();

  const shipping = subtotal >= 100 || subtotal === 0 ? 0 : 15;
  const total = subtotal + shipping;

  return (
    <main className="cart-page">
      <header className="header">
        <Link href="/" className="logo">
          NEXORA<span>.</span>
        </Link>

        <nav className="navigation">
          <Link href="/">Home</Link>
          <Link href="/#shop">Shop</Link>
          <Link href="/#categories">Categories</Link>
        </nav>

        <Link href="/" className="back-link">
          CONTINUE SHOPPING
        </Link>
      </header>

      <section className="cart-container">
        <div className="cart-heading">
          <span className="eyebrow">YOUR SELECTION</span>
          <h1>Shopping Bag</h1>
          <p>{cartCount} items in your bag</p>
        </div>

        {cart.length === 0 ? (
          <div className="empty-cart">
            <div className="empty-cart-icon">🛍</div>
            <h2>Your bag is currently empty.</h2>
            <p>Discover something exceptional at NEXORA.</p>

            <Link href="/#shop" className="primary-button">
              EXPLORE COLLECTION ↗
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div className="cart-items">
              {cart.map((item) => (
                <article className="cart-item" key={item.id}>
                  <Link
                    href={`/products/${item.id}`}
                    className="cart-item-image"
                  >
                    <Image
                      src={item.image}
                      alt={item.name}
                      width={200}
                      height={200}
                    />
                  </Link>

                  <div className="cart-item-info">
                    <span className="product-category">
                      {item.category}
                    </span>

                    <h3>
                      <Link href={`/products/${item.id}`}>
                        {item.name}
                      </Link>
                    </h3>

                    <strong>${item.price.toFixed(2)}</strong>

                    <div className="cart-quantity">
                      <button
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>

                    <button
                      className="remove-item"
                      onClick={() => removeFromCart(item.id)}
                    >
                      REMOVE
                    </button>
                  </div>

                  <div className="cart-item-total">
                    ${(item.price * item.quantity).toFixed(2)}
                  </div>
                </article>
              ))}
            </div>

            <aside className="cart-summary">
              <h2>Order Summary</h2>

              <div className="summary-row">
                <span>Subtotal</span>
                <strong>${subtotal.toFixed(2)}</strong>
              </div>

              <div className="summary-row">
                <span>Shipping</span>
                <strong>
                  {shipping === 0
                    ? "FREE"
                    : `$${shipping.toFixed(2)}`}
                </strong>
              </div>

              {shipping > 0 && (
                <p className="shipping-hint">
                  Spend ${(100 - subtotal).toFixed(2)} more for free shipping.
                </p>
              )}

              <div className="summary-divider" />

              <div className="summary-row summary-total">
                <span>Total</span>
                <strong>${total.toFixed(2)}</strong>
              </div>

<Link
  href="/checkout"
  className="checkout-button"
>
  PROCEED TO CHECKOUT →
</Link>

              <p className="secure-note">
                Secure checkout · Quality guaranteed
              </p>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}