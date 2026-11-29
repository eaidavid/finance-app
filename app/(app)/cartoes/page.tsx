"use client";

import { useState } from "react";
import { Calculator, ChevronLeft, ChevronRight, CreditCard, Plus } from "lucide-react";
import { PurchaseSimulator } from "@/components/simulator";
import { useFinance } from "@/lib/store";
import { addMonths, money, monthLabel, parseMoney, shortDate, today } from "@/lib/format";
import { closingDate, invoiceMonthFor } from "@/lib/invoice";
import { activeInstallments, cardSnapshot } from "@/lib/selectors";
import type { Card } from "@/lib/types";
import { CARD_COLORS } from "@/components/icons";
import { TxRow } from "@/components/tx-row";
import { Button, ConfirmButton, Empty, Field, Group, IconButton, PageHeader, Row, Section, Sheet, cx, inputClass } from "@/components/ui";

export default function Cartoes() {
  const { cards, transactions } = useFinance();
  const [selected, setSelected] = useState(0);
  const [offset, setOffset] = useState(0);
  const [editing, setEditing] = useState<Card | "new" | null>(null);
  const [simulating, setSimulating] = useState(false);

  const card = cards[Math.min(selected, cards.length - 1)];

  return (
    <>
      <PageHeader title="Cartões" action={<span data-tour="novo-cartao" className="rounded-2xl"><IconButton label="Adicionar cartão" onClick={() => setEditing("new")}><Plus size={21} /></IconButton></span>} />

      {!card ? (
        <Empty icon={<CreditCard size={24} />} title="Nenhum cartão cadastrado"
          action={<button type="button" onClick={() => setEditing("new")} className="press rounded-full bg-brand px-5 py-2.5 text-[14px] font-bold text-white">Adicionar cartão</button>} />
      ) : (
        <>
          {/* The carousel lives outside the per-card detail, so changing card never resets its scroll. */}
          <div data-tour="carrossel" className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-5"
            onScroll={(e) => {
              const el = e.currentTarget;
              const first = el.firstElementChild as HTMLElement | null;
              const step = first ? first.offsetWidth + 12 : el.clientWidth;
              const i = Math.min(Math.max(Math.round(el.scrollLeft / step), 0), cards.length - 1);
              if (i !== selected) { setSelected(i); setOffset(0); }
            }}>
            {cards.map((c) => <CardVisual key={c.id} card={c} txs={transactions} />)}
          </div>
          {cards.length > 1 && (
            <div className="mt-3 flex justify-center gap-1.5">
              {cards.map((c, i) => <span key={c.id} className={cx("h-1.5 rounded-full transition-all", i === selected ? "w-4 bg-ink" : "w-1.5 bg-line")} />)}
            </div>
          )}
          <button type="button" data-tour="simular" onClick={() => setSimulating(true)} className="press mt-4 flex w-full items-center gap-3 rounded-[20px] bg-surface p-3.5 text-left">
            <span className="grid h-10 w-10 place-items-center rounded-[13px] bg-brand-soft text-brand"><Calculator size={20} /></span>
            <span className="flex-1"><b className="block text-[15px]">Simular compra</b><span className="text-[13px] text-muted">Veja se cabe antes de parcelar</span></span>
            <ChevronRight size={18} className="text-subtle" />
          </button>
          <CardDetail key={card.id} card={card} offset={offset} setOffset={setOffset} onEdit={() => setEditing(card)} />
        </>
      )}

      <CardSheet card={editing} onClose={() => setEditing(null)} />
      <Sheet open={simulating} onClose={() => setSimulating(false)} title="Simular compra">
        {simulating && card && <PurchaseSimulator initialCard={card.id} onDone={() => setSimulating(false)} />}
      </Sheet>
    </>
  );
}

