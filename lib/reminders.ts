import { addDays, money, shortDate, today } from "./format";
import { invoicesDueIn, projectedRecurrings } from "./selectors";
import type { Card, Recurring, Transaction } from "./types";

const ON_KEY = "grana_remind";
const LAST_KEY = "grana_remind_last";

function read(k: string) { try { return localStorage.getItem(k); } catch { return null; } }
function write(k: string, v: string) { try { localStorage.setItem(k, v); } catch {} }

export const reminders = {
  enabled: () => read(ON_KEY) === "1" && typeof Notification !== "undefined" && Notification.permission === "granted",
  async enable() {
    if (typeof Notification === "undefined") return false;
    const p = await Notification.requestPermission();
    write(ON_KEY, p === "granted" ? "1" : "0");
    return p === "granted";
  },
  disable: () => write(ON_KEY, "0"),
};

/** Bills due today or tomorrow that are not paid yet. */
export function billsDueSoon(recurrings: Recurring[], txs: Transaction[], cards: Card[]) {
  const t = today();
  const tomorrow = addDays(t, 1);
  const months = [...new Set([t.slice(0, 7), tomorrow.slice(0, 7)])];
  const items: { label: string; amount: number; date: string }[] = [];
  for (const m of months) {
    for (const p of projectedRecurrings(recurrings, txs, m)) {
      if (p.recurring.type === "expense" && (p.date === t || p.date === tomorrow)) items.push({ label: p.recurring.description, amount: p.recurring.amount, date: p.date });
    }
    for (const i of invoicesDueIn(cards, txs, m)) {
      if ((i.due === t || i.due === tomorrow) && i.total > 0) items.push({ label: `Fatura ${i.card.name}`, amount: i.total, date: i.due });
    }
  }
  return items;
}

/** Shows one notification per day listing the bills due soon. Runs when the app opens. */
export async function notifyBills(recurrings: Recurring[], txs: Transaction[], cards: Card[]) {
  if (!reminders.enabled() || read(LAST_KEY) === today()) return;
  const items = billsDueSoon(recurrings, txs, cards);
  write(LAST_KEY, today());
  if (!items.length) return;
  const body = items.map((i) => `${i.label}: ${money(i.amount)} · ${i.date === today() ? "hoje" : `amanhã (${shortDate(i.date)})`}`).join("\n");
  const title = items.length === 1 ? "Conta para pagar" : `${items.length} contas para pagar`;
  try {
    const reg = await navigator.serviceWorker?.ready;
    if (reg) await reg.showNotification(title, { body, icon: "/icons/icon-192.png", badge: "/icons/icon-192.png", tag: "bills" });
    else new Notification(title, { body });
  } catch {}
}
