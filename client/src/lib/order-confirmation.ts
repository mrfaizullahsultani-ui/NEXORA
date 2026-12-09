import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

const orderReferencePattern = /^[A-Za-z0-9_-]{1,128}$/;
const tokenHashPattern = /^[a-f0-9]{64}$/;
export const ORDER_CONFIRMATION_TTL_SECONDS = 15 * 60;

export function isValidOrderReference(value: unknown): value is string {
  return typeof value === "string" && orderReferencePattern.test(value);
}

export function getOrderConfirmationCookieName(orderReference: string) {
  return `nexora_order_confirmation_${orderReference}`;
}

export function createOrderConfirmationToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashOrderConfirmationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function verifyOrderConfirmationToken(
  token: string,
  storedHash: string | null,
  expiresAt: Date | null,
  now = Date.now()
): boolean {
  const expirationTime = expiresAt?.getTime();

  if (
    !storedHash ||
    !tokenHashPattern.test(storedHash) ||
    typeof expirationTime !== "number" ||
    !Number.isFinite(expirationTime) ||
    expirationTime <= now
  ) {
    return false;
  }

  const expectedHash = Buffer.from(storedHash, "hex");
  const providedHash = Buffer.from(hashOrderConfirmationToken(token), "hex");

  return timingSafeEqual(expectedHash, providedHash);
}
