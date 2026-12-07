import { Suspense } from "react";
import { connection } from "next/server";
import Storefront from "./Storefront";
import { getStoreProducts } from "./server-products";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <main className="not-found">
          <h1>Loading products...</h1>
        </main>
      }
    >
      <StorefrontContent />
    </Suspense>
  );
}

async function StorefrontContent() {
  await connection();
  const products = await getStoreProducts();

  return <Storefront initialProducts={products} />;
}
