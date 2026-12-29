import { dateKey, formatDate } from "../utils/helpers.js";

export const paymentDurations = Object.freeze([
  { months: 3, name: "3 Months", price: 147, save: "Standard plan" },
  { months: 6, name: "6 Months", price: 279, save: "Save $15.00" },
  { months: 12, name: "1 Year", price: 528, save: "Save $60.00" }
]);

export function createPaymentRecord(method, duration, date = new Date()) {
  return {
    id: `GP-${Math.floor(10000 + Math.random() * 89999)}`,
    date: formatDate(date, { month: "short", day: "2-digit", year: "numeric" }),
    method,
    amount: `$${duration.price.toFixed(2)}`,
    status: "Paid"
  };
}

export function extendMembership(expiry, months, today = new Date()) {
  const currentExpiry = new Date(`${expiry}T12:00:00`);
  const renewalDate = currentExpiry > today ? currentExpiry : new Date(today);
  const originalDay = renewalDate.getDate();
  renewalDate.setDate(1);
  renewalDate.setMonth(renewalDate.getMonth() + months);
  const monthEnd = new Date(renewalDate.getFullYear(), renewalDate.getMonth() + 1, 0).getDate();
  renewalDate.setDate(Math.min(originalDay, monthEnd));
  return dateKey(renewalDate);
}
