import { dateKey } from "../utils/helpers.js";
import { daysRemaining } from "./membershipService.js";

export function normalizeMembers(records) {
  return records.map((record, index) => ({
    ...record,
    id: String(record.id || record.memberId || `member-${index + 1}`),
    name: String(record.displayName || record.name || "GymCare member"),
    email: String(record.email || ""),
    status: String(record.membershipStatus || record.status || "active"),
    plan: String(record.planName || record.plan || "Membership"),
    expires: String(record.expires || record.expiryDate || record.expiry || "")
  }));
}

export function memberStatusCategory(member, today = new Date()) {
  const expiry = String(member.expires || member.expiry || member.expiryDate || "");
  if (!expiry || expiry < dateKey(today)) return "expired";
  const days = daysRemaining(expiry, today);
  if (days === null) return "expired";
  return days <= 30 ? "expiring" : "active";
}
