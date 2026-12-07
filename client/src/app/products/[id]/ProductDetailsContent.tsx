"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { StoreProduct } from "../../products";
import { useCart } from "../../CartContext";

export default function ProductDetailsContent({
  initialProducts,
}: {
  initialProducts: StoreProduct[];
}) {
  const params = useParams();
  const id = Number(params.id);

  const [storeProducts, setStoreProducts] = useState(initialProducts);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const { addToCart, cart } = useCart();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedProducts = localStorage.getItem("nexora-products");

        if (savedProducts) {
          setStoreProducts(JSON.parse(savedProducts));
        }
      } catch (error) {
        console.error("Could not load saved products:", error);
      }

      setProductsLoaded(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const product = storeProducts.find((item) => item.id === id);

  const cartItem = cart.find((item) => item.id === id);
  const cartQuantity = cartItem?.quantity || 0;

  if (!productsLoaded) {
    return (
      <main className="not-found">
        <h1>Loading Product...</h1>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="not-found">
        <h1>Product Not Found</h1>
        <Link href="/">Back to Home</Link>
      </main>
    );
  }

  // Keep a safely narrowed product reference
  const currentProduct = product;

  function handleAddToCart() {
    addToCart(
      {
        id: currentProduct.id,
        name: currentProduct.name,
        price: currentProduct.price,
        image: currentProduct.image,
        category: currentProduct.category,
      },
      quantity
    );

    setAdded(true);

    window.setTimeout(() => {
      setAdded(false);
    }, 2000);
  }

  return (
    <main>
      <header className="header">
        <Link href="/" className="logo">
          NEXORA<span>.</span>
        </Link>

        <nav className="navigation">
          <Link href="/">Home</Link>
          <Link href="/#shop">Shop</Link>
          <Link href="/#categories">Categories</Link>
        </nav>

        <Link href="/#shop" className="back-link">
          BACK TO SHOP
        </Link>
      </header>

      <div className="product-details">
        <div className="details-image">
          <Image
            src={currentProduct.image}
            alt={currentProduct.name}
            width={900}
            height={900}
            priority
          />

          {currentProduct.badge && (
            <span className="product-badge">
              {currentProduct.badge}
            </span>
          )}
        </div>

        <div className="details-info">
          <span className="eyebrow">
            {currentProduct.category}
          </span>

          <h1>{currentProduct.name}</h1>

          <div className="details-rating">
            <span>★★★★★</span>
            {currentProduct.rating} ({currentProduct.reviews} reviews)
          </div>

          <div className="details-price">
            <strong>${currentProduct.price.toFixed(2)}</strong>
            {currentProduct.oldPrice !== null && (
              <del>${currentProduct.oldPrice.toFixed(2)}</del>
            )}
          </div>

          <p className="details-description">
            {currentProduct.description}
          </p>

          <div className="quantity-selector">
            <span>QUANTITY</span>

            <div>
              <button
                onClick={() =>
                  setQuantity((current) =>
                    Math.max(1, current - 1)
                  )
                }
              >
                −
              </button>

              <span>{quantity}</span>

              <button
                onClick={() =>
                  setQuantity((current) => current + 1)
                }
              >
                +
              </button>
            </div>
          </div>

          <div className="in-bag-count">
            <span>ALREADY IN YOUR BAG</span>
            <strong>{cartQuantity}</strong>
          </div>

          <button
            className="details-add-button"
            onClick={handleAddToCart}
          >
            {added ? "ADDED TO BAG ✓" : "ADD TO BAG"}
          </button>

          <p className="shipping-note">
            FREE SHIPPING ON ORDERS OVER $100
          </p>
        </div>
      </div>
    </main>
  );
}