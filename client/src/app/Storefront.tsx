"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { useCart } from "./CartContext";
import type { StoreProduct } from "./products";

const categories = [
  "All",
  "Electronics",
  "Fashion",
  "Accessories",
  "Home & Living",
];

export default function Storefront({
  initialProducts,
}: {
  initialProducts: StoreProduct[];
}) {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [wishlistLoaded, setWishlistLoaded] = useState(false);
  const [showWishlist, setShowWishlist] = useState(false);

  const [storeProducts, setStoreProducts] = useState(initialProducts);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const { addToCart, cartCount } = useCart();

  // Load products and wishlist
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const savedProducts = localStorage.getItem("nexora-products");

        if (savedProducts) {
          setStoreProducts(JSON.parse(savedProducts));
        }

        const savedWishlist = localStorage.getItem("nexora-wishlist");

        if (savedWishlist) {
          const parsedWishlist: unknown = JSON.parse(savedWishlist);

          if (Array.isArray(parsedWishlist)) {
            setWishlist(
              parsedWishlist.filter(
                (id): id is number => Number.isInteger(id)
              )
            );
          }
        }
      } catch (error) {
        console.error("Could not load saved data:", error);
      }

      setWishlistLoaded(true);
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  // Save wishlist
  useEffect(() => {
    if (!wishlistLoaded) return;

    try {
      localStorage.setItem("nexora-wishlist", JSON.stringify(wishlist));
    } catch (error) {
      console.error("Could not save wishlist:", error);
    }
  }, [wishlist, wishlistLoaded]);

  // Keep the button state in sync when fullscreen changes through browser controls.
  useEffect(() => {
    const updateFullscreen = () => {
      const legacyDocument = document as Document & {
        webkitFullscreenElement?: Element | null;
      };

      setIsFullscreen(
        Boolean(document.fullscreenElement ?? legacyDocument.webkitFullscreenElement)
      );
    };

    document.addEventListener("fullscreenchange", updateFullscreen);
    document.addEventListener("webkitfullscreenchange", updateFullscreen);

    return () => {
      document.removeEventListener("fullscreenchange", updateFullscreen);
      document.removeEventListener("webkitfullscreenchange", updateFullscreen);
    };
  }, []);

  // Fullscreen, including browsers that expose the WebKit-prefixed API.
  async function toggleFullscreen() {
    const fullscreenDocument = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const fullscreenElement = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };

    try {
      if (document.fullscreenElement ?? fullscreenDocument.webkitFullscreenElement) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else {
          fullscreenDocument.webkitExitFullscreen?.();
        }
      } else {
        if (fullscreenElement.requestFullscreen) {
          await fullscreenElement.requestFullscreen();
        } else {
          fullscreenElement.webkitRequestFullscreen?.();
        }
      }
    } catch (error) {
      console.error("Fullscreen error:", error);
    }
  }

  // Wishlist toggle
  function toggleWishlist(id: number) {
    setWishlist((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  }

  // Show wishlist
  function openWishlist() {
    setShowWishlist((current) => !current);
    setSelectedCategory("All");
    setSearchQuery("");
    setSearchOpen(false);

    window.setTimeout(() => {
      document.getElementById("shop")?.scrollIntoView({
        behavior: "smooth",
      });
    }, 100);
  }

  // Search and category filtering
  const filteredProducts = storeProducts.filter((product) => {
    const matchesCategory =
      selectedCategory === "All" ||
      product.category === selectedCategory;

    const matchesWishlist =
      !showWishlist || wishlist.includes(product.id);

    const query = searchQuery.trim().toLowerCase();

    const matchesSearch =
      !query ||
      product.name.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query) ||
      product.description.toLowerCase().includes(query);

    return matchesCategory && matchesWishlist && matchesSearch;
  });

  // Suggestions use the same case-insensitive partial match as the product grid.
  const searchSuggestions = searchQuery.trim()
    ? storeProducts
        .filter((product) => {
          const query = searchQuery.trim().toLowerCase();

          return (
            product.name.toLowerCase().includes(query) ||
            product.category.toLowerCase().includes(query) ||
            product.description.toLowerCase().includes(query)
          );
        })
        .slice(0, 6)
    : [];

  return (
    <main>
      {/* Announcement Bar */}

      <div className="announcement">
        FREE SHIPPING ON ORDERS OVER $100
        <span> | </span>
        DISCOVER THE NEXORA COLLECTION
      </div>

      {/* Header */}

      <header className={searchOpen ? "header search-active" : "header"}>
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

        {/* Search Panel */}

        {searchOpen && (
          <div className="search-panel" id="product-search-panel">
            <div className="search-panel-inner">
              <input
                type="text"
                placeholder="Search products, categories..."
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setShowWishlist(false);
                  setSelectedCategory("All");
                }}
                autoFocus
              />

              <button
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery("");
                }}
                className="search-close"
                aria-label="Close search"
              >
                ×
              </button>
            </div>

            {/* Live Search Suggestions */}

            {searchQuery.trim() && (
              <div className="search-suggestions">
                {searchSuggestions.length > 0 ? (
                  searchSuggestions.map((product) => (
                    <Link
                      key={product.id}
                      href={`/products/${product.id}`}
                      className="search-suggestion-item"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                      }}
                    >
                      <Image
                        src={product.image}
                        alt={product.name}
                        width={50}
                        height={50}
                      />

                      <div className="suggestion-info">
                        <strong>{product.name}</strong>
                        <span>{product.category}</span>
                      </div>

                      <span className="suggestion-price">
                        ${product.price.toFixed(2)}
                      </span>
                    </Link>
                  ))
                ) : (
                  <p className="no-search-suggestions">
                    No matching products for &quot;{searchQuery}&quot;
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        <div className="header-actions">
          <button
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
            aria-pressed={isFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
            className="fullscreen-button"
          >
            ⛶
          </button>

          {/* Search Button */}

          <button
            aria-label="Search products"
            title="Search"
            aria-expanded={searchOpen}
            aria-controls="product-search-panel"
            onClick={() => setSearchOpen((current) => !current)}
            className={searchOpen ? "header-icon active-icon" : "header-icon"}
          >
            ⌕
          </button>

          {/* Wishlist Button */}

          <button
            aria-label="Wishlist"
            title="Wishlist"
            onClick={openWishlist}
            className={showWishlist ? "header-icon active-icon" : "header-icon"}
          >
            ♡
            {wishlist.length > 0 && (
              <span className="header-icon-count">
                {wishlist.length}
              </span>
            )}
          </button>

          {/* Cart Button */}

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
            <span className="eyebrow">
              {showWishlist
                ? "YOUR PERSONAL COLLECTION"
                : "HANDPICKED FOR YOU"}
            </span>

            <h2>
              {showWishlist
                ? "My Wishlist"
                : searchQuery
                  ? "Search Results"
                  : "Featured Products"}
            </h2>
          </div>

          <span className="product-count">
            {filteredProducts.length} PRODUCTS
          </span>
        </div>

        {/* Category Filters */}

        {!showWishlist && !searchQuery && (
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
        )}

        {/* Wishlist / Search Status */}

        {showWishlist && (
          <button
            className="wishlist-back-button"
            onClick={() => setShowWishlist(false)}
          >
            ← BACK TO ALL PRODUCTS
          </button>
        )}

        {searchQuery && (
          <p className="search-result-label">
            Results for: <strong>{searchQuery}</strong>
          </p>
        )}

        {/* Product Grid */}

        {filteredProducts.length > 0 ? (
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

                  {product.badge && (
                    <span className="product-badge">
                      {product.badge}
                    </span>
                  )}

                  <button
                    className="wishlist-button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label={
                      wishlist.includes(product.id)
                        ? "Remove from wishlist"
                        : "Add to wishlist"
                    }
                    title={
                      wishlist.includes(product.id)
                        ? "Remove from Wishlist"
                        : "Add to Wishlist"
                    }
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
                    {product.oldPrice !== null && (
                      <del>${product.oldPrice.toFixed(2)}</del>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="products-empty">
            <span>{showWishlist ? "♡" : "⌕"}</span>

            <h3>
              {showWishlist
                ? "Your wishlist is empty"
                : "No products found"}
            </h3>

            <p>
              {showWishlist
                ? "Save your favorite products and find them here."
                : "Try another search or explore our collection."}
            </p>

            <button
              onClick={() => {
                setShowWishlist(false);
                setSearchQuery("");
                setSelectedCategory("All");
              }}
            >
              EXPLORE PRODUCTS →
            </button>
          </div>
        )}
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
