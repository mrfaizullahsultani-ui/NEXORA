import { Suspense } from "react";
import { connection } from "next/server";
import ProductDetailsContent from "./ProductDetailsContent";
import { getStoreProducts } from "../../server-products";

export default function ProductPage() {
  return (
    <Suspense
      fallback={
        <div style={{ padding: "100px", textAlign: "center" }}>
          Loading product...
        </div>
      }
    >
      <ProductDetails />
    </Suspense>
  );
}

async function ProductDetails() {
  await connection();
  const products = await getStoreProducts();

  return <ProductDetailsContent initialProducts={products} />;
}