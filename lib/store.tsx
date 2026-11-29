"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createClient } from "./supabase/client";
import { addMonths, monthKey, setMasked, today } from "./format";
import { invoiceMonthFor, splitInstallments } from "./invoice";
import type { Account, Budget, Card, Category, Goal, Method, Profile, Recurring, Transaction } from "./types";

type NewTx = {
  type: "expense" | "income";
  amount: number;
  description: string;
  category_id: number | null;
  date: string;
  method: Method;
  card_id?: number | null;
  installments?: number;
  recurring_id?: number | null;
};

type State = {
  loading: boolean;
  email: string;
  profile: Profile | null;
  categories: Category[];
  accounts: Account[];
  cards: Card[];
  recurrings: Recurring[];
  budgets: Budget[];
  goals: Goal[];
  transactions: Transaction[];
};

type TxPatch = Partial<Pick<Transaction, "amount" | "description" | "category_id" | "date" | "method" | "split_name" | "split_amount" | "split_settled">>;

type Store = State & {
  toast: ToastState;
  hidden: boolean;
  setHidden: (v: boolean) => void;
  notify: (message: string) => void;
  removeTransaction: (id: number) => void;
  reload: () => Promise<void>;
  updateTransaction: (id: number, patch: TxPatch) => Promise<void>;
  saveCategory: (c: Omit<Category, "id" | "position"> & { id?: number }) => Promise<void>;
  deleteCategory: (id: number) => Promise<void>;
  addTransaction: (tx: NewTx) => Promise<void>;
  deleteTransaction: (id: number) => Promise<void>;
  saveCard: (card: Omit<Card, "id"> & { id?: number }) => Promise<void>;
  deleteCard: (id: number) => Promise<void>;
  saveRecurring: (r: Omit<Recurring, "id" | "active"> & { id?: number; active?: boolean }) => Promise<void>;
  deleteRecurring: (id: number) => Promise<void>;
  setBudget: (categoryId: number, amount: number) => Promise<void>;
  saveGoal: (g: Omit<Goal, "id"> & { id?: number }) => Promise<void>;
  deleteGoal: (id: number) => Promise<void>;
  updateProfile: (p: Partial<Profile>) => Promise<void>;
  signOut: () => Promise<void>;
  categoryById: (id: number | null) => Category | undefined;
};

const empty: State = {
  loading: true, email: "", profile: null, categories: [], accounts: [], cards: [], recurrings: [], budgets: [], goals: [], transactions: [],
};

export type ToastState = { message: string; action?: { label: string; run: () => void } } | null;

const PAYDAY_DAY: Record<string, number> = { "1": 1, "5util": 5, "15": 15, "20": 20 };

const FinanceContext = createContext<Store | null>(null);

// Window of transactions kept in memory: a year back and everything still to come
// (future installments), so every tab renders instantly without another request.
function windowStart() {
  return addMonths(monthKey(new Date()), -12);
}

