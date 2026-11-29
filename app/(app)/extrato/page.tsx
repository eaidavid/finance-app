"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useFinance } from "@/lib/store";
import { addMonths, dayLabel, money, monthKey, monthLabel } from "@/lib/format";
import { inMonth, monthSummary } from "@/lib/selectors";
import { TxRow } from "@/components/tx-row";
import { Chip, Group, IconButton, PageHeader, inputClass } from "@/components/ui";

type Filter = "all" | "expense" | "income" | "credito";

export default function Extrato() {
  const { transactions, categoryById } = useFinance();
  const [month, setMonth] = useState(monthKey(new Date()));
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);

  const list = useMemo(() => transactions.filter((t) => {
    if (!inMonth(t, month)) return false;
    if (filter === "expense" && t.type !== "expense") return false;
    if (filter === "income" && t.type !== "income") return false;
    if (filter === "credito" && t.method !== "credito") return false;
    if (query) {
      const q = query.toLowerCase();
      return t.description.toLowerCase().includes(q) || (categoryById(t.category_id)?.name.toLowerCase().includes(q) ?? false);
    }
    return true;
  }), [transactions, month, filter, query, categoryById]);

  const days = useMemo(() => {
    const map = new Map<string, typeof list>();
    for (const t of list) map.set(t.date, [...(map.get(t.date) ?? []), t]);
    return [...map.entries()];
  }, [list]);

  const s = monthSummary(transactions, month);
  const isFuture = month > monthKey(new Date());

  return (
    <>
      <PageHeader title="Extrato" action={
        <IconButton label={searching ? "Fechar busca" : "Buscar"} onClick={() => { setSearching((v) => !v); setQuery(""); }}>
          {searching ? <X size={20} /> : <Search size={20} />}
        </IconButton>
      } />

      {searching && <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar lançamento" className={`${inputClass} mb-3`} />}

      <div className="mb-3 flex items-center justify-between rounded-2xl bg-surface px-2 py-2">
        <button type="button" aria-label="Mês anterior" onClick={() => setMonth(addMonths(month, -1))} className="press grid h-9 w-9 place-items-center rounded-xl text-muted"><ChevronLeft size={20} /></button>
        <span className="font-display text-[16px] font-bold">{monthLabel(month)}</span>
        <button type="button" aria-label="Próximo mês" onClick={() => setMonth(addMonths(month, 1))} className="press grid h-9 w-9 place-items-center rounded-xl text-muted"><ChevronRight size={20} /></button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-[20px] bg-surface px-4 py-3"><p className="text-[12px] text-muted">Entradas</p><p className="font-display text-[18px] font-bold text-brand">{money(s.income)}</p></div>
        <div className="rounded-[20px] bg-surface px-4 py-3"><p className="text-[12px] text-muted">Saídas</p><p className="font-display text-[18px] font-bold">{money(s.expense)}</p></div>
      </div>

      <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5">
        {([["all", "Tudo"], ["expense", "Despesas"], ["income", "Receitas"], ["credito", "Crédito"]] as const).map(([v, l]) => (
          <Chip key={v} active={filter === v} onClick={() => setFilter(v)}>{l}</Chip>
        ))}
      </div>

      {days.length === 0 && (
        <Group className="mt-5 px-5 py-8 text-center"><p className="text-[15px] font-semibold">{isFuture ? "Nada lançado para este mês" : "Nenhum lançamento neste mês"}</p></Group>
      )}

      {days.map(([date, items]) => {
        const total = items.reduce((sum, t) => sum + (t.type === "income" ? t.amount : t.type === "expense" ? -t.amount : 0), 0);
        return (
          <section key={date} className="mt-5">
            <div className="mb-2 flex justify-between px-1 text-[14px] font-semibold">
              <span className="text-muted">{dayLabel(date)}</span>
              <span className="text-subtle">{total >= 0 ? "+ " : "− "}{money(Math.abs(total))}</span>
            </div>
            <Group>{items.map((t) => <TxRow key={t.id} tx={t} showDate={false} />)}</Group>
          </section>
        );
      })}
    </>
  );
}
