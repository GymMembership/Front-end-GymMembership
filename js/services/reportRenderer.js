import { buildReportModel } from "./reportService.js";

const dateLabel = (value, formatDate) => formatDate(new Date(`${value}T12:00:00`), { month: "short", day: "numeric", year: "numeric" });
const empty = message => `<p class="admin-report-empty">${message}</p>`;
const moneyDelta = (current, previous, available, currency) => {
  if (!available) return "Comparison unavailable from the available records";
  if (previous === 0) return current === 0 ? "No change from previous period" : `${currency(current)} recorded; previous period was 0`;
  const percent = (current - previous) / Math.abs(previous) * 100;
  return `${percent >= 0 ? "↑" : "↓"} ${Math.abs(percent).toFixed(1)}% vs previous period`;
};

export function renderAdminReportPage({ document, period, members, payments, report, isDemo, adminCurrency, formatNumber, formatDate, escapeHtml }) {
  const model = buildReportModel({ period, members, payments, report });
  const names = { today: "Today", "1m": "Last 1 Month", "3m": "Last 3 Months" };
  document.querySelector("#adminReportPeriodLabel").textContent = `${names[period]} · ${dateLabel(model.range.start, formatDate)} – ${dateLabel(model.range.end, formatDate)}`;
  document.querySelector("#adminReportSourceNotice").textContent = isDemo
    ? "Demo mode: totals are calculated from local sample records. Connect the GymCare API for live database reporting."
    : "Source: member and payment records from the GymCare API. Attendance and renewal panels require their corresponding API records.";
  const status = model.membershipCounts;
  const comparison = (value, previous, available) => {
    if (!available) return "Comparison unavailable from the available records";
    if (previous === 0) return value === 0 ? "No change from previous period" : `${formatNumber(value)} recorded; previous period was 0`;
    const percent = (value - previous) / Math.abs(previous) * 100;
    return `${percent >= 0 ? "↑" : "↓"} ${Math.abs(percent).toFixed(1)}% vs previous period`;
  };
  const previousMembers = model.previousMembershipSummary;
  const priorCount = key => previousMembers && Number.isFinite(Number(previousMembers[key])) ? Number(previousMembers[key]) : null;
  const activePrevious = priorCount("active");
  const expiringPrevious = priorCount("expiring");
  const activeComparison = activePrevious === null ? "Prior membership snapshot unavailable" : comparison(status.active + status.expiring, activePrevious + (expiringPrevious || 0), true);
  const cards = [
    ["i-user", "Total Members", formatNumber(model.membersTotal), priorCount("total") === null ? "Prior membership snapshot unavailable" : comparison(model.membersTotal, priorCount("total"), true)],
    ["i-user", "Active Members", formatNumber(status.active + status.expiring), `${activeComparison} · ${formatNumber(status.expiring)} expiring within 30 days`],
    ["i-clock", "Expired Members", formatNumber(status.expired), priorCount("expired") === null ? "Prior membership snapshot unavailable" : comparison(status.expired, priorCount("expired"), true)],
    ["i-plus", "New Members", model.hasRegistrationDates ? formatNumber(model.newMembers) : "—", model.hasRegistrationDates ? comparison(model.newMembers, model.previousNewMembers, true) : "Registration dates unavailable on some member records"],
    ["i-wallet", "Total Revenue", adminCurrency(model.currentRevenue), moneyDelta(model.currentRevenue, model.previousRevenue, model.revenueComparisonAvailable, adminCurrency)],
    ["i-card", "Membership Renewal Rate", model.renewalRate === null ? "—" : `${model.renewalRate.toFixed(1)}%`, model.renewalRate === null ? "No eligible renewal records supplied by the API" : comparison(model.renewalRate, model.previousRenewalRate, model.previousRenewalRate !== null)]
  ];
  document.querySelector("#adminReportKpis").innerHTML = cards.map(([icon, label, value, detail]) => `<article class="admin-report-kpi"><div class="admin-report-kpi-top"><span class="admin-report-kpi-icon"><svg class="icon small"><use href="#${icon}"/></svg></span><span class="admin-report-kpi-label">${escapeHtml(label)}</span></div><strong class="admin-report-kpi-value">${escapeHtml(value)}</strong><span class="admin-report-kpi-detail">${escapeHtml(detail)}</span></article>`).join("");

  const trend = model.revenueTrend;
  if (!trend.length) document.querySelector("#adminRevenueChart").innerHTML = empty("No successful payment records in this period.");
  else {
    const width = 560, height = 200, pad = 28, max = Math.max(...trend.map(item => item.revenue), 1);
    const points = trend.map((item, index) => `${pad + index * (width - pad * 2) / Math.max(trend.length - 1, 1)},${height - pad - item.revenue / max * (height - pad * 2)}`);
    const dots = trend.map((item, index) => { const [x, y] = points[index].split(","); return `<circle cx="${x}" cy="${y}" r="3"><title>${escapeHtml(item.date)} ${adminCurrency(item.revenue)}</title></circle>`; }).join("");
    document.querySelector("#adminRevenueChart").innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Revenue from successful payments"><line class="admin-report-chart-axis" x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}"/><polyline class="admin-revenue-line" points="${points.join(" ")}"/>${dots}<text x="${pad}" y="${height - 5}">${escapeHtml(trend[0].date)}</text><text x="${width - pad}" y="${height - 5}" text-anchor="end">${escapeHtml(trend[trend.length - 1].date)}</text></svg><strong>${adminCurrency(model.currentRevenue)} collected · ${formatNumber(model.paidPaymentCount)} successful payments</strong>`;
  }
  document.querySelector("#adminRevenueByPlan").innerHTML = model.revenueByPlan.length
    ? model.revenueByPlan.map(item => `<div class="admin-revenue-plan-row"><span>${escapeHtml(item.name)}</span><strong>${adminCurrency(item.revenue)}</strong></div>`).join("")
    : empty("No paid revenue by membership plan in this period.");

  const total = model.membersTotal || 0;
  const active = total ? status.active / total * 100 : 0;
  const expiring = total ? status.expiring / total * 100 : 0;
  document.querySelector("#adminMembershipOverview").innerHTML = total
    ? `<div class="admin-membership-donut" style="--active:${active}%;--expiring:${expiring}%" role="img" aria-label="${status.active} active, ${status.expiring} expiring, ${status.expired} expired"><span>${formatNumber(total)}<small>members</small></span></div><ul class="admin-membership-legend"><li><i class="is-active"></i>Active <strong>${formatNumber(status.active)}</strong></li><li><i class="is-expiring"></i>Expiring soon <strong>${formatNumber(status.expiring)}</strong></li><li><i class="is-expired"></i>Expired <strong>${formatNumber(status.expired)}</strong></li><li><i class="is-new"></i>New this period <strong>${model.hasRegistrationDates ? formatNumber(model.newMembers) : "—"}</strong></li></ul>`
    : empty("No membership records are available.");

  const groupedAttendance = new Map();
  model.attendance.forEach(record => {
    const name = String(record.className || record.courseName || record.class || record.classId || "Unspecified class");
    const row = groupedAttendance.get(name) || { name, participants: 0, capacity: 0 };
    row.participants += Number(record.participants ?? record.attendanceCount ?? record.attendedCount ?? 1) || 0;
    const capacity = Number(record.capacity) || (Number(record.attendancePercentage) > 0 ? row.participants / (Number(record.attendancePercentage) / 100) : 0);
    row.capacity = Math.max(row.capacity, capacity);
    groupedAttendance.set(name, row);
  });
  const attendance = [...groupedAttendance.values()];
  document.querySelector("#adminAttendanceChart").innerHTML = attendance.length
    ? attendance.map(row => { const fill = row.capacity ? row.participants / row.capacity * 100 : null; return `<div class="admin-attendance-row"><div class="admin-attendance-heading"><span>${escapeHtml(row.name)}</span><strong>${formatNumber(row.participants)} participants${fill === null ? "" : ` · ${fill.toFixed(0)}%`}</strong></div>${fill === null ? "" : `<div class="admin-attendance-track"><span class="admin-attendance-fill" style="width:${Math.min(fill, 100)}%"></span></div>`}</div>`; }).join("")
    : empty("Attendance records are not available from the current API.");

  const renewalRows = new Map();
  model.renewals.forEach(record => {
    const date = String(record.date || record.renewedAt || record.expiredAt || "").slice(0, 7);
    if (!date) return;
    const item = renewalRows.get(date) || { date, renewed: 0, lapsed: 0 };
    if (record.renewed === true || ["renewed", "paid", "completed"].includes(String(record.status || "").toLowerCase())) item.renewed += 1;
    else item.lapsed += 1;
    renewalRows.set(date, item);
  });
  const renewals = [...renewalRows.values()].sort((a, b) => a.date.localeCompare(b.date));
  const renewalSeries = renewals.length ? renewals : model.renewalTrend;
  document.querySelector("#adminRenewalChart").innerHTML = renewalSeries.length
    ? renewalSeries.map(item => `<div class="admin-renewal-month-group"><span class="admin-renewal-month">${escapeHtml(item.date)}</span><div class="admin-renewal-trend-bars"><span class="is-renewed" style="height:${Math.max(item.renewed, 2)}%" title="Renewed ${item.renewed}"></span><span class="is-lapsed" style="height:${Math.max(item.lapsed, 2)}%" title="Expired or not renewed ${item.lapsed}"></span></div><small>Renewed ${item.renewed} · Not renewed ${item.lapsed}</small></div>`).join("")
    : `${empty("Renewal records are not available from the current API.")}<div class="admin-report-legend"><span><i class="is-renewed"></i>Renewed</span><span><i class="is-lapsed"></i>Expired / non-renewed</span></div>`;

  const insights = [];
  if (model.revenueComparisonAvailable) insights.push(`Revenue ${model.currentRevenue >= model.previousRevenue ? "increased" : "decreased"} ${adminCurrency(Math.abs(model.currentRevenue - model.previousRevenue))} against the previous equivalent period.`);
  if (model.renewalRate !== null && model.previousRenewalRate !== null) insights.push(`Membership renewal rate ${model.renewalRate >= model.previousRenewalRate ? "increased" : "decreased"} ${Math.abs(model.renewalRate - model.previousRenewalRate).toFixed(1)} percentage points.`);
  if (status.expiring) insights.push(`${formatNumber(status.expiring)} memberships expire within the next 30 days.`);
  const attendanceTotal = rows => rows.reduce((sum, row) => sum + (Number(row.participants ?? row.attendanceCount ?? row.attendedCount) || 1), 0);
  if (model.attendance.length && model.previousAttendance.length) {
    const attendanceChange = attendanceTotal(model.attendance) - attendanceTotal(model.previousAttendance);
    insights.push(`Checked-in attendance ${attendanceChange >= 0 ? "increased" : "decreased"} by ${formatNumber(Math.abs(attendanceChange))} participants.`);
  }
  document.querySelector("#adminReportInsights").innerHTML = insights.length ? insights.map(text => `<p class="admin-report-insight"><svg class="icon small"><use href="#i-pulse"/></svg>${escapeHtml(text)}</p>`).join("") : empty("Insights will appear when comparable payment, renewal, or attendance records are available.");
  document.querySelector("#adminReportTableWrap").innerHTML = model.payments.length
    ? `<table class="admin-report-table"><thead><tr><th>Payment Date</th><th>Member</th><th>Membership Plan</th><th>Amount</th><th>Status</th></tr></thead><tbody>${model.payments.map(payment => `<tr><td>${escapeHtml(payment.date)}</td><td>${escapeHtml(payment.memberName)}</td><td>${escapeHtml(payment.plan)}</td><td>${adminCurrency(payment.amount)}</td><td>${escapeHtml(payment.status)}</td></tr>`).join("")}</tbody></table>`
    : empty("No successful payment records to display.");
  return model;
}

export function exportAdminReportExcel(model, adminCurrency) {
  const periodName = ({ today: "Today", "1m": "Last 1 Month", "3m": "Last 3 Months" })[model.period] || model.period;
  const rows = [
    ["GymCare Report", ""], ["Selected period", periodName], ["Start date", model.range.start], ["End date", model.range.end],
    ["Total members", model.membersTotal], ["Active members", model.membershipCounts.active + model.membershipCounts.expiring],
    ["Expired members", model.membershipCounts.expired], ["New members", model.hasRegistrationDates ? model.newMembers : "Registration dates unavailable"],
    ["Membership renewal rate", model.renewalRate === null ? "Unavailable" : `${model.renewalRate.toFixed(1)}%`],
    ["Successful payment revenue", adminCurrency(model.currentRevenue)], ["Successful payments", model.paidPaymentCount],
    [], ["Payment date", "Member", "Membership plan", "Amount", "Status"],
    ...model.payments.map(payment => [payment.date, payment.memberName, payment.plan, payment.amount, payment.status]),
    [], ["Attendance date", "Class", "Participant", "Status"],
    ...model.attendance.map(row => [row.date || row.attendedAt || row.checkedInAt || "", row.className || row.courseName || row.classId || "", row.memberName || row.memberId || "", row.status || "Attended"]),
    [], ["Renewal date", "Member", "Status"],
    ...model.renewals.map(row => [row.date || row.renewedAt || row.expiredAt || "", row.memberName || row.memberId || "", row.status || (row.renewed ? "Renewed" : "Not renewed")])
  ];
  const xml = value => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const sheet = rows.map(row => `<Row>${row.map(value => `<Cell><Data ss:Type="${typeof value === "number" ? "Number" : "String"}">${xml(value)}</Data></Cell>`).join("")}</Row>`).join("");
  const workbook = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="GymCare Report"><Table>${sheet}</Table></Worksheet></Workbook>`;
  const blob = new Blob([workbook], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `gymcare-report-${model.period}.xls`;
  link.click();
  URL.revokeObjectURL(url);
}