function CardVisual({ card, txs }: { card: Card; txs: ReturnType<typeof useFinance>["transactions"] }) {
  const snap = cardSnapshot(card, txs);
  const used = card.credit_limit > 0 ? snap.committed / card.credit_limit : 0;
  return (
    <div className="relative h-[200px] w-[calc(100%-28px)] shrink-0 snap-center overflow-hidden rounded-[24px] p-5 text-white shadow-[0_14px_30px_rgba(15,26,20,.22)]"
      style={{ background: CARD_COLORS[card.color] ?? CARD_COLORS.roxo }}>
      <span className="absolute -top-10 -right-10 h-44 w-44 rounded-full bg-white/8" />
      <div className="relative flex justify-between">
        <b className="font-display text-[18px]">{card.name}</b>
        {card.last4 && <span className="text-[13px] text-white/80">•••• {card.last4}</span>}
      </div>
      <p className="relative mt-7 text-[13px] text-white/75">Fatura atual · fecha {shortDate(closingDate(snap.invoiceMonth, card.closing_day))}</p>
      <p className="font-display relative text-[32px] font-bold tracking-tight">{money(snap.total)}</p>
      {card.credit_limit > 0 && (
        <>
          <div className="relative mt-3 h-1.5 rounded-full bg-white/20"><div className="h-full rounded-full bg-white" style={{ width: `${Math.min(used, 1) * 100}%` }} /></div>
          <div className="relative mt-1.5 flex justify-between text-[12px] text-white/80"><span>Disponível {money(snap.available, { cents: false })}</span><span>Limite {money(card.credit_limit, { cents: false })}</span></div>
        </>
      )}
    </div>
  );
}

function CardDetail({ card, offset, setOffset, onEdit }: { card: Card; offset: number; setOffset: (n: number) => void; onEdit: () => void }) {
  const { transactions } = useFinance();
  const open = invoiceMonthFor(today(), card.closing_day);
  const invoice = addMonths(open, offset);
  const snap = cardSnapshot(card, transactions, invoice);
  const next = cardSnapshot(card, transactions, addMonths(open, 1));
  const plans = activeInstallments(transactions, card.id, open);
  const status = offset < 0 ? "Fechada" : offset === 0 ? "Aberta" : "Futura";

  return (
    <>
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        <Stat label="Fecha" value={`dia ${card.closing_day}`} />
        <Stat label="Vence" value={shortDate(snap.due)} />
        <Stat label="Próxima" value={money(next.total, { cents: false })} />
      </div>

      <Section tour="fatura" title={`Fatura de ${monthLabel(invoice, false)}`} action={
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Fatura anterior" onClick={() => setOffset(offset - 1)} className="press grid h-8 w-8 place-items-center rounded-lg bg-surface"><ChevronLeft size={17} /></button>
          <span className="w-16 text-center text-[12px] font-semibold text-muted">{status}</span>
          <button type="button" aria-label="Próxima fatura" onClick={() => setOffset(offset + 1)} className="press grid h-8 w-8 place-items-center rounded-lg bg-surface"><ChevronRight size={17} /></button>
        </div>
      }>
        <Group>
          <Row title="Total da fatura" subtitle={`vence ${shortDate(snap.due)}`} right={<span className="font-display text-[18px] font-bold">{money(snap.total)}</span>} />
          {snap.items.map((t) => <TxRow key={t.id} tx={t} />)}
        </Group>
        {snap.items.length === 0 && <p className="mt-3 px-1 text-[14px] text-muted">Nenhuma compra nesta fatura.</p>}
      </Section>

      {plans.length > 0 && (
        <Section title="Parcelados">
          <Group>
            {plans.map(({ current, total, each }) => (
              <Row key={current.installment_group} title={current.description}
                subtitle={`Parcela ${current.installment_number} de ${total}`}
                right={<span className="text-[15px] font-semibold">{money(each)}</span>} />
            ))}
          </Group>
        </Section>
      )}

      <button type="button" onClick={onEdit} className="press mt-6 w-full rounded-2xl bg-surface py-3.5 text-[15px] font-semibold text-muted">Editar cartão</button>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[18px] bg-surface px-2 py-3 text-center">
      <p className="text-[12px] text-muted">{label}</p>
      <p className="font-display text-[16px] font-bold">{value}</p>
    </div>
  );
}

