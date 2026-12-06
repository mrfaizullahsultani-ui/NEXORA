import { Suspense } from "react";
import ProductDetailsContent from "./ProductDetailsContent";

export default function ProductPage() {
  return (
    <Suspense
      fallback={
        <div style={{ padding: "100px", textAlign: "center" }}>
          Loading product...
        </div>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}