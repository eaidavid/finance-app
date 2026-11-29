"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import { useFinance } from "@/lib/store";
import { addMonths, dayLabel, money, monthKey, monthLabel, parseMoney } from "@/lib/format";
import { inMonth, projectedRecurrings, type Projected } from "@/lib/selectors";
import { METHOD_LABEL, type Method, type Transaction } from "@/lib/types";
import { CategoryIcon } from "@/components/icons";
import { ProjectedRow, TxRow } from "@/components/tx-row";
import { Button, Chip, Field, Group, IconButton, PageHeader, Sheet, cx, inputClass } from "@/components/ui";

type Kind = "all" | "expense" | "income";
type Filters = { categories: number[]; methods: Method[]; cardId: number | null; min: string; max: string };
const NO_FILTERS: Filters = { categories: [], methods: [], cardId: null, min: "", max: "" };
const METHODS: Method[] = ["pix", "debito", "credito", "boleto", "dinheiro"];

export default function Extrato() {
  const { transactions, recurrings, categoryById } = useFinance();
  const [month, setMonth] = useState(monthKey(new Date()));
  const [kind, setKind] = useState<Kind>("all");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [filtering, setFiltering] = useState(false);

  const activeFilters = filters.categories.length + filters.methods.length + (filters.cardId ? 1 : 0) + (filters.min ? 1 : 0) + (filters.max ? 1 : 0);
  const min = parseMoney(filters.min);
  const max = parseMoney(filters.max);
  const q = query.trim().toLowerCase();

  const list = useMemo(() => transactions.filter((t) => {
    if (!inMonth(t, month)) return false;
    if (kind !== "all" && t.type !== kind) return false;
    if (filters.categories.length && !filters.categories.includes(t.category_id ?? -1)) return false;
    if (filters.methods.length && !filters.methods.includes(t.method)) return false;
    if (filters.cardId && t.card_id !== filters.cardId) return false;
    if (min && t.amount < min) return false;
    if (max && t.amount > max) return false;
    return !q || t.description.toLowerCase().includes(q) || (categoryById(t.category_id)?.name.toLowerCase().includes(q) ?? false);
  }), [transactions, month, kind, filters, min, max, q, categoryById]);

  const projected = useMemo(() => projectedRecurrings(recurrings, transactions, month).filter((p) => {
    const r = p.recurring;
    if (kind !== "all" && r.type !== kind) return false;
    if (filters.categories.length && !filters.categories.includes(r.category_id ?? -1)) return false;
    if (filters.methods.length && !filters.methods.includes(r.method)) return false;
    if (filters.cardId) return false;
    if (min && r.amount < min) return false;
    if (max && r.amount > max) return false;
    return !q || r.description.toLowerCase().includes(q);
  }), [recurrings, transactions, month, kind, filters, min, max, q]);

  const days = useMemo(() => {
    const map = new Map<string, { txs: Transaction[]; projected: Projected[] }>();
    const at = (d: string) => map.get(d) ?? (map.set(d, { txs: [], projected: [] }), map.get(d)!);
    for (const t of list) at(t.date).txs.push(t);
    for (const p of projected) at(p.date).projected.push(p);
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [list, projected]);

  const income = list.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0) + projected.filter((p) => p.recurring.type === "income").reduce((s, p) => s + p.recurring.amount, 0);
  const expense = list.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0) + projected.filter((p) => p.recurring.type === "expense").reduce((s, p) => s + p.recurring.amount, 0);
  const isFuture = month > monthKey(new Date());

  return (
    <>
      <PageHeader title="Extrato" action={
        <span data-tour="filtros" className="rounded-2xl"><IconButton label="Filtros" onClick={() => setFiltering(true)} className="relative">
          <SlidersHorizontal size={20} />
          {activeFilters > 0 && <span className="absolute -top-1 -right-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold text-white">{activeFilters}</span>}
        </IconButton></span>
      } />

      <div data-tour="busca" className="relative mb-3">
        <Search size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-subtle" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar lançamento" className={`${inputClass} pr-11 pl-11`} />
        {query && <button type="button" aria-label="Limpar busca" onClick={() => setQuery("")} className="absolute top-1/2 right-3 -translate-y-1/2 p-1 text-muted"><X size={18} /></button>}
      </div>

      <div data-tour="mes" className="mb-3 flex items-center justify-between rounded-2xl bg-surface px-2 py-2">
        <button type="button" aria-label="Mês anterior" onClick={() => setMonth(addMonths(month, -1))} className="press grid h-9 w-9 place-items-center rounded-xl text-muted"><ChevronLeft size={20} /></button>
        <span className="font-display text-[16px] font-bold">{monthLabel(month)}</span>
        <button type="button" aria-label="Próximo mês" onClick={() => setMonth(addMonths(month, 1))} className="press grid h-9 w-9 place-items-center rounded-xl text-muted"><ChevronRight size={20} /></button>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-[20px] bg-surface px-4 py-3"><p className="text-[12px] text-muted">{isFuture ? "Entradas previstas" : "Entradas"}</p><p className="font-display text-[18px] font-bold text-brand">{money(income)}</p></div>
        <div className="rounded-[20px] bg-surface px-4 py-3"><p className="text-[12px] text-muted">{isFuture ? "Saídas previstas" : "Saídas"}</p><p className="font-display text-[18px] font-bold">{money(expense)}</p></div>
      </div>

      <div className="no-scrollbar -mx-5 mt-3 flex gap-2 overflow-x-auto px-5">
        {([["all", "Tudo"], ["expense", "Despesas"], ["income", "Receitas"]] as const).map(([v, l]) => <Chip key={v} active={kind === v} onClick={() => setKind(v)}>{l}</Chip>)}
        {activeFilters > 0 && <Chip onClick={() => setFilters(NO_FILTERS)}><X size={14} /> Limpar filtros</Chip>}
      </div>

      {days.length === 0 && (
        <Group className="mt-5 px-5 py-8 text-center"><p className="text-[15px] font-semibold">{q || activeFilters ? "Nada encontrado com esses filtros" : "Nenhum lançamento neste mês"}</p></Group>
      )}

      {days.map(([date, items]) => {
        const total = items.txs.reduce((sum, t) => sum + (t.type === "income" ? t.amount : t.type === "expense" ? -t.amount : 0), 0);
        return (
          <section key={date} data-tour={date === days[0][0] ? "lista" : undefined} className="mt-5">
            <div className="mb-2 flex justify-between px-1 text-[14px] font-semibold">
              <span className="text-muted">{dayLabel(date)}</span>
              {items.txs.length > 0 && <span className="text-subtle">{total >= 0 ? "+ " : "− "}{money(Math.abs(total))}</span>}
            </div>
            <Group>
              {items.txs.map((t) => <TxRow key={t.id} tx={t} showDate={false} />)}
              {items.projected.map((p) => <ProjectedRow key={p.recurring.id} item={p} />)}
            </Group>
          </section>
        );
      })}

      <Sheet open={filtering} onClose={() => setFiltering(false)} title="Filtros">
        {filtering && <FilterForm initial={filters} onApply={(f) => { setFilters(f); setFiltering(false); }} />}
      </Sheet>
    </>
  );
}

