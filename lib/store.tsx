"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { createClient } from "./supabase/client";
import { addMonths, monthKey, today } from "./format";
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

type Store = State & {
  reload: () => Promise<void>;
  addTransaction: (tx: NewTx) => Promise<void>;
  deleteTransaction: (id: number) => Promise<void>;
  saveCard: (card: Omit<Card, "id"> & { id?: number }) => Promise<void>;
  deleteCard: (id: number) => Promise<void>;
  saveRecurring: (r: Omit<Recurring, "id" | "active"> & { id?: number }) => Promise<void>;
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

const FinanceContext = createContext<Store | null>(null);

// Window of transactions kept in memory: a year back and everything still to come
// (future installments), so every tab renders instantly without another request.
function windowStart() {
  return addMonths(monthKey(new Date()), -12);
}

export function FinanceProvider({ children }: { children: ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [state, setState] = useState<State>(empty);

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

  const updateProfile = useCallback(async (p: Partial<Profile>) => {
    if (!state.profile) return;
    const { error } = await supabase.from("profiles").update(p).eq("id", state.profile.id);
    if (error) throw error;
    setState((s) => ({ ...s, profile: s.profile ? { ...s.profile, ...p } : s.profile }));
  }, [supabase, state.profile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    window.location.replace(new URL("/entrar", window.location.href));
  }, [supabase]);

  const value: Store = {
    ...state,
    reload,
    addTransaction,
    deleteTransaction,
    saveCard: (c) => upsert<Card>("cards", "cards", c),
    deleteCard: (id) => remove("cards", "cards", id),
    saveRecurring: (r) => upsert<Recurring>("recurrings", "recurrings", r),
    deleteRecurring: (id) => remove("recurrings", "recurrings", id),
    setBudget,
    saveGoal: (g) => upsert<Goal>("goals", "goals", g),
    deleteGoal: (id) => remove("goals", "goals", id),
    updateProfile,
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
const NUMERIC = ["amount", "salary", "credit_limit", "initial_balance", "target", "saved"];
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
