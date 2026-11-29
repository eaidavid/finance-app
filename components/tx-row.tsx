"use client";

import { useState } from "react";
import { useFinance } from "@/lib/store";
import { dayLabel, money, parseMoney, shortDate, today } from "@/lib/format";
import { categoriesOf, type Projected } from "@/lib/selectors";
import { METHOD_LABEL, type Method, type Transaction } from "@/lib/types";
import { CategoryIcon } from "./icons";
import { Button, Chip, ConfirmButton, Field, Row, Sheet, cx, inputClass } from "./ui";

const METHODS: Method[] = ["pix", "debito", "credito", "boleto", "dinheiro"];

export function TxRow({ tx, showDate = true }: { tx: Transaction; showDate?: boolean }) {
  const { categoryById, cards } = useFinance();
  const [open, setOpen] = useState(false);
  const cat = categoryById(tx.category_id);
  const card = cards.find((c) => c.id === tx.card_id);
  const income = tx.type === "income";
  const via = card ? card.name : METHOD_LABEL[tx.method];
  const parcel = tx.installments_total ? ` · ${tx.installment_number}/${tx.installments_total}` : "";
  const future = tx.date > today();

  return (
    <>
      <Row
        onClick={() => setOpen(true)}
        left={<CategoryIcon icon={cat?.icon ?? (income ? "in" : "tag")} color={cat?.color ?? "gray"} size={38} />}
        title={tx.description || cat?.name || "Lançamento"}
        subtitle={[showDate ? dayLabel(tx.date) : null, via + parcel, future ? "agendado" : null].filter(Boolean).join(" · ")}
        right={<span className={cx("text-[15px] font-semibold whitespace-nowrap", income && "text-brand", future && "text-muted")}>{income ? "+ " : "− "}{money(tx.amount)}</span>}
      />
      <Sheet open={open} onClose={() => setOpen(false)} title="Editar lançamento">
        {open && <TxForm key={tx.id} tx={tx} onDone={() => setOpen(false)} />}
      </Sheet>
    </>
  );
}

function TxForm({ tx, onDone }: { tx: Transaction; onDone: () => void }) {
  const { categories, updateTransaction, deleteTransaction } = useFinance();
  const kind = tx.type === "income" ? "income" : "expense";
  const [amount, setAmount] = useState(String(tx.amount).replace(".", ","));
  const [description, setDescription] = useState(tx.description);
  const [categoryId, setCategoryId] = useState<number | null>(tx.category_id);
  const [date, setDate] = useState(tx.date);
  const [method, setMethod] = useState<Method>(tx.method);
  const [busy, setBusy] = useState(false);
  const [splitName, setSplitName] = useState(tx.split_name ?? "");
  const [splitAmount, setSplitAmount] = useState(tx.split_amount ? String(tx.split_amount).replace(".", ",") : "");
  const value = parseMoney(amount);
  const owed = Math.min(parseMoney(splitAmount), value);
  const locked = Boolean(tx.installment_group) || tx.method === "credito";

  async function save() {
    if (value <= 0) return;
    setBusy(true);
    try {
      const split = splitName.trim() && owed > 0 ? { split_name: splitName.trim(), split_amount: owed } : { split_name: null, split_amount: null, split_settled: false };
      await updateTransaction(tx.id, { amount: value, description: description.trim(), category_id: categoryId, ...split, ...(locked ? {} : { date, method }) });
      onDone();
    } catch { setBusy(false); }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label={tx.installments_total ? "Valor da parcela (R$)" : "Valor (R$)"}><input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} /></Field>
        <Field label="Data"><input type="date" value={date} disabled={locked} onChange={(e) => e.target.value && setDate(e.target.value)} className={cx(inputClass, locked && "opacity-60")} /></Field>
      </div>
      <Field label="Descrição"><input value={description} maxLength={60} onChange={(e) => setDescription(e.target.value)} className={inputClass} /></Field>
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {categoriesOf(categories, kind).map((c) => (
          <button key={c.id} type="button" onClick={() => setCategoryId(c.id)}
            className={cx("press inline-flex shrink-0 items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-1.5 text-[13.5px] font-semibold", categoryId === c.id ? "border-ink bg-ink text-white" : "border-line bg-surface")}>
            <CategoryIcon icon={c.icon} color={c.color} size={26} /> {c.name}
          </button>
        ))}
      </div>
      {kind === "expense" && !locked && (
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {METHODS.filter((m) => m !== "credito").map((m) => <Chip key={m} active={method === m} onClick={() => setMethod(m)}>{METHOD_LABEL[m]}</Chip>)}
        </div>
      )}
      {kind === "expense" && (
        <div className="rounded-[20px] bg-surface p-3.5">
          <p className="mb-2 text-[13px] font-semibold text-muted">Dividir com alguém {tx.split_settled && "· acertado"}</p>
          <div className="grid grid-cols-[1fr_120px] gap-2">
            <input value={splitName} maxLength={40} onChange={(e) => setSplitName(e.target.value)} placeholder="Nome" className={inputClass} />
            <input inputMode="decimal" value={splitAmount} onChange={(e) => setSplitAmount(e.target.value)} placeholder="Deve R$" className={inputClass} />
          </div>
          {splitName.trim() && (
            <div className="mt-2 flex gap-2">
              <Chip active={owed === Math.round((value / 2) * 100) / 100} onClick={() => setSplitAmount(String(Math.round((value / 2) * 100) / 100).replace(".", ","))}>Metade</Chip>
              <Chip active={owed === value} onClick={() => setSplitAmount(String(value).replace(".", ","))}>Tudo</Chip>
            </div>
          )}
        </div>
      )}
      {locked && <p className="px-1 text-[13px] text-muted">Compras no cartão mantêm a data e a fatura. Para mudar, apague e lance de novo.</p>}
      <Button disabled={busy || value <= 0} onClick={save}>Salvar alterações</Button>
      <ConfirmButton onConfirm={async () => { await deleteTransaction(tx.id); onDone(); }}>
        {tx.installment_group ? "Apagar todas as parcelas" : "Apagar lançamento"}
      </ConfirmButton>
    </div>
  );
}

/** A fixed bill or income expected in a month and not registered yet. */
export function ProjectedRow({ item }: { item: Projected }) {
  const { categoryById, addTransaction } = useFinance();
  const [busy, setBusy] = useState(false);
  const r = item.recurring;
  const cat = categoryById(r.category_id);
  const income = r.type === "income";
  const actionable = item.date.slice(0, 7) <= today().slice(0, 7);

  return (
    <Row
      left={<span className="opacity-70"><CategoryIcon icon={cat?.icon ?? "receipt"} color={cat?.color ?? "amber"} size={38} /></span>}
      title={r.description}
      subtitle={<span className={cx(item.overdue && "font-semibold text-negative")}>{item.overdue ? "atrasado" : shortDate(item.date)} · {money(r.amount, { cents: false })}</span>}
      right={actionable ? (
        <button type="button" disabled={busy}
          onClick={async () => {
            setBusy(true);
            try { await addTransaction({ type: r.type, amount: r.amount, description: r.description, category_id: r.category_id, date: item.date > today() ? today() : item.date, method: r.method, recurring_id: r.id }); }
            catch { setBusy(false); }
          }}
          className="press rounded-full bg-brand-soft px-3.5 py-2 text-[13px] font-bold text-brand disabled:opacity-50">
          {income ? "Recebi" : "Paguei"}
        </button>
      ) : <span className={cx("text-[15px] font-semibold text-muted", income && "text-brand/70")}>{income ? "+ " : "− "}{money(r.amount)}</span>}
    />
  );
}
