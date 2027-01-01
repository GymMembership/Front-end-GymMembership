const dateKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const addMonths = (source, amount) => {
  const date = new Date(source.getFullYear(), source.getMonth(), 1);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + amount + 1, 0).getDate();
  date.setMonth(date.getMonth() + amount);
  date.setDate(Math.min(source.getDate(), lastDay));
  return date;
};

export function reportPeriodRange(period, reference = new Date()) {
  const end = new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
  let start;
  let previousEnd;
  let previousStart;
  if (period === "today") {
    start = new Date(end);
    previousEnd = new Date(end);
    previousEnd.setDate(previousEnd.getDate() - 1);
    previousStart = new Date(previousEnd);
  } else {
    const months = period === "3m" ? 3 : 1;
    start = addMonths(end, -months);
    previousEnd = new Date(start);
    previousEnd.setDate(previousEnd.getDate() - 1);
    previousStart = addMonths(previousEnd, -months);
  }
  return {
    start: dateKey(start), end: dateKey(end),
    previousStart: dateKey(previousStart), previousEnd: dateKey(previousEnd)
  };
}

const inRange = (date, start, end) => Boolean(date) && date >= start && date <= end;
const paidStatus = status => ["paid", "success", "succeeded", "completed"].includes(String(status || "").trim().toLowerCase());
const statusIsActive = status => ["active", "current", "expiring"].includes(String(status || "").trim().toLowerCase());
const paymentDateKey = payment => {
  const value = String(payment.date || "");
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : dateKey(parsed);
};

