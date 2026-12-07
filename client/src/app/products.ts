export type StoreProduct = {
  id: number;
  name: string;
  category: string;
  price: number;
  oldPrice: number | null;
  image: string;
  badge: string | null;
  description: string;
  rating: number;
  reviews: number;
};

export const products = [
  {
    id: 1,
    name: "Premium Wireless Headphones",
    category: "Electronics",
    price: 149,
    oldPrice: 199,
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=1000",
    badge: "BEST SELLER",
    description:
      "Experience exceptional sound quality with these premium wireless headphones. Designed for comfort, style and an immersive listening experience.",
    rating: 4.8,
    reviews: 124,
  },
  {
    id: 2,
    name: "Classic Luxury Watch",
    category: "Accessories",
    price: 229,
    oldPrice: 279,
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1000",
    badge: "NEW",
    description:
      "A timeless watch designed with elegance and precision. The perfect accessory for everyday sophistication.",
    rating: 4.9,
    reviews: 86,
  },
  {
    id: 3,
    name: "Modern Everyday Sneakers",
    category: "Fashion",
    price: 119,
    oldPrice: 149,
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=1000",
    badge: "POPULAR",
    description:
      "Modern everyday sneakers combining comfort, durability and contemporary style.",
    rating: 4.7,
    reviews: 98,
  },
  {
    id: 4,
    name: "Minimal Ceramic Decor",
    category: "Home & Living",
    price: 79,
    oldPrice: 99,
    image:
      "https://images.unsplash.com/photo-1578500494198-246f612d3b3d?w=1000",
    badge: "NEW",
    description:
      "Bring elegance to your living space with this beautifully designed minimalist ceramic decoration.",
    rating: 4.6,
    reviews: 52,
  },
] satisfies StoreProduct[];