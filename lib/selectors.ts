import { addDays, addMonths, daysLeftInMonth, monthKey, parseDate, today } from "./format";
import { dueDate, invoiceMonthFor } from "./invoice";
import type { Budget, Card, Category, Profile, Recurring, Transaction } from "./types";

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

export type Projected = { recurring: Recurring; date: string; overdue: boolean };

/**
 * Fixed bills and income expected in a month that are not registered yet:
 * pending ones in the current month, every active one in future months.
 * Past months show only what really happened.
 */
export function projectedRecurrings(recurrings: Recurring[], txs: Transaction[], month: string): Projected[] {
  const current = monthKey(new Date());
  if (month < current) return [];
  const d = parseDate(month);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const t = today();
  return recurrings
    .filter((r) => r.active && !txs.some((x) => x.recurring_id === r.id && inMonth(x, month)))
    .map((r) => {
      const date = `${month.slice(0, 8)}${String(Math.min(r.day, last)).padStart(2, "0")}`;
      return { recurring: r, date, overdue: date < t };
    })
    .sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** Card invoices whose due date falls in the month, with their totals. */
export function invoicesDueIn(cards: Card[], txs: Transaction[], month: string) {
  return cards
    .map((card) => {
      for (const offset of [-1, 0]) {
        const inv = addMonthsKey(month, offset);
        const due = dueDate(inv, card.closing_day, card.due_day);
        if (due.slice(0, 7) === month.slice(0, 7)) {
          const total = invoiceTxs(txs, card.id, inv).reduce((s, t) => s + t.amount, 0);
          return { card, invoiceMonth: inv, due, total };
        }
      }
      return null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null && x.total > 0);
}

function addMonthsKey(month: string, n: number) {
  const d = parseDate(month);
  return monthKey(new Date(d.getFullYear(), d.getMonth() + n, 1));
}

/**
 * What can still be spent this month: income received plus income still
 * expected, minus what was spent and what is still due (fixed bills and
 * card invoices due this month that are not counted as spending yet).
 */
export function spendable(recurrings: Recurring[], txs: Transaction[], cards: Card[], profile?: Profile | null) {
  const month = monthKey(new Date());
  const s = monthSummary(txs, month);
  const pending = projectedRecurrings(recurrings, txs, month);
  const toReceive = pending.filter((p) => p.recurring.type === "income").reduce((a, p) => a + p.recurring.amount, 0);
  const toPay = pending.filter((p) => p.recurring.type === "expense").reduce((a, p) => a + p.recurring.amount, 0);
  // Credit purchases already count as spending on their purchase date, so the
  // invoice adds only the part bought in earlier months.
  const invoiceCarry = invoicesDueIn(cards, txs, month).reduce((a, i) =>
    a + invoiceTxs(txs, i.card.id, i.invoiceMonth).filter((t) => !inMonth(t, month)).reduce((x, t) => x + t.amount, 0), 0);
  // PJ: part of what comes in is set aside for DAS/taxes before it counts as free.
  const tax = profile && profile.income_type !== "clt" && profile.tax_pct > 0 ? ((s.income + toReceive) * profile.tax_pct) / 100 : 0;
  const free = s.income + toReceive - s.expense - toPay - invoiceCarry - tax;
  return { free, toReceive, toPay: toPay + invoiceCarry, tax, pending };
}

/** Spending ceiling per day until month end. Today's own spending is added back, so the
 *  ceiling stays put during the day while "left today" goes down. */
export function dailyAllowance(free: number, txs: Transaction[]) {
  const t = today();
  const spentToday = txs.filter((x) => x.type === "expense" && x.date === t).reduce((a, x) => a + x.amount, 0);
  const perDay = Math.max(free + spentToday, 0) / daysLeftInMonth();
  return { perDay, spentToday, leftToday: perDay - spentToday, over: spentToday > perDay };
}

/** Expense total for each of the last 7 days, oldest first. */
export function lastWeek(txs: Transaction[]) {
  const t = today();
  const days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6));
  const map = new Map(days.map((d) => [d, 0]));
  for (const x of txs) if (x.type === "expense" && map.has(x.date)) map.set(x.date, map.get(x.date)! + x.amount);
  return days.map((date) => ({ date, total: map.get(date)! }));
}

/** Closing numbers of a month next to the one before it. */
export function monthReport(txs: Transaction[], month: string) {
  const cur = monthSummary(txs, month);
  const prev = monthSummary(txs, addMonths(month, -1));
  const byCat = [...spendByCategory(txs, month).entries()].sort((a, b) => b[1] - a[1]);
  return { ...cur, prevExpense: prev.expense, top: byCat[0] ?? null, count: txs.filter((t) => inMonth(t, month) && t.type === "expense").length };
}

export type Shortcut = { type: "expense" | "income"; description: string; category_id: number | null; amount: number; method: Transaction["method"] };

/** Most repeated entries of the last 60 days (same description and category). */
export function frequentEntries(txs: Transaction[], limit = 6): Shortcut[] {
  const since = addDays(today(), -60);
  const map = new Map<string, { s: Shortcut; n: number }>();
  for (const t of txs) {
    if (t.date < since || t.date > today() || t.installment_group || t.recurring_id || t.type === "transfer" || !t.description) continue;
    const key = `${t.type}|${t.description.toLowerCase()}|${t.category_id}`;
    const hit = map.get(key);
    if (hit) hit.n++;
    else map.set(key, { s: { type: t.type, description: t.description, category_id: t.category_id, amount: t.amount, method: t.method }, n: 1 });
  }
  return [...map.values()].filter((x) => x.n >= 2).sort((a, b) => b.n - a.n).slice(0, limit).map((x) => x.s);
}

/** Who owes what, from shared expenses not settled yet. */
export function splitBalances(txs: Transaction[]) {
  const map = new Map<string, { name: string; total: number; items: Transaction[] }>();
  for (const t of txs) {
    if (!t.split_name || !t.split_amount || t.split_settled) continue;
    const key = t.split_name.trim().toLowerCase();
    const e = map.get(key) ?? { name: t.split_name.trim(), total: 0, items: [] };
    e.total += t.split_amount; e.items.push(t); map.set(key, e);
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}

/** Six months of fixed costs, the usual emergency-fund target. */
export function emergencyTarget(recurrings: Recurring[], txs: Transaction[], salary = 0) {
  const fixed = recurrings.filter((r) => r.active && r.type === "expense").reduce((a, r) => a + r.amount, 0);
  const prev = monthSummary(txs, addMonths(monthKey(new Date()), -1)).expense;
  // Without a history yet, the monthly income is the best guess of the cost of living.
  const base = Math.max(fixed, prev) || salary;
  return Math.round((base * 6) / 100) * 100;
}

/** Parses quick text like "mercado 52,90" or "uber 18 ontem" into amount and words. */
export function parseQuick(text: string) {
  const m = text.match(/(\d+(?:[.,]\d{1,2})?)/);
  const amount = m ? Number(m[1].replace(",", ".")) : 0;
  let words = text.replace(m?.[0] ?? "", " ");
  const yesterday = /\bontem\b/i.test(words);
  words = words.replace(/\bontem\b|\bhoje\b|r\$/gi, " ").replace(/\s+/g, " ").trim();
  return { amount: Number.isFinite(amount) ? amount : 0, words, date: yesterday ? addDays(today(), -1) : today() };
}