export function buildReportModel({ period, reference = new Date(), members = [], payments = [], report = {} }) {
  const range = reportPeriodRange(period, reference);
  const successfulPayments = payments.filter(payment => paidStatus(payment.status));
  const inPeriodPayments = successfulPayments.filter(payment => inRange(paymentDateKey(payment), range.start, range.end));
  const previousPayments = successfulPayments.filter(payment => inRange(paymentDateKey(payment), range.previousStart, range.previousEnd));
  const sumPayments = rows => rows.reduce((total, payment) => total + Number(payment.amount || 0), 0);
  const currentRevenue = sumPayments(inPeriodPayments);
  const previousRevenue = sumPayments(previousPayments);
  const currentMembers = members.filter(member => inRange(member.registeredAt, range.start, range.end));
  const previousMembers = members.filter(member => inRange(member.registeredAt, range.previousStart, range.previousEnd));
  const today = dateKey(reference);
  const expiringCutoff = dateKey(new Date(reference.getFullYear(), reference.getMonth(), reference.getDate() + 30));
  const membershipCounts = { active: 0, expired: 0, expiring: 0 };
  members.forEach(member => {
    const expiry = String(member.expires || "");
    if (String(member.status).toLowerCase() === "expired" || (expiry && expiry < today) || !statusIsActive(member.status)) {
      membershipCounts.expired += 1;
    } else if (expiry && expiry <= expiringCutoff) membershipCounts.expiring += 1;
    else membershipCounts.active += 1;
  });
  const previousMembershipSummary = report.previousMembershipSummary && typeof report.previousMembershipSummary === "object"
    ? report.previousMembershipSummary : null;
  const attendanceRecords = Array.isArray(report.attendanceRecords) ? report.attendanceRecords : [];
  const isAttended = row => row.attended === true || row.checkedIn === true || ["attended", "checked-in", "checked_in", "present"].includes(String(row.status || row.attendanceStatus || "").toLowerCase());
  const attendanceDate = row => String(row.date || row.attendedAt || row.checkedInAt || row.checked_in_at || "").slice(0, 10);
  const attendanceSummary = Array.isArray(report.attendanceByClass) ? report.attendanceByClass : [];
  const previousAttendanceSummary = Array.isArray(report.previousAttendanceByClass) ? report.previousAttendanceByClass : [];
  const attendance = attendanceRecords.length
    ? attendanceRecords.filter(row => inRange(attendanceDate(row), range.start, range.end) && isAttended(row))
    : attendanceSummary.filter(row => !attendanceDate(row) || inRange(attendanceDate(row), range.start, range.end));
  const previousAttendance = attendanceRecords.length
    ? attendanceRecords.filter(row => inRange(attendanceDate(row), range.previousStart, range.previousEnd) && isAttended(row))
    : previousAttendanceSummary.filter(row => !attendanceDate(row) || inRange(attendanceDate(row), range.previousStart, range.previousEnd));
  const renewals = (Array.isArray(report.renewalRecords) ? report.renewalRecords : Array.isArray(report.renewals) ? report.renewals : []);
  const renewalDate = row => String(row.date || row.renewedAt || row.renewalDate || row.expiredAt || "").slice(0, 10);
  const periodRenewals = renewals.filter(row => inRange(renewalDate(row), range.start, range.end));
  const previousRenewals = renewals.filter(row => inRange(renewalDate(row), range.previousStart, range.previousEnd));
  const eligibleRenewals = periodRenewals.filter(row => row.eligible === true || row.isEligible === true);
  const renewedCount = eligibleRenewals.filter(row => row.renewed === true || ["renewed", "paid", "completed"].includes(String(row.status || "").toLowerCase())).length;
  const renewalSummary = report.renewalSummary && Number.isFinite(Number(report.renewalSummary.eligible))
    ? report.renewalSummary : null;
  const previousRenewalSummary = report.previousRenewalSummary && Number.isFinite(Number(report.previousRenewalSummary.eligible))
    ? report.previousRenewalSummary : null;
  const renewalTrend = Array.isArray(report.renewalTrend) ? report.renewalTrend.filter(row => {
    const month = String(row.month || row.date || "").slice(0, 7);
    return month && month >= range.start.slice(0, 7) && month <= range.end.slice(0, 7);
  }).map(row => ({
    date: String(row.month || row.date || "").slice(0, 7),
    renewed: Number(row.renewed || row.renewedCount || 0),
    lapsed: Number(row.expired || row.nonRenewed || row.lapsed || row.lapsedCount || 0)
  })) : [];
  const revenueByPlan = new Map();
  inPeriodPayments.forEach(payment => revenueByPlan.set(payment.plan || "Unspecified plan", (revenueByPlan.get(payment.plan || "Unspecified plan") || 0) + Number(payment.amount || 0)));
  const revenueByDate = new Map();
  inPeriodPayments.forEach(payment => {
    const date = paymentDateKey(payment);
    const key = period === "today" ? date : date.slice(0, 7);
    revenueByDate.set(key, (revenueByDate.get(key) || 0) + Number(payment.amount || 0));
  });
  return {
    period, range, membersTotal: members.length, membershipCounts,
    previousMembershipSummary,
    hasRegistrationDates: members.length > 0 && members.every(member => !member.id || Boolean(member.registeredAt)),
    newMembers: currentMembers.length, previousNewMembers: previousMembers.length,
    currentRevenue, previousRevenue, paidPaymentCount: inPeriodPayments.length,
    revenueComparisonAvailable: successfulPayments.length > 0,
    payments: inPeriodPayments,
    revenueByPlan: [...revenueByPlan].map(([name, revenue]) => ({ name, revenue })),
    revenueTrend: [...revenueByDate].sort(([a], [b]) => a.localeCompare(b)).map(([date, revenue]) => ({ date, revenue })),
    attendance, previousAttendance,
    renewals: periodRenewals, previousRenewals,
    renewalRate: renewalSummary ? (Number(renewalSummary.eligible) ? Number(renewalSummary.renewed || 0) / Number(renewalSummary.eligible) * 100 : null) : eligibleRenewals.length ? renewedCount / eligibleRenewals.length * 100 : null,
    previousRenewalRate: previousRenewalSummary ? (Number(previousRenewalSummary.eligible) ? Number(previousRenewalSummary.renewed || 0) / Number(previousRenewalSummary.eligible) * 100 : null) : previousRenewals.filter(row => row.eligible === true || row.isEligible === true).length
      ? previousRenewals.filter(row => row.eligible === true || row.isEligible === true).filter(row => row.renewed === true || ["renewed", "paid", "completed"].includes(String(row.status || "").toLowerCase())).length
        / previousRenewals.filter(row => row.eligible === true || row.isEligible === true).length * 100 : null,
    renewalTrend
  };
}
