import { addDays, monthKey, parseDate, today } from "./format";
import { dueDate, invoiceMonthFor } from "./invoice";
import type { Budget, Card, Category, Recurring, Transaction } from "./types";

export function inMonth(t: Transaction, month: string) {
  return t.date.slice(0, 7) === month.slice(0, 7);
}

/** Income, spending and what was left in a month, by transaction date (competência). */
export function monthSummary(txs: Transaction[], month: string) {
  let income = 0;
  let expense = 0;
  for (const t of txs) {
    if (!inMonth(t, month) || t.date > today()) continue;
    if (t.type === "income") income += t.amount;
    else if (t.type === "expense") expense += t.amount;
  }
  return { income, expense, left: income - expense };
}

export function spendByCategory(txs: Transaction[], month: string) {
  const map = new Map<number, number>();
  for (const t of txs) {
    if (t.type !== "expense" || !inMonth(t, month) || t.category_id == null) continue;
    map.set(t.category_id, (map.get(t.category_id) ?? 0) + t.amount);
  }
  return map;
}

export function budgetStatus(txs: Transaction[], budgets: Budget[], month: string) {
  const spent = spendByCategory(txs, month);
  const total = budgets.reduce((s, b) => s + b.amount, 0);
  const used = budgets.reduce((s, b) => s + (spent.get(b.category_id) ?? 0), 0);
  return { total, used, free: total - used, pct: total > 0 ? used / total : 0, spent };
}

export type Pending = { recurring: Recurring; date: string; overdue: boolean };

/** Fixed bills and income of this month not yet registered, due within `days` days or overdue. */
export function pendingRecurrings(recurrings: Recurring[], txs: Transaction[], days = 7): Pending[] {
  const t = today();
  const month = monthKey(new Date());
  const d = parseDate(month);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const limit = addDays(t, days);
  return recurrings
    .filter((r) => r.active)
    .filter((r) => !txs.some((x) => x.recurring_id === r.id && inMonth(x, month)))
    .map((r) => {
      const date = `${month.slice(0, 8)}${String(Math.min(r.day, last)).padStart(2, "0")}`;
      return { recurring: r, date, overdue: date < t };
    })
    .filter((p) => p.date <= limit)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

export function invoiceTxs(txs: Transaction[], cardId: number, invoiceMonth: string) {
  return txs.filter((t) => t.card_id === cardId && t.invoice_month === invoiceMonth);
}

export function cardSnapshot(card: Card, txs: Transaction[], invoiceMonth = invoiceMonthFor(today(), card.closing_day)) {
  const items = invoiceTxs(txs, card.id, invoiceMonth);
  const total = items.reduce((s, t) => s + t.amount, 0);
  // Limit in use: everything from the open invoice onwards (future installments included).
  const open = invoiceMonthFor(today(), card.closing_day);
  const committed = txs.filter((t) => t.card_id === card.id && (t.invoice_month ?? "") >= open).reduce((s, t) => s + t.amount, 0);
  return {
    invoiceMonth,
    items,
    total,
    committed,
    available: Math.max(card.credit_limit - committed, 0),
    due: dueDate(invoiceMonth, card.closing_day, card.due_day),
  };
}

/** Installment plans still running: one entry per purchase, with what is left to pay. */
export function activeInstallments(txs: Transaction[], cardId: number, fromInvoice: string) {
  const groups = new Map<string, Transaction[]>();
  for (const t of txs) {
    if (t.card_id !== cardId || !t.installment_group) continue;
    groups.set(t.installment_group, [...(groups.get(t.installment_group) ?? []), t]);
  }
  return [...groups.values()]
    .map((list) => {
      const sorted = [...list].sort((a, b) => (a.installment_number ?? 0) - (b.installment_number ?? 0));
      const current = sorted.find((t) => (t.invoice_month ?? "") >= fromInvoice);
      return current ? { current, total: current.installments_total ?? sorted.length, each: current.amount } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
}

export function categoriesOf(categories: Category[], kind: "expense" | "income") {
  return categories.filter((c) => c.kind === kind);
}
