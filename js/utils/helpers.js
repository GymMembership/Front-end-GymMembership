import { getLanguage, getLocale } from "../services/i18nService.js";

const khmerMonths = ["មករា", "កុម្ភៈ", "មីនា", "មេសា", "ឧសភា", "មិថុនា", "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ"];
const khmerWeekdays = ["អាទិត្យ", "ច័ន្ទ", "អង្គារ", "ពុធ", "ព្រហស្បតិ៍", "សុក្រ", "សៅរ៍"];
const khmerDigits = ["០", "១", "២", "៣", "៤", "៥", "៦", "៧", "៨", "៩"];
const localizeKhmerDigits = (value) => String(value).replace(/\d/g, (digit) => khmerDigits[Number(digit)]);

export const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const addDays = (date, amount) => {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
};

export const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);

export const initials = (name) =>
  String(name || "Member")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || "")
    .join("")
    .toUpperCase();

export const formatDate = (
  date,
  options = { month: "short", day: "numeric", year: "numeric" }
) => {
  if (getLanguage() !== "km") return new Intl.DateTimeFormat(getLocale(), options).format(date);
  const parts = [];
  if (options.weekday) parts.push(khmerWeekdays[date.getDay()]);
  if (options.day) parts.push(localizeKhmerDigits(date.getDate()));
  if (options.month) parts.push(khmerMonths[date.getMonth()]);
  if (options.year) parts.push(localizeKhmerDigits(date.getFullYear()));
  return parts.join(" ");
};

export const formatNumber = (value, options) => {
  const formatted = new Intl.NumberFormat("en-US", options).format(value);
  return getLanguage() === "km" ? localizeKhmerDigits(formatted) : formatted;
};

export const formatTime = (date) => {
  const formatted = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(date);
  if (getLanguage() !== "km") return formatted;
  return localizeKhmerDigits(formatted.replace("AM", "ព្រឹក").replace("PM", "ល្ងាច"));
};
