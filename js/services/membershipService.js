export function daysRemaining(expiry, today = new Date()) {
  const expiryDate = new Date(`${String(expiry || "")}T00:00:00`);
  const currentDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (Number.isNaN(expiryDate.getTime())) return null;
  return Math.ceil((expiryDate - currentDate) / 86400000);
}

export function effectiveMembershipStatus(status, remainingDays) {
  if (remainingDays === null || remainingDays < 0) return "expired";
  return remainingDays <= 30 ? "expiring" : "active";
}

export const membershipStatusLabel = (status) =>
  status.replace(/[_-]/g, " ").replace(/\b\w/g, (character) => character.toUpperCase());

export function normalizeMembershipPlans(records) {
  return records.map((record, index) => {
    const plan = {
      ...record,
      id: String(record.id || record.planId || `plan-${index + 1}`),
      name: String(record.name || record.planName || ""),
      price: Number(record.price ?? record.monthlyPrice ?? 0),
      billingPeriod: String(record.billingPeriod || record.period || "month"),
      description: String(record.description || ""),
      active: record.active !== false,
      subscribers: Number(record.subscribers ?? record.memberCount ?? 0)
    };
    if (!plan.name || !Number.isFinite(plan.price) || plan.price < 0) {
      throw new Error("The GymCare API returned an invalid membership plan.");
    }
    return plan;
  });
}
