import { addMonths, isoDate, monthKey, parseDate } from "./format";

function clampDay(year: number, month: number, day: number) {
  const last = new Date(year, month + 1, 0).getDate();
  return Math.min(day, last);
}

/**
 * Month (YYYY-MM-01) of the invoice a credit purchase falls on. Purchases on or
 * after the closing day go to the next invoice, as Brazilian card issuers do.
 */
export function invoiceMonthFor(dateIso: string, closingDay: number) {
  const d = parseDate(dateIso);
  const closing = clampDay(d.getFullYear(), d.getMonth(), closingDay);
  const base = new Date(d.getFullYear(), d.getMonth(), 1);
  return d.getDate() >= closing ? addMonths(monthKey(base), 1) : monthKey(base);
}

export function closingDate(invoiceMonth: string, closingDay: number) {
  const d = parseDate(invoiceMonth);
  return isoDate(new Date(d.getFullYear(), d.getMonth(), clampDay(d.getFullYear(), d.getMonth(), closingDay)));
}

/** Due date: same month when the due day comes after closing, otherwise the next month. */
export function dueDate(invoiceMonth: string, closingDay: number, dueDay: number) {
  const base = dueDay > closingDay ? invoiceMonth : addMonths(invoiceMonth, 1);
  const d = parseDate(base);
  return isoDate(new Date(d.getFullYear(), d.getMonth(), clampDay(d.getFullYear(), d.getMonth(), dueDay)));
}

/** Splits a total into installments that add up exactly, the rounding going to the last one. */
export function splitInstallments(total: number, count: number) {
  const cents = Math.round(total * 100);
  const each = Math.floor(cents / count);
  return Array.from({ length: count }, (_, i) => (i === count - 1 ? cents - each * (count - 1) : each) / 100);
}
