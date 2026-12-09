export type OrderCustomer = {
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

export type OrderItemInput = {
  id: number;
  quantity: number;
};

export type ValidOrderRequest = {
  customer: OrderCustomer;
  items: OrderItemInput[];
};

type OrderValidationResult =
  | { success: true; data: ValidOrderRequest }
  | { success: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateOrderRequest(
  value: unknown
): OrderValidationResult {
  if (!isRecord(value)) {
    return { success: false, error: "Invalid order information." };
  }

  const customerValue = value.customer;
  const itemValues = value.items;

  if (
    !isRecord(customerValue) ||
    !Array.isArray(itemValues) ||
    itemValues.length === 0
  ) {
    return { success: false, error: "Invalid order information." };
  }

  const {
    firstName,
    lastName,
    email,
    phone,
    address,
    city,
    province,
    postalCode,
    country,
  } = customerValue;

  if (
    !isNonEmptyString(firstName) ||
    !isNonEmptyString(lastName) ||
    !isNonEmptyString(email) ||
    !isNonEmptyString(phone) ||
    !isNonEmptyString(address) ||
    !isNonEmptyString(city) ||
    !isNonEmptyString(province) ||
    !isNonEmptyString(postalCode) ||
    !isNonEmptyString(country)
  ) {
    return {
      success: false,
      error: "Please complete all required fields.",
    };
  }

  const normalizedCustomer: OrderCustomer = {
    firstName: firstName.trim(),
    lastName: lastName.trim(),
    email: email.trim(),
    phone: phone.trim(),
    address: address.trim(),
    city: city.trim(),
    province: province.trim(),
    postalCode: postalCode.trim(),
    country: country.trim(),
  };

  const maximumLengths: Record<keyof OrderCustomer, number> = {
    firstName: 100,
    lastName: 100,
    email: 254,
    phone: 32,
    address: 200,
    city: 100,
    province: 100,
    postalCode: 20,
    country: 100,
  };

  if (
    Object.entries(maximumLengths).some(
      ([field, maximum]) =>
        normalizedCustomer[field as keyof OrderCustomer].length > maximum
    )
  ) {
    return {
      success: false,
      error: "One or more customer fields are too long.",
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedCustomer.email)) {
    return { success: false, error: "Please enter a valid email address." };
  }

  const items: OrderItemInput[] = [];

  for (const item of itemValues) {
    if (
      !isRecord(item) ||
      typeof item.id !== "number" ||
      !Number.isSafeInteger(item.id) ||
      item.id <= 0 ||
      item.id > 2147483647 ||
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0 ||
      item.quantity > 100
    ) {
      return { success: false, error: "Invalid product or quantity." };
    }

    items.push({ id: item.id, quantity: item.quantity });
  }

  const quantities = new Map<number, number>();

  for (const item of items) {
    quantities.set(
      item.id,
      (quantities.get(item.id) ?? 0) + item.quantity
    );
  }

  if ([...quantities.values()].some((quantity) => quantity > 100)) {
    return {
      success: false,
      error: "Maximum quantity per product is 100.",
    };
  }

  return {
    success: true,
    data: { customer: normalizedCustomer, items },
  };
}