function FilterForm({ initial, onApply }: { initial: Filters; onApply: (f: Filters) => void }) {
  const { categories, cards } = useFinance();
  const [f, setF] = useState<Filters>(initial);
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="mb-2 px-1 text-[13px] font-semibold text-muted">Categorias</p>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button key={c.id} type="button" onClick={() => setF({ ...f, categories: toggle(f.categories, c.id) })}
              className={cx("press inline-flex items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-1.5 text-[13.5px] font-semibold", f.categories.includes(c.id) ? "border-ink bg-ink text-white" : "border-line bg-surface")}>
              <CategoryIcon icon={c.icon} color={c.color} size={24} /> {c.name}
            </button>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 px-1 text-[13px] font-semibold text-muted">Forma de pagamento</p>
        <div className="flex flex-wrap gap-2">{METHODS.map((m) => <Chip key={m} active={f.methods.includes(m)} onClick={() => setF({ ...f, methods: toggle(f.methods, m) })}>{METHOD_LABEL[m]}</Chip>)}</div>
      </div>
      {cards.length > 0 && (
        <div>
          <p className="mb-2 px-1 text-[13px] font-semibold text-muted">Cartão</p>
          <div className="flex flex-wrap gap-2">{cards.map((c) => <Chip key={c.id} active={f.cardId === c.id} onClick={() => setF({ ...f, cardId: f.cardId === c.id ? null : c.id })}>{c.name}</Chip>)}</div>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Field label="Valor mínimo (R$)"><input inputMode="decimal" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value })} className={inputClass} placeholder="0" /></Field>
        <Field label="Valor máximo (R$)"><input inputMode="decimal" value={f.max} onChange={(e) => setF({ ...f, max: e.target.value })} className={inputClass} placeholder="sem limite" /></Field>
      </div>
      <Button onClick={() => onApply(f)}>Aplicar filtros</Button>
      <Button variant="ghost" onClick={() => onApply(NO_FILTERS)}>Limpar tudo</Button>
    </div>
  );
}
