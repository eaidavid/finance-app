const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const brl0 = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

// "Modo discreto": hides every amount on screen. Set by the store before each render.
let masked = false;
export function setMasked(v: boolean) { masked = v; }
const MASK = "R$ ••••";

export function money(value: number, opts: { cents?: boolean } = {}) {
  if (masked) return MASK;
  return (opts.cents === false ? brl0 : brl).format(value || 0);
}

/** "R$ 1.284" and ",10" separately, for big hero figures. */
export function moneyParts(value: number) {
  if (masked) return [MASK, ""];
  const full = brl.format(value || 0);
  const i = full.lastIndexOf(",");
  return i === -1 ? [full, ""] : [full.slice(0, i), full.slice(i)];
}

export const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const MONTHS_SHORT = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Local calendar date as YYYY-MM-DD (never UTC, so late-night entries stay on the right day). */
export function isoDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function today() {
  return isoDate(new Date());
}

export function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

export function addMonths(iso: string, n: number) {
  const d = parseDate(iso);
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d.getDate(), last));
  return isoDate(target);
}

export function monthLabel(monthIso: string, withYear = true) {
  const d = parseDate(monthIso);
  const name = MONTHS[d.getMonth()];
  return withYear ? `${name[0].toUpperCase()}${name.slice(1)} ${d.getFullYear()}` : name;
}

/** "Hoje", "Ontem" or "27 nov". */
export function dayLabel(iso: string, long = false) {
  const t = today();
  if (iso === t) return "Hoje";
  if (iso === addDays(t, -1)) return long ? "Ontem" : "Ontem";
  const d = parseDate(iso);
  return `${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

export function addDays(iso: string, n: number) {
  const d = parseDate(iso);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}

export function shortDate(iso: string) {
  const d = parseDate(iso);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function greeting(now = new Date()) {
  const h = now.getHours();
  if (h >= 5 && h < 12) return "Bom dia,";
  if (h < 18 && h >= 12) return "Boa tarde,";
  return "Boa noite,";
}

export function firstName(name: string) {
  return (name || "").trim().split(/\s+/)[0] || "";
}

/** Parses "1.234,56", "1234,56" or "1234.56" into a number (0 when empty or invalid). */
export function parseMoney(input: string) {
  const s = input.trim().replace(/[R$\s]/g, "");
  if (!s) return 0;
  const normalized = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  const n = Number(normalized);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
}

export function daysLeftInMonth(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1; // today included
}