const BANKS = ["Nubank", "Itaú", "Inter", "C6", "Bradesco", "Santander", "Caixa", "BB"];
const BANK_COLOR: Record<string, string> = { Nubank: "roxo", Inter: "laranja", C6: "preto", Itaú: "laranja", Bradesco: "vermelho", Santander: "vermelho", Caixa: "azul", BB: "azul" };

function CardSheet({ card, onClose }: { card: Card | "new" | null; onClose: () => void }) {
  return (
    <Sheet open={card !== null} onClose={onClose} title={card === "new" ? "Novo cartão" : "Editar cartão"}>
      {card !== null && <CardForm key={card === "new" ? "new" : card.id} card={card === "new" ? null : card} onDone={onClose} />}
    </Sheet>
  );
}

function CardForm({ card, onDone }: { card: Card | null; onDone: () => void }) {
  const { saveCard, deleteCard } = useFinance();
  const [name, setName] = useState(card?.name ?? "");
  const [last4, setLast4] = useState(card?.last4 ?? "");
  const [limit, setLimit] = useState(card ? String(card.credit_limit) : "");
  const [closing, setClosing] = useState(card ? String(card.closing_day) : "");
  const [due, setDue] = useState(card ? String(card.due_day) : "");
  const [color, setColor] = useState(card?.color ?? "roxo");
  const [busy, setBusy] = useState(false);
  const valid = name.trim() && Number(closing) >= 1 && Number(closing) <= 31 && Number(due) >= 1 && Number(due) <= 31;

  async function save() {
    if (!valid) return;
    setBusy(true);
    try { await saveCard({ id: card?.id, name: name.trim(), last4: last4 || null, credit_limit: parseMoney(limit), closing_day: Number(closing), due_day: Number(due), color }); onDone(); }
    catch { setBusy(false); }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {BANKS.map((b) => (
          <button key={b} type="button" onClick={() => { setName(b); setColor(BANK_COLOR[b] ?? color); }}
            className={cx("press shrink-0 rounded-full border px-3.5 py-2 text-[13.5px] font-semibold", name === b ? "border-ink bg-ink text-white" : "border-line bg-surface")}>{b}</button>
        ))}
      </div>
      <Field label="Nome do cartão"><input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Ex.: Nubank" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha no dia"><input inputMode="numeric" value={closing} onChange={(e) => setClosing(e.target.value.replace(/\D/g, "").slice(0, 2))} className={inputClass} placeholder="3" /></Field>
        <Field label="Vence no dia"><input inputMode="numeric" value={due} onChange={(e) => setDue(e.target.value.replace(/\D/g, "").slice(0, 2))} className={inputClass} placeholder="10" /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Limite (R$)"><input inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value)} className={inputClass} placeholder="5000" /></Field>
        <Field label="Final"><input inputMode="numeric" value={last4} onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))} className={inputClass} placeholder="4821" /></Field>
      </div>
      <div className="flex gap-2.5">
        {Object.entries(CARD_COLORS).map(([k, bg]) => (
          <button key={k} type="button" aria-label={`Cor ${k}`} onClick={() => setColor(k)}
            className={cx("press h-10 w-10 rounded-full ring-offset-2 ring-offset-bg", color === k && "ring-2 ring-ink")} style={{ background: bg }} />
        ))}
      </div>
      <Button onClick={save} disabled={!valid || busy}>Salvar cartão</Button>
      {card && <ConfirmButton onConfirm={async () => { await deleteCard(card.id); onDone(); }}>Excluir cartão e compras</ConfirmButton>}
    </div>
  );
}
