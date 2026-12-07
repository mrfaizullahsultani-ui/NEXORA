import ipaddr from "ipaddr.js";

type ProductTextFields = {
  name: string;
  category: string;
  image: string;
  badge: string;
  description: string;
};

const productTextFieldLimits: {
  field: keyof ProductTextFields;
  label: string;
  maxLength: number;
}[] = [
  { field: "name", label: "Product name", maxLength: 150 },
  { field: "category", label: "Category", maxLength: 80 },
  { field: "image", label: "Image URL", maxLength: 2048 },
  { field: "badge", label: "Badge", maxLength: 40 },
  { field: "description", label: "Description", maxLength: 5000 },
];

export function getProductTextLengthError(
  fields: ProductTextFields
): string | null {
  for (const { field, label, maxLength } of productTextFieldLimits) {
    if (fields[field].length > maxLength) {
      return `${label} must be ${maxLength} characters or fewer.`;
    }
  }

  return null;
}

export function isValidOldPrice(value: unknown, price: number): boolean {
  return (
    value === undefined ||
    value === null ||
    (typeof value === "number" &&
      Number.isFinite(value) &&
      value > price)
  );
}

function isPublicIpLiteral(hostname: string): boolean {
  const looksLikeIp = hostname.includes(":") || /^[0-9.]+$/.test(hostname);
  if (!looksLikeIp) return true;

  try {
    const address = ipaddr.parse(hostname);
    if (address.range() === "ipv4Mapped") {
      return (
        ipaddr.IPv6.parse(hostname).toIPv4Address().range() === "unicast"
      );
    }

    return address.range() === "unicast";
  } catch {
    return false;
  }
}

export function isSafeProductImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    const hostname = url.hostname
      .toLowerCase()
      .replace(/^\[|\]$/g, "")
      .replace(/\.$/, "");

    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      !hostname ||
      !isPublicIpLiteral(hostname)
    ) {
      return false;
    }

    return !(
      hostname === "localhost" ||
      !hostname.includes(".") ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal") ||
      hostname.endsWith(".test") ||
      hostname.endsWith(".invalid")
    );
  } catch {
    return false;
  }
}

// Hostname DNS resolution is not checked; only IP literals are classified here.
