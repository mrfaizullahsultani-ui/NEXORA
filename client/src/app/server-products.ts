import { getPrismaClient } from "@/lib/prisma";
import type { StoreProduct } from "./products";

export async function getStoreProducts(): Promise<StoreProduct[]> {
  const products = await getPrismaClient().product.findMany({
    where: {
      isActive: true,
    },
    select: {
      id: true,
      name: true,
      price: true,
      oldPrice: true,
      image: true,
      badge: true,
      description: true,
      rating: true,
      reviews: true,
      category: {
        select: {
          name: true,
        },
      },
    },
    orderBy: {
      id: "asc",
    },
  });

  return products.map((product) => ({
    id: product.id,
    name: product.name,
    category: product.category.name,
    price: product.price,
    oldPrice: product.oldPrice,
    image: product.image,
    badge: product.badge,
    description: product.description,
    rating: product.rating,
    reviews: product.reviews,
  }));
}
