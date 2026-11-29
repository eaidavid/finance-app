"use client";

import { useState } from "react";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { useFinance } from "@/lib/store";
import { addMonths, money, monthLabel, parseMoney, today } from "@/lib/format";
import { invoiceMonthFor, splitInstallments } from "@/lib/invoice";
import { cardSnapshot, dailyAllowance, spendable } from "@/lib/selectors";
import { Button, Chip, Field, cx, inputClass } from "./ui";

/** "What if I buy this in Nx?" — effect on the daily limit, card limit and next invoices. */
export function PurchaseSimulator({ onDone, initialCard }: { onDone: () => void; initialCard?: number }) {
  const { cards, transactions, recurrings, profile, addTransaction, categories } = useFinance();
  const [value, setValue] = useState("");
  const [n, setN] = useState(1);
  const [cardId, setCardId] = useState(initialCard ?? cards[0]?.id ?? 0);
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const card = cards.find((c) => c.id === cardId) ?? cards[0];
  const amount = parseMoney(value);
  if (!card) return <p className="pb-2 text-[15px] text-muted">Cadastre um cartão para simular.</p>;

  const parts = amount > 0 ? splitInstallments(amount, n) : [];
  const each = parts[0] ?? 0;
  const free = spendable(recurrings, transactions, cards, profile).free;
  const before = dailyAllowance(free, transactions).perDay;
  const after = dailyAllowance(free - each, transactions).perDay;
  const snap = cardSnapshot(card, transactions);
  const availAfter = card.credit_limit - snap.committed - amount;
  const first = invoiceMonthFor(today(), card.closing_day);
  const months = Array.from({ length: Math.min(Math.max(n, 3), 6) }, (_, i) => {
    const m = addMonths(first, i);
    const now = cardSnapshot(card, transactions, m).total;
    return { m, now, next: now + (parts[i] ?? 0) };
  });
  const top = Math.max(...months.map((x) => x.next), 1);

  const verdict = amount <= 0 ? null
    : free - each < 0 ? { tone: "bad", text: "Não cabe: seu mês fica no vermelho" }
    : card.credit_limit > 0 && availAfter < 0 ? { tone: "bad", text: "Passa do limite do cartão" }
    : after < before * 0.6 ? { tone: "warn", text: "Cabe, mas aperta o limite por dia" }
    : { tone: "ok", text: "Cabe no seu mês" };

  async function launch() {
    setBusy(true);
    try {
      const cat = categories.find((c) => c.kind === "expense" && /compras/i.test(c.name)) ?? categories.find((c) => c.kind === "expense");
      await addTransaction({ type: "expense", amount, description: description.trim() || "Compra parcelada", category_id: cat?.id ?? null, date: today(), method: "credito", card_id: card.id, installments: n });
      onDone();
    } catch { setBusy(false); }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[1fr_auto] items-end gap-3">
        <Field label="Valor da compra (R$)"><input inputMode="decimal" autoFocus value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} placeholder="1.200" /></Field>
        <div className="flex items-center gap-1 rounded-full bg-surface p-1">
          <button type="button" aria-label="Menos parcelas" onClick={() => setN((x) => Math.max(1, x - 1))} className="press grid h-10 w-10 place-items-center rounded-full bg-soft"><Minus size={16} /></button>
          <span className="w-10 text-center text-[15px] font-bold">{n}x</span>
          <button type="button" aria-label="Mais parcelas" onClick={() => setN((x) => Math.min(24, x + 1))} className="press grid h-10 w-10 place-items-center rounded-full bg-soft"><Plus size={16} /></button>
        </div>
      </div>
      {cards.length > 1 && <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">{cards.map((c) => <Chip key={c.id} active={c.id === card.id} onClick={() => setCardId(c.id)}>{c.name}</Chip>)}</div>}

      {amount > 0 && (
        <>
          <div className={cx("rounded-[20px] p-4 text-center", verdict?.tone === "ok" ? "bg-brand-soft text-brand" : verdict?.tone === "warn" ? "bg-[#FFF4DB] text-[#B7700B]" : "bg-[#FDECE8] text-negative")}>
            <p className="font-display text-[26px] font-bold">{n}x de {money(each)}</p>
            <p className="text-[14px] font-semibold">{verdict?.text}</p>
          </div>

          <div className="grid gap-2">
            <Compare label="Limite por dia" from={before} to={after} />
            {card.credit_limit > 0 && <Compare label={`Disponível no ${card.name}`} from={snap.available} to={availAfter} />}
          </div>

          <div className="rounded-[20px] bg-surface p-4">
            <p className="mb-3 text-[13px] font-semibold text-muted">Próximas faturas</p>
            <div className="flex flex-col gap-2.5">
              {months.map(({ m, now, next }) => (
                <div key={m} className="grid grid-cols-[64px_1fr_92px] items-center gap-3 text-[13px]">
                  <span className="font-semibold capitalize">{monthLabel(m, false).slice(0, 3)}</span>
                  <div className="relative h-2.5 overflow-hidden rounded-full bg-soft">
                    <div className="absolute inset-y-0 left-0 rounded-full bg-[#F2C14E] keep" style={{ width: `${(next / top) * 100}%` }} />
                    <div className="absolute inset-y-0 left-0 rounded-full bg-brand/70" style={{ width: `${(now / top) * 100}%` }} />
                  </div>
                  <span className="text-right font-semibold">{money(next, { cents: false })}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-center gap-3 text-[12px] text-muted"><span className="h-2 w-2 rounded-full bg-brand/70" />já tem <span className="keep h-2 w-2 rounded-full bg-[#F2C14E]" />com a compra</p>
          </div>

          <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="O que é? (opcional)" maxLength={60} className={inputClass} />
          <Button disabled={busy} onClick={launch}>{busy ? "Lançando..." : "Comprei, lançar"}</Button>
        </>
      )}
    </div>
  );
}

function Compare({ label, from, to }: { label: string; from: number; to: number }) {
  return (
    <div className="flex items-center justify-between rounded-[18px] bg-surface px-4 py-3">
      <span className="text-[14px] text-muted">{label}</span>
      <span className="flex items-center gap-2 text-[15px] font-semibold">
        <span className="text-subtle line-through decoration-1">{money(from, { cents: false })}</span>
        <ArrowRight size={15} className="text-subtle" />
        <span className={cx(to < 0 && "text-negative")}>{money(to, { cents: false })}</span>
      </span>
    </div>
  );
}