export function FinanceProvider({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [state, setState] = useState<State>(empty);
  const [toast, setToast] = useState<ToastState>(null);
  const [hidden, setHiddenState] = useState(() => { try { return localStorage.getItem("grana_hidden") === "1"; } catch { return false; } });
  setMasked(hidden);
  const setHidden = useCallback((v: boolean) => { setHiddenState(v); try { localStorage.setItem("grana_hidden", v ? "1" : "0"); } catch {} }, []);
  const showToast = useCallback((next: NonNullable<ToastState>, ms: number) => {
    setToast(next);
    window.setTimeout(() => setToast((t) => (t === next ? null : t)), ms);
  }, []);
  const notify = useCallback((message: string) => showToast({ message }, 3200), [showToast]);

  const reload = useCallback(async () => {
    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) return;
    const [profile, categories, accounts, cards, recurrings, budgets, goals, transactions] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase.from("categories").select("*").order("position"),
      supabase.from("accounts").select("*").order("id"),
      supabase.from("cards").select("*").order("id"),
      supabase.from("recurrings").select("*").order("day"),
      supabase.from("budgets").select("*"),
      supabase.from("goals").select("*").order("id"),
      supabase.from("transactions").select("*").gte("date", windowStart()).order("date", { ascending: false }).order("id", { ascending: false }),
    ]);
    setState({
      loading: false,
      email: user.email ?? "",
      profile: (profile.data as Profile) ?? null,
      categories: num(categories.data),
      accounts: num(accounts.data),
      cards: num(cards.data),
      recurrings: num(recurrings.data),
      budgets: num(budgets.data),
      goals: num(goals.data),
      transactions: num(transactions.data),
    });
  }, [supabase]);

  useEffect(() => {
    // Loading data from the browser client after mount is the point of this provider.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
  }, [reload]);

  const addTransaction = useCallback(async (tx: NewTx) => {
    const base = {
      type: tx.type, description: tx.description.trim(), category_id: tx.category_id, method: tx.method,
      account_id: state.accounts[0]?.id ?? null, recurring_id: tx.recurring_id ?? null,
    };
    let rows: Record<string, unknown>[];
    if (tx.method === "credito" && tx.card_id) {
      const card = state.cards.find((c) => c.id === tx.card_id)!;
      const n = Math.max(1, tx.installments ?? 1);
      const parts = splitInstallments(tx.amount, n);
      const group = n > 1 ? crypto.randomUUID() : null;
      const firstInvoice = invoiceMonthFor(tx.date, card.closing_day);
      rows = parts.map((amount, i) => ({
        ...base, amount, card_id: card.id,
        date: addMonths(tx.date, i),
        invoice_month: addMonths(firstInvoice, i),
        installment_group: group, installment_number: n > 1 ? i + 1 : null, installments_total: n > 1 ? n : null,
      }));
    } else {
      rows = [{ ...base, amount: tx.amount, date: tx.date, card_id: null, invoice_month: null }];
    }
    const { data, error } = await supabase.from("transactions").insert(rows).select();
    if (error) throw error;
    setState((s) => ({ ...s, transactions: sortTx([...num<Transaction>(data), ...s.transactions]) }));
  }, [supabase, state.accounts, state.cards]);

  // Deleting is instant with a 5s "Desfazer": the row leaves the screen now and the
  // database delete only runs when the toast expires (or the app goes to background).
  const pending = useRef(new Map<string, { timer: number; commit: () => Promise<void> }>());
  const removeTransaction = useCallback((id: number) => {
    const tx = state.transactions.find((t) => t.id === id);
    if (!tx) return;
    const group = tx.installment_group;
    const match = (t: Transaction) => (group ? t.installment_group === group : t.id === id);
    const removed = state.transactions.filter(match);
    const key = group ?? String(id);
    const restore = () => setState((s) => ({ ...s, transactions: sortTx([...removed, ...s.transactions.filter((t) => !match(t))]) }));
    setState((s) => ({ ...s, transactions: s.transactions.filter((t) => !match(t)) }));
    const commit = async () => {
      if (!pending.current.delete(key)) return;
      const q = group ? supabase.from("transactions").delete().eq("installment_group", group) : supabase.from("transactions").delete().eq("id", id);
      const { error } = await q;
      if (error) { restore(); notify("Não deu para apagar. Confira a internet."); }
    };
    const timer = window.setTimeout(commit, 5000);
    pending.current.set(key, { timer, commit });
    showToast({
      message: removed.length > 1 ? `${removed.length} parcelas apagadas` : "Lançamento apagado",
      action: { label: "Desfazer", run: () => { window.clearTimeout(timer); pending.current.delete(key); restore(); setToast(null); } },
    }, 5000);
  }, [supabase, state.transactions, notify, showToast]);

  useEffect(() => {
    const flush = () => { if (document.visibilityState === "hidden") for (const p of [...pending.current.values()]) { window.clearTimeout(p.timer); p.commit(); } };
    document.addEventListener("visibilitychange", flush);
    return () => document.removeEventListener("visibilitychange", flush);
  }, []);

  const updateTransaction = useCallback(async (id: number, patch: TxPatch) => {
    const tx = state.transactions.find((t) => t.id === id);
    if (!tx) return;
    // Description and category describe the purchase, so they follow every installment.
    const shared: TxPatch = {};
    if (patch.description !== undefined) shared.description = patch.description;
    if (patch.category_id !== undefined) shared.category_id = patch.category_id;
    const own: TxPatch = { ...patch };
    if (tx.installment_group) { delete own.date; delete own.method; }
    const { error } = await supabase.from("transactions").update(own).eq("id", id);
    if (error) throw error;
    if (tx.installment_group && Object.keys(shared).length) {
      const res = await supabase.from("transactions").update(shared).eq("installment_group", tx.installment_group);
      if (res.error) throw res.error;
    }
    setState((s) => ({
      ...s,
      transactions: sortTx(s.transactions.map((t) =>
        t.id === id ? { ...t, ...own } : tx.installment_group && t.installment_group === tx.installment_group ? { ...t, ...shared } : t)),
    }));
  }, [supabase, state.transactions]);

  const deleteTransaction = useCallback(async (id: number) => {
    const tx = state.transactions.find((t) => t.id === id);
    const query = tx?.installment_group
      ? supabase.from("transactions").delete().eq("installment_group", tx.installment_group)
      : supabase.from("transactions").delete().eq("id", id);
    const { error } = await query;
    if (error) throw error;
    setState((s) => ({
      ...s,
      transactions: s.transactions.filter((t) => (tx?.installment_group ? t.installment_group !== tx.installment_group : t.id !== id)),
    }));
  }, [supabase, state.transactions]);

  const upsert = useCallback(async <T extends { id: number }>(table: string, key: keyof State, row: Partial<T> & { id?: number }) => {
    const { id, ...rest } = row;
    const fields = rest as Record<string, unknown>;
    const res = id
      ? await supabase.from(table).update(fields).eq("id", id).select().single()
      : await supabase.from(table).insert(fields).select().single();
    if (res.error) throw res.error;
    const saved = num<T>([res.data])[0];
    setState((s) => {
      const list = s[key] as unknown as T[];
      return { ...s, [key]: id ? list.map((x) => (x.id === id ? saved : x)) : [...list, saved] };
    });
  }, [supabase]);

  const remove = useCallback(async (table: string, key: keyof State, id: number) => {
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) throw error;
    setState((s) => ({ ...s, [key]: (s[key] as unknown as { id: number }[]).filter((x) => x.id !== id) }));
  }, [supabase]);

  const setBudget = useCallback(async (categoryId: number, amount: number) => {
    if (amount <= 0) {
      const existing = state.budgets.find((b) => b.category_id === categoryId);
      if (existing) await remove("budgets", "budgets", existing.id);
      return;
    }
    const { data, error } = await supabase.from("budgets")
      .upsert({ category_id: categoryId, amount }, { onConflict: "user_id,category_id" }).select().single();
    if (error) throw error;
    const saved = num<Budget>([data])[0];
    setState((s) => ({ ...s, budgets: [...s.budgets.filter((b) => b.category_id !== categoryId), saved] }));
  }, [supabase, state.budgets, remove]);

  // The salary set in the profile lives as a fixed income, so "Pode gastar" counts it
  // without the user registering it twice. Matched by name, created when missing.
  const syncSalary = useCallback(async (profile: Profile, recurrings: Recurring[], categories: Category[]) => {
    if (!(profile.salary > 0)) return;
    const name = profile.income_type === "pj" ? "Pró-labore" : "Salário";
    const day = PAYDAY_DAY[profile.payday] ?? 5;
    const current = recurrings.find((r) => r.type === "income" && (r.description === "Salário" || r.description === "Pró-labore"));
    if (current && current.amount === profile.salary && current.day === day && current.description === name) return;
    if (!current && recurrings.some((r) => r.type === "income" && r.active)) return;
    const category = categories.find((c) => c.kind === "income" && /sal|pró|pro-?labore/i.test(c.name)) ?? categories.find((c) => c.kind === "income");
    const row = { description: name, type: "income", amount: profile.salary, day, method: "pix", category_id: current?.category_id ?? category?.id ?? null, active: current?.active ?? true };
    const q = current ? supabase.from("recurrings").update(row).eq("id", current.id) : supabase.from("recurrings").insert(row);
    const { data, error } = await q.select().single();
    if (error) return;
    const saved = num<Recurring>([data])[0];
    setState((s) => ({ ...s, recurrings: [...s.recurrings.filter((r) => r.id !== saved.id), saved].sort((x, y) => x.day - y.day) }));
  }, [supabase]);

  const synced = useRef(false);
  useEffect(() => {
    if (state.loading || !state.profile?.onboarded || synced.current) return;
    synced.current = true;
    syncSalary(state.profile, state.recurrings, state.categories);
  }, [state.loading, state.profile, state.recurrings, state.categories, syncSalary]);

  const updateProfile = useCallback(async (p: Partial<Profile>) => {
    if (!state.profile) return;
    const { error } = await supabase.from("profiles").update(p).eq("id", state.profile.id);
    if (error) throw error;
    const next = { ...state.profile, ...p };
    setState((s) => ({ ...s, profile: s.profile ? { ...s.profile, ...p } : s.profile }));
    if ("salary" in p || "payday" in p || "income_type" in p) await syncSalary(next, state.recurrings, state.categories);
  }, [supabase, state.profile, state.recurrings, state.categories, syncSalary]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    window.location.replace(new URL("/entrar", window.location.href));
  }, [supabase]);

  // Every write reports a failure on screen instead of failing silently.
  const guard = <A extends unknown[]>(fn: (...a: A) => Promise<void>) => async (...a: A) => {
    try { await fn(...a); } catch (e) { notify("Não deu para salvar. Confira a internet e tente de novo."); throw e; }
  };

  const value: Store = {
    ...state,
    toast,
    hidden,
    setHidden,
    notify,
    removeTransaction,
    reload,
    addTransaction: guard(addTransaction),
    updateTransaction: guard(updateTransaction),
    deleteTransaction: guard(deleteTransaction),
    saveCategory: guard((c) => upsert<Category>("categories", "categories", { ...c, position: state.categories.length + 1 })),
    deleteCategory: guard(async (id) => {
      await remove("categories", "categories", id);
      setState((s) => ({ ...s, transactions: s.transactions.map((t) => (t.category_id === id ? { ...t, category_id: null } : t)), budgets: s.budgets.filter((b) => b.category_id !== id) }));
    }),
    saveCard: guard((c) => upsert<Card>("cards", "cards", c)),
    deleteCard: guard(async (id) => { await remove("cards", "cards", id); setState((s) => ({ ...s, transactions: s.transactions.filter((t) => t.card_id !== id) })); }),
    saveRecurring: guard((r) => upsert<Recurring>("recurrings", "recurrings", r)),
    deleteRecurring: guard((id) => remove("recurrings", "recurrings", id)),
    setBudget: guard(setBudget),
    saveGoal: guard((g) => upsert<Goal>("goals", "goals", g)),
    deleteGoal: guard((id) => remove("goals", "goals", id)),
    updateProfile: guard(updateProfile),
    signOut,
    categoryById: (id) => state.categories.find((c) => c.id === id),
  };

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used inside FinanceProvider");
  return ctx;
}

// Postgres numeric columns arrive as strings; convert the money fields once here.
const NUMERIC = ["tax_pct", "split_amount", "amount", "salary", "credit_limit", "initial_balance", "target", "saved"];
function num<T>(rows: unknown): T[] {
  return ((rows as Record<string, unknown>[] | null) ?? []).map((r) => {
    const out: Record<string, unknown> = { ...r };
    for (const k of NUMERIC) if (k in out && out[k] !== null) out[k] = Number(out[k]);
    return out as T;
  });
}

function sortTx(list: Transaction[]) {
  return [...list].sort((a, b) => (a.date === b.date ? b.id - a.id : a.date < b.date ? 1 : -1));
}

export { today };
