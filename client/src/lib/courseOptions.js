// Labels for the course fields. Keys must match server/models/Course.js.

export const COURSE_TYPES = [
  { value: "one_time", label: "One Time" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

export const FEE_TYPES = [
  { value: "course_fee_only", label: "Course Fee Only" },
  { value: "admission_fee", label: "Admission Fee" },
  { value: "monthly_fee", label: "Monthly Fee" },
];

const labelOf = (list, value) => list.find((o) => o.value === value)?.label || value || "";

export const courseTypeLabel = (value) => labelOf(COURSE_TYPES, value);

export const feeTypeLabel = (value) => labelOf(FEE_TYPES, value);

export const formatFee = (amount) =>
  `৳${Number(amount || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;

// Short billing note shown next to the price, e.g. "৳1,500 / month"
export const priceSuffix = (courseType) =>
  ({ monthly: "/ month", yearly: "/ year", one_time: "one time" })[courseType] || "";
