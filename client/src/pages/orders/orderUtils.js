// Shared helpers for the book order screens.
export const ORDER_STATUSES = ["New", "Confirmed", "Packed", "Shipped", "Delivered", "Cancelled", "Returned"];
export const COURIERS = ["Steadfast", "Pathao", "RedX", "Sundarban", "SA Paribahan", "Janani", "Office pickup", "Other"];
// Cash the courier must collect on delivery.
export const codOf = (o) => (o.codAmount > 0 ? o.codAmount : o.paymentStatus === "Verified" ? 0 : o.total);
export const PAYMENTS = ["Cash on delivery", "bKash", "Bank", "Cash at office"];
// An admin's extra discount in taka. The server works it out the same way (config/orderCatalog.js).
export const extraDiscountOf = (booksTotal, d) => {
  const value = Number(d?.value) || 0;
  return Math.round(d?.type === "percent" ? (booksTotal * value) / 100 : value);
};
// Why a typed discount cannot be used, or "".
export const discountProblem = (booksTotal, d) => {
  const value = Number(d?.value) || 0;
  if (value < 0) return "Enter a valid discount.";
  if (d?.type === "percent" && value > 100) return "The discount cannot be more than 100%.";
  if (extraDiscountOf(booksTotal, d) > booksTotal) return "The discount is more than the price of the books.";
  return "";
};
export const PAY_COLOR = { Unverified: "amber", Verified: "green", Refunded: "gray" };
