"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import AdminLogoutButton from "./logout-button";

type Order = {
  orderNumber: string;
  customer: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    province: string;
    postalCode: string;
    country: string;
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
  status: string;
};

type Product = {
  id: number;
  name: string;
  category: string;
  price: number;
  oldPrice: number;
  image: string;
  badge: string;
  description: string;
  rating: number;
  reviews: number;
  isActive: boolean;
};

type ProductActionType = "edit" | "delete" | "activate" | "deactivate";

export default function AdminPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [search, setSearch] = useState("");
  const [updatingOrderNumber, setUpdatingOrderNumber] =
    useState<string | null>(null);
  const [orderStatusError, setOrderStatusError] = useState<{
    orderNumber: string;
    message: string;
  } | null>(null);

  const [storeProducts, setStoreProducts] =
    useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [productsRetry, setProductsRetry] = useState(0);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [productFormMessage, setProductFormMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const isSavingProductRef = useRef(false);
  const [productAction, setProductAction] = useState<{
    id: number;
    action: ProductActionType;
  } | null>(null);
  const productActionRef = useRef(false);

  const [editingProduct, setEditingProduct] =
    useState<number | null>(null);

  const [productForm, setProductForm] = useState({
    name: "",
    category: "Electronics",
    price: "",
    oldPrice: "",
    image: "",
    badge: "NEW",
    description: "",
    isActive: true,
  });

  // Load dashboard data
  useEffect(() => {
    async function loadDashboard() {
      try {
        const response = await fetch("/api/admin/orders");

        if (!response.ok) {
          throw new Error("Could not load orders.");
        }

        const data = (await response.json()) as {
          orders?: Order[];
        };

        if (!Array.isArray(data.orders)) {
          throw new Error("The orders response was invalid.");
        }

        setOrders(data.orders);
      } catch (error) {
        console.error("Dashboard loading failed:", error);
        setOrders([]);
        alert("Unable to load orders. Please refresh the page.");
      } finally {
        setIsLoaded(true);
      }
    }

    loadDashboard();
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProducts() {
      setProductsLoading(true);
      setProductsError(null);

      try {
        const response = await fetch("/api/admin/products");
        const data = (await response.json()) as {
          products?: Product[];
          error?: string;
        };

        if (!response.ok) {
          throw new Error(data.error || "Could not load products.");
        }

        if (!Array.isArray(data.products)) {
          throw new Error("The product list response was invalid.");
        }

        if (active) {
          setStoreProducts(data.products);
        }
      } catch (error) {
        console.error("Product list loading failed:", error);

        if (active) {
          setProductsError(
            error instanceof Error
              ? error.message
              : "Could not load products."
          );
        }
      } finally {
        if (active) {
          setProductsLoading(false);
        }
      }
    }

    void loadProducts();

    return () => {
      active = false;
    };
  }, [productsRetry]);

  async function updateStatus(orderNumber: string, status: string) {
    if (updatingOrderNumber !== null) return;

    setOrderStatusError(null);
    setUpdatingOrderNumber(orderNumber);

    try {
      const response = await fetch(
        `/api/admin/orders/${encodeURIComponent(orderNumber)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        }
      );
      const data = (await response.json()) as {
        success?: boolean;
        order?: { orderNumber?: string; status?: string };
        error?: string;
      };
      const updatedStatus = data.order?.status;

      if (!response.ok) {
        throw new Error(data.error || "Could not update order status.");
      }

      if (
        data.success !== true ||
        data.order?.orderNumber !== orderNumber ||
        updatedStatus !== status
      ) {
        throw new Error("The order status update response was invalid.");
      }

      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order.orderNumber === orderNumber
            ? { ...order, status: updatedStatus }
            : order
        )
      );
    } catch (error) {
      console.error(
        "Order status update failed:",
        error instanceof Error ? error.name : "Unknown error"
      );
      setOrderStatusError({
        orderNumber,
        message:
          error instanceof Error
            ? error.message
            : "Could not update order status.",
      });
    } finally {
      setUpdatingOrderNumber(null);
    }
  }

  // Create products in Supabase; keep the existing edit behavior below.
  async function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (productActionRef.current) return;

    if (editingProduct === null) {
      if (isSavingProductRef.current) return;

      setProductFormMessage(null);

      const product = {
        name: productForm.name.trim(),
        category: productForm.category.trim(),
        price: Number(productForm.price),
        oldPrice:
          productForm.oldPrice.trim() === ""
            ? null
            : Number(productForm.oldPrice),
        image: productForm.image.trim(),
        badge: productForm.badge,
        description: productForm.description.trim(),
        isActive: productForm.isActive,
      };

      if (
        !product.name ||
        !product.category ||
        !product.image ||
        !product.description ||
        !Number.isFinite(product.price) ||
        product.price <= 0 ||
        (product.oldPrice !== null &&
          (!Number.isFinite(product.oldPrice) ||
            product.oldPrice <= product.price))
      ) {
        setProductFormMessage({
          type: "error",
          text: "Please enter valid product information.",
        });
        return;
      }

      isSavingProductRef.current = true;
      setIsSavingProduct(true);

      try {
        const response = await fetch("/api/admin/products", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(product),
        });
        const data = (await response.json()) as { error?: string };

        if (!response.ok) {
          throw new Error(data.error || "Could not add product.");
        }

        setProductFormMessage({
          type: "success",
          text: "Product added successfully.",
        });
        resetProductForm();
        setProductsRetry((attempt) => attempt + 1);
      } catch (error) {
        console.error("Product creation failed:", error);
        setProductFormMessage({
          type: "error",
          text:
            error instanceof Error
              ? error.message
              : "Could not add product.",
        });
      } finally {
        isSavingProductRef.current = false;
        setIsSavingProduct(false);
      }

      return;
    }

    if (isSavingProductRef.current) return;

    const product = {
      name: productForm.name.trim(),
      category: productForm.category,
      price: Number(productForm.price),
      oldPrice:
        productForm.oldPrice.trim() === ""
          ? null
          : Number(productForm.oldPrice),
      image: productForm.image.trim(),
      badge: productForm.badge,
      description: productForm.description.trim(),
      isActive: productForm.isActive,
    };

    if (
      !product.name ||
      !product.category.trim() ||
      !product.image ||
      !product.description ||
      !Number.isFinite(product.price) ||
      product.price <= 0 ||
      (product.oldPrice !== null &&
        (!Number.isFinite(product.oldPrice) ||
          product.oldPrice <= product.price))
    ) {
      setProductFormMessage({
        type: "error",
        text: "Please enter valid product information.",
      });
      return;
    }

    isSavingProductRef.current = true;
    setIsSavingProduct(true);
    setProductFormMessage(null);

    try {
      const response = await fetch(`/api/admin/products/${editingProduct}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(product),
      });
      const data = (await response.json()) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || "Could not update product.");
      }

      setProductFormMessage({
        type: "success",
        text: data.message || "Product updated successfully.",
      });
      resetProductForm();
      setProductsRetry((attempt) => attempt + 1);
    } catch (error) {
      console.error("Product update failed:", error);
      setProductFormMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Could not update product.",
      });
    } finally {
      isSavingProductRef.current = false;
      setIsSavingProduct(false);
    }
  }

  // Reset product form
  function resetProductForm() {
    setEditingProduct(null);

    setProductForm({
      name: "",
      category: "Electronics",
      price: "",
      oldPrice: "",
      image: "",
      badge: "NEW",
      description: "",
      isActive: true,
    });
  }

  function beginProductAction(
    id: number,
    action: ProductActionType
  ): boolean {
    if (productActionRef.current || isSavingProductRef.current) {
      return false;
    }

    productActionRef.current = true;
    setProductAction({ id, action });
    setProductFormMessage(null);
    return true;
  }

  function endProductAction() {
    productActionRef.current = false;
    setProductAction(null);
  }

  async function editProduct(product: Product) {
    if (!beginProductAction(product.id, "edit")) return;
    try {
      const response = await fetch(`/api/admin/products/${product.id}`);
      const data = (await response.json()) as {
        product?: Product;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || "Could not load product.");
      }

      if (!data.product) {
        throw new Error("The product response was invalid.");
      }

      setEditingProduct(data.product.id);
      setProductForm({
        name: data.product.name,
        category: data.product.category,
        price: String(data.product.price),
        oldPrice:
          data.product.oldPrice > data.product.price
            ? String(data.product.oldPrice)
            : "",
        image: data.product.image,
        badge: data.product.badge,
        description: data.product.description,
        isActive: data.product.isActive,
      });
      setProductFormMessage({
        type: "success",
        text: `Loaded "${data.product.name}" for editing.`,
      });
      document.getElementById("product-form")?.scrollIntoView({
        behavior: "smooth",
      });
    } catch (error) {
      console.error("Product loading for edit failed:", error);
      setProductFormMessage({
        type: "error",
        text:
          error instanceof Error ? error.message : "Could not load product.",
      });
    } finally {
      endProductAction();
    }
  }

  async function deleteProduct(id: number) {
    const product = storeProducts.find((item) => item.id === id);
    if (!beginProductAction(id, "delete")) return;

    try {
      const confirmed = window.confirm(
        product
          ? `Delete "${product.name}"? Products with order history will be safely deactivated instead.`
          : "Are you sure you want to delete this product?"
      );
      if (!confirmed) return;

      const response = await fetch(`/api/admin/products/${id}`, {
        method: "DELETE",
      });
      const data = (await response.json()) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || "Could not delete product.");
      }

      setProductFormMessage({
        type: "success",
        text: data.message || "Product deleted successfully.",
      });
      setProductsRetry((attempt) => attempt + 1);
    } catch (error) {
      console.error("Product deletion failed:", error);
      setProductFormMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Could not delete product.",
      });
    } finally {
      endProductAction();
    }
  }

  async function toggleProductStatus(product: Product) {
    const action = product.isActive ? "deactivate" : "activate";
    if (!beginProductAction(product.id, action)) return;

    try {
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: product.name,
          category: product.category,
          price: product.price,
          oldPrice:
            product.oldPrice > product.price ? product.oldPrice : null,
          image: product.image,
          badge: product.badge || null,
          description: product.description,
          isActive: !product.isActive,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || "Could not change product status.");
      }

      setProductFormMessage({
        type: "success",
        text: product.isActive
          ? "Product deactivated successfully."
          : "Product activated successfully.",
      });
      setProductsRetry((attempt) => attempt + 1);
    } catch (error) {
      console.error("Product status update failed:", error);
      setProductFormMessage({
        type: "error",
        text:
          error instanceof Error
            ? error.message
            : "Could not change product status.",
      });
    } finally {
      endProductAction();
    }
  }

  // Search orders
  const filteredOrders = orders.filter((order) => {
    const searchText = search.toLowerCase();

    return (
      order.orderNumber.toLowerCase().includes(searchText) ||
      order.customer.firstName.toLowerCase().includes(searchText) ||
      order.customer.lastName.toLowerCase().includes(searchText) ||
      order.customer.email.toLowerCase().includes(searchText)
    );
  });

  // Dashboard statistics
  const totalRevenue = orders
    .filter((order) => order.status !== "Cancelled")
    .reduce((sum, order) => sum + order.total, 0);

  const totalProducts = orders.reduce(
    (sum, order) =>
      sum +
      order.items.reduce(
        (itemSum, item) => itemSum + item.quantity,
        0
      ),
    0
  );

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  if (!isLoaded) {
    return <div className="admin-loading">Loading Dashboard...</div>;
  }

  return (
    <main className="admin-page">
      <aside className="admin-sidebar">
        <Link href="/" className="admin-logo">
          NEXORA<span>.</span>
        </Link>

        <p className="admin-menu-title">MAIN MENU</p>

        <nav aria-label="Admin navigation">
          <a href="#dashboard" className="active">
            Dashboard
          </a>

          <a href="#orders">Orders</a>
          <a href="#customers">Customers</a>
          <a href="#products">Products</a>
        </nav>

        <Link href="/" className="admin-back">
          ← Back to Store
        </Link>
      </aside>

      <section className="admin-main" id="dashboard">
        <header className="admin-header">
          <div>
            <span className="admin-eyebrow">
              NEXORA MANAGEMENT
            </span>

            <h1>Dashboard</h1>
          </div>

          <div className="admin-profile">
            <span>ADMIN</span>
            <div className="admin-avatar">N</div>
            <AdminLogoutButton />
          </div>
        </header>

        <div className="admin-welcome">
          <h2>Welcome to NEXORA.</h2>

          <p>
            Manage your store and monitor your latest activity.
          </p>
        </div>

        <div className="admin-stats">
          <article className="admin-stat-card">
            <span>Total Orders</span>
            <strong>{orders.length}</strong>
          </article>

          <article className="admin-stat-card">
            <span>Total Revenue</span>
            <strong>${totalRevenue.toFixed(2)}</strong>
          </article>

          <article className="admin-stat-card">
            <span>Products Sold</span>
            <strong>{totalProducts}</strong>
          </article>

          <article className="admin-stat-card">
            <span>Pending Orders</span>

            <strong className="admin-status">
              {pendingOrders}
            </strong>
          </article>
        </div>

        {/* Orders Section */}
        <section className="admin-section" id="orders">
          <div className="admin-section-heading">
            <div>
              <span className="admin-eyebrow">
                SALES MANAGEMENT
              </span>

              <h2>All Orders</h2>
            </div>
          </div>

          <input
            className="admin-search"
            type="search"
            placeholder="Search by order number, customer or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          {filteredOrders.length === 0 ? (
            <div className="admin-empty">
              <h3>
                {orders.length === 0
                  ? "No orders yet"
                  : "No matching orders"}
              </h3>

              <p>
                {orders.length === 0
                  ? "Orders will appear here after customers place them."
                  : "Try searching with another name or order number."}
              </p>
            </div>
          ) : (
            <div className="admin-orders-list">
              {filteredOrders.map((order) => (
                <article
                  className="admin-order-card"
                  key={order.orderNumber}
                >
                  <div className="admin-order-top">
                    <div className="admin-order-identification">
                      <span>ORDER NUMBER</span>
                      <h3>{order.orderNumber}</h3>
                      <span className="admin-order-status">
                        {order.status || "Pending"}
                      </span>
                    </div>

                    <span className="admin-order-date">
                      {new Date(order.date).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="admin-order-info">
                    <div>
                      <span>CUSTOMER</span>

                      <strong>
                        {order.customer.firstName}{" "}
                        {order.customer.lastName}
                      </strong>
                    </div>

                    <div>
                      <span>EMAIL</span>
                      <strong>{order.customer.email}</strong>
                    </div>

                    <div>
                      <span>LOCATION</span>
                      <strong>{order.customer.address}</strong>
                    </div>

                    <div>
                      <span>TOTAL</span>

                      <strong>
                        ${order.total.toFixed(2)}
                      </strong>
                    </div>
                  </div>

                  <div className="admin-products">
                    <h4>ORDER ITEMS</h4>

                    {order.items.map((item, index) => (
                      <div
                        className="admin-product-row"
                        key={`${item.id}-${index}`}
                      >
                        <span>
                          {item.name} × {item.quantity}
                        </span>

                        <strong>
                          ${(item.price * item.quantity).toFixed(2)}
                        </strong>
                      </div>
                    ))}
                  </div>

                  <div className="admin-order-bottom">
                    <div>
                      <span>
                        {updatingOrderNumber === order.orderNumber
                          ? "SAVING STATUS..."
                          : "UPDATE ORDER STATUS"}
                      </span>

                      <select
                        value={order.status || "Pending"}
                        disabled={updatingOrderNumber !== null}
                        aria-busy={updatingOrderNumber === order.orderNumber}
                        onChange={(event) =>
                          updateStatus(
                            order.orderNumber,
                            event.target.value
                          )
                        }
                      >
                        <option value="Pending">Pending</option>
                        <option value="Processing">Processing</option>
                        <option value="Shipped">Shipped</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>

                      {orderStatusError?.orderNumber ===
                        order.orderNumber && (
                        <p className="admin-order-status-error" role="alert">
                          {orderStatusError.message}
                        </p>
                      )}
                    </div>

                    <strong className="admin-final-total">
                      ${order.total.toFixed(2)}
                    </strong>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* Product Management */}
          <section className="admin-section" id="products">
            <div className="admin-section-heading">
              <div>
                <span className="admin-eyebrow">
                  STORE MANAGEMENT
                </span>

                <h2>Product Management</h2>
              </div>
            </div>

            <form
              id="product-form"
              className="admin-product-form"
              onSubmit={saveProduct}
            >
              <h3>
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h3>

              <div className="admin-product-form-grid">
                <input
                  placeholder="Product Name"
                  value={productForm.name}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      name: e.target.value,
                    })
                  }
                  required
                />

                <select
                  value={productForm.category}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      category: e.target.value,
                    })
                  }
                >
                  <option>Electronics</option>
                  <option>Fashion</option>
                  <option>Accessories</option>
                  <option>Home & Living</option>
                </select>

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Price"
                  value={productForm.price}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      price: e.target.value,
                    })
                  }
                  required
                />

                <input
                  type="number"
                  min={productForm.price || "0"}
                  step="0.01"
                  placeholder="Old Price"
                  value={productForm.oldPrice}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      oldPrice: e.target.value,
                    })
                  }
                  onWheel={(event) => event.currentTarget.blur()}
                />

                <input
                  className="full-width"
                  placeholder="Image URL"
                  value={productForm.image}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      image: e.target.value,
                    })
                  }
                  required
                />

                <select
                  value={productForm.badge}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      badge: e.target.value,
                    })
                  }
                >
                  <option>NEW</option>
                  <option>POPULAR</option>
                  <option>BEST SELLER</option>
                  <option>SALE</option>
                </select>

                <textarea
                  className="full-width"
                  placeholder="Product Description"
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      description: e.target.value,
                    })
                  }
                  required
                />

                <label className="admin-product-active">
                  <input
                    type="checkbox"
                    checked={productForm.isActive}
                    onChange={(event) =>
                      setProductForm({
                        ...productForm,
                        isActive: event.target.checked,
                      })
                    }
                  />
                  Active and available in the storefront
                </label>
              </div>

              <div className="admin-product-form-actions">
                <button
                  type="submit"
                  className="admin-save-button"
                  disabled={isSavingProduct || productAction !== null}
                >
                  {isSavingProduct
                    ? "SAVING..."
                    : editingProduct
                      ? "SAVE CHANGES"
                      : "ADD PRODUCT"}
                </button>

                {editingProduct !== null && (
                  <button
                    type="button"
                    className="admin-cancel-button"
                    onClick={resetProductForm}
                    disabled={isSavingProduct || productAction !== null}
                  >
                    CANCEL
                  </button>
                )}
              </div>

              {productFormMessage && (
                <p
                  role={
                    productFormMessage.type === "error"
                      ? "alert"
                      : "status"
                  }
                >
                  {productFormMessage.text}
                </p>
              )}
            </form>

            <div className="admin-product-list">
              <h3>All Products ({storeProducts.length})</h3>

              {productsLoading ? (
                <div className="admin-empty" role="status">
                  <p>Loading products...</p>
                </div>
              ) : productsError ? (
                <div className="admin-empty" role="alert">
                  <h3>Unable to load products</h3>
                  <p>{productsError}</p>
                  <button
                    type="button"
                    className="admin-save-button"
                    onClick={() =>
                      setProductsRetry((attempt) => attempt + 1)
                    }
                  >
                    RETRY
                  </button>
                </div>
              ) : storeProducts.length === 0 ? (
                <div className="admin-empty">
                  <h3>No products</h3>
                  <p>Products you add will appear here.</p>
                </div>
              ) : (
                storeProducts.map((product) => (
                  <article
                    className="admin-managed-product"
                    key={product.id}
                  >
                    <div className="admin-managed-product-info">
                      <Image
                        src={product.image}
                        alt={product.name}
                        width={75}
                        height={75}
                        style={{ objectFit: "cover" }}
                      />

                      <div>
                        <span>{product.category}</span>
                        <h4>{product.name}</h4>

                        <strong>
                          ${product.price.toFixed(2)}
                        </strong>
                        {product.oldPrice > 0 && (
                          <span className="admin-old-price">
                            {" "}Previous: ${product.oldPrice.toFixed(2)}
                          </span>
                        )}
                        <span
                          className={
                            product.isActive
                              ? "admin-product-status active"
                              : "admin-product-status inactive"
                          }
                        >
                          {product.isActive ? "ACTIVE" : "INACTIVE"}
                        </span>
                      </div>
                    </div>

                    <div className="admin-managed-actions">
                      <button
                        type="button"
                        onClick={() => toggleProductStatus(product)}
                        disabled={
                          isSavingProduct || productAction !== null
                        }
                      >
                        {productAction?.id === product.id &&
                        (productAction.action === "activate" ||
                          productAction.action === "deactivate")
                          ? productAction.action === "activate"
                            ? "ACTIVATING..."
                            : "DEACTIVATING..."
                          : product.isActive
                            ? "DEACTIVATE"
                            : "ACTIVATE"}
                      </button>

                      <button
                        type="button"
                        onClick={() => editProduct(product)}
                        disabled={isSavingProduct || productAction !== null}
                      >
                        {productAction?.id === product.id &&
                        productAction.action === "edit"
                          ? "LOADING..."
                          : "EDIT"}
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteProduct(product.id)}
                        disabled={isSavingProduct || productAction !== null}
                      >
                        {productAction?.id === product.id &&
                        productAction.action === "delete"
                          ? "DELETING..."
                          : "DELETE"}
                      </button>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        </section>
      </section>
    </main>
  );
}