"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { useCart } from "./CartContext";
import { products as initialProducts } from "./products";

const categories = [
  "All",
  "Electronics",
  "Fashion",
  "Accessories",
  "Home & Living",
];

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [storeProducts, setStoreProducts] = useState(initialProducts);

  const { addToCart, cartCount } = useCart();

  // Load products saved from Admin Dashboard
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
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Fullscreen
  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  }

  // Filter products
  const filteredProducts =
    selectedCategory === "All"
      ? storeProducts
      : storeProducts.filter(
          (product) => product.category === selectedCategory
        );

  // Wishlist
  function toggleWishlist(id: number) {
    setWishlist((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  return (
    <main>
      {/* Announcement Bar */}

      <div className="announcement">
        FREE SHIPPING ON ORDERS OVER $100
        <span> | </span>
        DISCOVER THE NEXORA COLLECTION
      </div>

      {/* Header */}

      <header className="header">
        <Link href="/" className="logo">
          NEXORA<span>.</span>
        </Link>

        <nav className="navigation">
          <a href="#home">Home</a>
          <a href="#shop">Shop</a>
          <a href="#categories">Categories</a>
          <a href="#about">About</a>
          <a href="#contact">Contact</a>
        </nav>

        <div className="header-actions">
          <button
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
            title="Toggle Fullscreen"
            className="fullscreen-button"
          >
            ⛶
          </button>

          <button aria-label="Search">⌕</button>

          <button
            aria-label="Wishlist"
            onClick={() =>
              document.getElementById("shop")?.scrollIntoView()
            }
          >
            ♡
          </button>

          <Link
            href="/cart"
            aria-label="Shopping cart"
            className="cart-button"
          >
            Bag ({cartCount})
          </Link>
        </div>
      </header>

      {/* Hero Section */}

      <section className="hero" id="home">
        <div className="hero-content">
          <span className="eyebrow">
            THE ART OF MODERN LIVING
          </span>

          <h1>
            Designed for
            <br />
            <span>Everyday</span> Excellence.
          </h1>

          <p>
            Discover a world of timeless design, exceptional
            quality and carefully selected essentials.
          </p>

          <a href="#shop" className="primary-button">
            EXPLORE COLLECTION <span>↗</span>
          </a>

          <div className="hero-note">
            <span>01 — 04</span>
            <span>CURATED FOR YOU</span>
          </div>
        </div>

        <div className="hero-image">
          <div className="hero-image-overlay">
            <span>THE NEW COLLECTION</span>
            <h2>Less, but better.</h2>
          </div>
        </div>
      </section>

      {/* Categories */}

      <section className="categories-section" id="categories">
        <div className="section-heading">
          <div>
            <span className="eyebrow">EXPLORE OUR WORLD</span>
            <h2>Shop by Category</h2>
          </div>

          <a href="#shop" className="text-link">
            VIEW ALL ↗
          </a>
        </div>

        <div className="category-grid">
          <a href="#shop" className="category-card electronics">
            <span>01</span>
            <h3>Electronics</h3>
            <p>Discover More ↗</p>
          </a>

          <a href="#shop" className="category-card fashion">
            <span>02</span>
            <h3>Fashion</h3>
            <p>Discover More ↗</p>
          </a>

          <a href="#shop" className="category-card accessories">
            <span>03</span>
            <h3>Accessories</h3>
            <p>Discover More ↗</p>
          </a>

          <a href="#shop" className="category-card home-living">
            <span>04</span>
            <h3>Home & Living</h3>
            <p>Discover More ↗</p>
          </a>
        </div>
      </section>

      {/* Products */}

      <section className="products-section" id="shop">
        <div className="section-heading">
          <div>
            <span className="eyebrow">HANDPICKED FOR YOU</span>
            <h2>Featured Products</h2>
          </div>

          <span className="product-count">
            {filteredProducts.length} PRODUCTS
          </span>
        </div>

        <div className="filter-list">
          {categories.map((category) => (
            <button
              key={category}
              className={
                selectedCategory === category ? "active-filter" : ""
              }
              onClick={() => setSelectedCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="product-grid">
          {filteredProducts.map((product) => (
            <article className="product-card" key={product.id}>
              <div className="product-image">
                <Link
                  href={`/products/${product.id}`}
                  aria-label={`View ${product.name}`}
                >
                  <Image
                    src={product.image}
                    alt={product.name}
                    width={700}
                    height={700}
                    className="product-photo"
                  />
                </Link>

                <span className="product-badge">
                  {product.badge}
                </span>

                <button
                  className="wishlist-button"
                  onClick={() => toggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                >
                  {wishlist.includes(product.id) ? "♥" : "♡"}
                </button>

                <button
                  className="quick-add"
                  onClick={() =>
                    addToCart({
                      id: product.id,
                      name: product.name,
                      price: product.price,
                      image: product.image,
                      category: product.category,
                    })
                  }
                >
                  ADD TO BAG +
                </button>
              </div>

              <div className="product-info">
                <span className="product-category">
                  {product.category}
                </span>

                <h3>
                  <Link href={`/products/${product.id}`}>
                    {product.name}
                  </Link>
                </h3>

                <div className="product-price">
                  <strong>${product.price.toFixed(2)}</strong>
                  <del>${product.oldPrice.toFixed(2)}</del>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Brand Story */}

      <section className="brand-section" id="about">
        <span className="eyebrow">THE NEXORA PHILOSOPHY</span>

        <h2>
          Quality is not a luxury.
          <br />
          <span>It is a standard.</span>
        </h2>

        <p>
          We believe the best things in life are thoughtfully
          designed, carefully selected and made to last.
        </p>

        <a href="#shop" className="primary-button">
          DISCOVER NEXORA ↗
        </a>
      </section>

      {/* Newsletter */}

      <section className="newsletter" id="contact">
        <div>
          <span className="eyebrow">STAY IN THE LOOP</span>
          <h2>Something good is coming.</h2>
          <p>Subscribe for new arrivals and exclusive updates.</p>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            alert("Thank you for subscribing!");
          }}
        >
          <input
            type="email"
            placeholder="Enter your email address"
            required
          />

          <button type="submit">SUBSCRIBE ↗</button>
        </form>
      </section>

      {/* Footer */}

      <footer className="footer">
        <div>
          <Link href="/" className="logo">
            NEXORA<span>.</span>
          </Link>

          <p>Elevate your everyday.</p>
        </div>

        <p>© 2026 NEXORA. All rights reserved.</p>

        <div className="footer-links">
          <a href="#home">Instagram</a>
          <a href="#contact">Contact</a>
        </div>
      </footer>
    </main>
  );
}