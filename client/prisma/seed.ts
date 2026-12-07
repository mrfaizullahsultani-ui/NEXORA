import "dotenv/config";
import { Client } from "pg";
import { products } from "../src/app/products";

async function main() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();

  try {
    for (const product of products) {
      const categoryResult = await client.query(
        `
        INSERT INTO "Category" ("id", "name", "createdAt", "updatedAt")
        VALUES ($1, $2, NOW(), NOW())
        ON CONFLICT ("name")
        DO UPDATE SET "updatedAt" = NOW()
        RETURNING "id"
        `,
        [
          product.category.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          product.category,
        ]
      );

      const categoryId = categoryResult.rows[0].id;

      await client.query(
        `
        INSERT INTO "Product"
        ("id", "name", "categoryId", "price", "oldPrice",
         "image", "badge", "description", "rating", "reviews",
         "createdAt", "updatedAt")
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW())
        ON CONFLICT ("id")
        DO UPDATE SET
          "name" = EXCLUDED."name",
          "categoryId" = EXCLUDED."categoryId",
          "price" = EXCLUDED."price",
          "oldPrice" = EXCLUDED."oldPrice",
          "image" = EXCLUDED."image",
          "badge" = EXCLUDED."badge",
          "description" = EXCLUDED."description",
          "rating" = EXCLUDED."rating",
          "reviews" = EXCLUDED."reviews",
          "updatedAt" = NOW()
        `,
        [
          product.id,
          product.name,
          categoryId,
          product.price,
          product.oldPrice ?? null,
          product.image,
          product.badge ?? null,
          product.description,
          product.rating,
          product.reviews,
        ]
      );

      console.log(`Product imported: ${product.name}`);
    }

    await client.query(`
      SELECT setval(
        pg_get_serial_sequence('"Product"', 'id'),
        COALESCE((SELECT MAX("id") FROM "Product"), 1),
        true
      )
    `);

    console.log("All NEXORA products imported successfully!");
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error("Product import failed:", error.message);
  process.exit(1);
});