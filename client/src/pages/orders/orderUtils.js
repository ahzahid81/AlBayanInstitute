// Shared helpers for the book order screens.
export const ORDER_STATUSES = ["New", "Confirmed", "Packed", "Shipped", "Delivered", "Cancelled", "Returned"];
export const COURIERS = ["Steadfast", "Pathao", "RedX", "Sundarban", "SA Paribahan", "Janani", "Office pickup", "Other"];
// Cash the courier must collect on delivery.
export const codOf = (o) => (o.codAmount > 0 ? o.codAmount : o.paymentStatus === "Verified" ? 0 : o.total);
export const PAY_COLOR = { Unverified: "amber", Verified: "green", Refunded: "gray" };
