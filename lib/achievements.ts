import { addDays, addMonths, monthKey, today } from "./format";
import { monthSummary, projectedRecurrings } from "./selectors";
import type { Budget, Card, Goal, Recurring, Transaction } from "./types";

export type Badge = { id: string; title: string; hint: string; icon: string; done: boolean };

type Data = { transactions: Transaction[]; goals: Goal[]; cards: Card[]; budgets: Budget[]; recurrings: Recurring[] };

/** Consecutive days with at least one manual entry, ending today or yesterday. */
export function entryStreak(txs: Transaction[]) {
  const days = new Set(txs.filter((t) => !t.recurring_id && t.date <= today()).map((t) => t.date));
  let d = days.has(today()) ? today() : addDays(today(), -1);
  let n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

/** Badges already earned once stay earned, even if the data that unlocked them changes. */
export function earnedBefore(): string[] {
  try { return JSON.parse(localStorage.getItem("grana_badges") ?? "[]"); } catch { return []; }
}

export function badges({ transactions, goals, cards, budgets, recurrings }: Data): Badge[] {
  const month = monthKey(new Date());
  const prev = monthSummary(transactions, addMonths(month, -1));
  const streak = entryStreak(transactions);
  const reserve = goals.find((g) => /reserva|emerg/i.test(g.name));
  const committed = (c: Card) => transactions.filter((t) => t.card_id === c.id && t.date >= addDays(today(), -31)).reduce((a, t) => a + t.amount, 0);
  const bills = recurrings.filter((r) => r.active && r.type === "expense");
  const overdue = projectedRecurrings(recurrings, transactions, month).some((p) => p.overdue && p.recurring.type === "expense");
  return [
    { id: "first", title: "Primeiro lançamento", hint: "Lance um gasto", icon: "pen", done: transactions.some((t) => !t.recurring_id) },
    { id: "streak7", title: "7 dias seguidos", hint: streak > 0 ? `${streak} de 7 dias` : "Lance algo todo dia", icon: "flame", done: streak >= 7 },
    { id: "azul", title: "Mês no azul", hint: "Feche um mês sobrando", icon: "sun", done: prev.income > 0 && prev.left > 0 },
    { id: "budget", title: "Orçamento feito", hint: "Defina um limite por categoria", icon: "target", done: budgets.length > 0 },
    { id: "fixas", title: "Contas em dia", hint: "Nenhuma conta atrasada", icon: "check", done: bills.length > 0 && !overdue },
    { id: "cartao", title: "Cartão sob controle", hint: "Use até 30% do limite", icon: "card", done: cards.length > 0 && cards.some((c) => committed(c) > 0) && cards.every((c) => c.credit_limit > 0 && committed(c) <= c.credit_limit * 0.3) },
    { id: "reserva", title: "Meia reserva", hint: reserve ? `${Math.round((reserve.saved / reserve.target) * 100)}% da reserva` : "Crie a reserva de emergência", icon: "shield", done: Boolean(reserve && reserve.saved >= reserve.target / 2) },
    { id: "meta", title: "Meta batida", hint: "Complete uma meta", icon: "trophy", done: goals.some((g) => g.target > 0 && g.saved >= g.target) },
    { id: "dividiu", title: "Rachou a conta", hint: "Divida um gasto", icon: "users", done: transactions.some((t) => Boolean(t.split_name)) },
  ];
}
