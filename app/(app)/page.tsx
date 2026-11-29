"use client";

import Link from "next/link";
import { Bell, CreditCard, Target, Wallet } from "lucide-react";
import { useFinance } from "@/lib/store";
import { daysLeftInMonth, firstName, greeting, money, moneyParts, monthKey, monthLabel, shortDate, today } from "@/lib/format";
import { budgetStatus, cardSnapshot, invoicesDueIn, monthSummary, spendable } from "@/lib/selectors";
import { ProjectedRow, TxRow } from "@/components/tx-row";
import { Bar, Group, Row, Section } from "@/components/ui";

export default function Home() {
  const { profile, transactions, budgets, cards, recurrings } = useFinance();
  const month = monthKey(new Date());
  const summary = monthSummary(transactions, month);
  const budget = budgetStatus(transactions, budgets, month);
  const plan = spendable(recurrings, transactions, cards);
  const toPay = plan.pending.filter((p) => p.recurring.type === "expense");
  const toReceive = plan.pending.filter((p) => p.recurring.type === "income");
  const invoices = invoicesDueIn(cards, transactions, month).filter((i) => i.due >= today());
  const days = daysLeftInMonth();
  const recent = transactions.filter((t) => t.date <= today()).slice(0, 5);
  const [big, cents] = moneyParts(plan.free);
  const over = plan.free < 0;
  const planned = summary.income + plan.toReceive;
  const scale = Math.max(planned, summary.expense + plan.toPay, 1);
  const spentW = (summary.expense / scale) * 100;
  const payW = (plan.toPay / scale) * 100;
  const freeW = (Math.max(plan.free, 0) / scale) * 100;
  const spentToday = transactions.filter((t) => t.type === "expense" && t.date === today()).reduce((a, t) => a + t.amount, 0);
  const perDay = Math.max(plan.free + spentToday, 0) / days;
  const todayLeft = perDay - spentToday;
  const todayOver = todayLeft < 0;
  const todayPct = perDay > 0 ? spentToday / perDay : spentToday > 0 ? 1 : 0;
  const card = cards[0];
  const snap = card ? cardSnapshot(card, transactions) : null;

  return (
    <>
      <header className="flex items-center justify-between pt-1 pb-4">
        <div>
          <p className="text-[14px] text-muted">{greeting()}</p>
          <p className="font-display text-[24px] font-bold">{firstName(profile?.name ?? "") || "Olá"}</p>
        </div>
        <div className="flex gap-2.5">
          <Link href="/planejar?aba=fixas" aria-label="Contas a pagar" className="press relative grid h-11 w-11 place-items-center rounded-2xl bg-surface">
            <Bell size={21} />
            {toPay.some((p) => p.overdue) && <span className="absolute top-2.5 right-3 h-2 w-2 rounded-full border-2 border-surface bg-negative" />}
          </Link>
          <Link href="/perfil" aria-label="Perfil" className="press grid h-11 w-11 place-items-center rounded-2xl bg-brand-soft font-bold text-brand">
            {(firstName(profile?.name ?? "")[0] ?? "?").toUpperCase()}
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden rounded-[28px] bg-hero p-5 text-white">
        <span className="pointer-events-none absolute -top-16 -right-14 h-48 w-48 rounded-full bg-[#1F8A63]/25 blur-2xl" />
        <div className="relative flex items-center justify-between">
          <span className="text-[14px] text-white/70">Livre para gastar</span>
          <span className="rounded-full bg-white/12 px-2.5 py-1 text-[12px] font-semibold">
            {days === 1 ? "último dia" : `faltam ${days} dias`}
          </span>
        </div>
        <p className={`font-display relative mt-1 text-[40px] leading-tight font-bold tracking-tight ${over ? "text-[#FF9C8A]" : ""}`}>
          {over && "−"}{big.replace("-", "")}<span className="text-white/45">{cents}</span>
        </p>
        <p className="relative text-[13px] text-white/60">
          {over ? "Os compromissos do mês passaram da renda" : planned > 0 ? `de ${money(planned, { cents: false })} de renda em ${monthLabel(month, false)}` : "Cadastre sua renda em Planejar › Fixas"}
        </p>

        <div className="relative mt-4 flex h-2.5 gap-1 overflow-hidden rounded-full bg-white/10">
          {spentW > 0 && <span className="rounded-full bg-[#F08C7A]" style={{ width: `${spentW}%` }} />}
          {payW > 0 && <span className="rounded-full bg-[#F2C14E]" style={{ width: `${payW}%` }} />}
          {freeW > 0 && <span className="rounded-full bg-[#69BF98]" style={{ width: `${freeW}%` }} />}
        </div>
        <div className="relative mt-2.5 grid grid-cols-3 text-[12px]">
          <Legend color="#F08C7A" label="Gastou" value={summary.expense} />
          <Legend color="#F2C14E" label="A pagar" value={plan.toPay} />
          <Legend color="#69BF98" label="Livre" value={Math.max(plan.free, 0)} />
        </div>

        <div className="relative mt-4 flex items-center gap-3.5 rounded-[20px] bg-white/8 p-3.5">
          <div className="relative grid h-12 w-12 shrink-0 place-items-center">
            <svg width="48" height="48" viewBox="0 0 36 36" className="absolute inset-0" aria-hidden="true">
              <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="4" />
              <circle cx="18" cy="18" r="15" fill="none" stroke={todayOver ? "#FF9C8A" : "#69BF98"} strokeWidth="4" strokeLinecap="round"
                strokeDasharray={`${Math.min(todayPct, 1) * 94.2} 100`} transform="rotate(-90 18 18)" />
            </svg>
            <Wallet size={18} className="text-white/80" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-white/60">{todayOver ? "Passou do limite de hoje" : "Hoje ainda dá pra gastar"}</p>
            <p className="font-display text-[22px] leading-tight font-bold">{money(Math.abs(todayLeft), { cents: false })}</p>
          </div>
          <div className="text-right text-[12px] text-white/60">
            <p>gastou hoje</p>
            <p className="text-[14px] font-semibold text-white">{money(spentToday, { cents: false })}</p>
          </div>
        </div>
      </section>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Link href="/cartoes" className="press rounded-[20px] bg-surface p-3.5">
          <div className="flex items-center justify-between">
            <CreditCard size={20} color="#6741D9" />
            {snap && <span className="text-[12px] text-subtle">vence {shortDate(snap.due)}</span>}
          </div>
          <p className="mt-2.5 truncate text-[13px] text-muted">{card ? `Fatura ${card.name}` : "Cartão de crédito"}</p>
          <p className="font-display text-[19px] font-bold">{snap ? money(snap.total) : "Adicionar"}</p>
          {snap && card.credit_limit > 0 && (
            <>
              <div className="mt-2"><Bar value={snap.committed / card.credit_limit} danger={snap.committed > card.credit_limit} /></div>
              <p className="mt-1.5 text-[12px] text-muted">{money(snap.available, { cents: false })} disponível</p>
            </>
          )}
        </Link>
        <Link href="/planejar" className="press rounded-[20px] bg-surface p-3.5">
          <div className="flex items-center justify-between">
            <Target size={20} color="#0E7C5A" />
            {budget.total > 0 && <span className="text-[12px] text-subtle">{Math.round(budget.pct * 100)}%</span>}
          </div>
          <p className="mt-2.5 text-[13px] text-muted">Orçamento</p>
          {budget.total > 0 ? (
            <>
              <div className="mt-2"><Bar value={budget.pct} danger={budget.pct > 1} /></div>
              <p className="mt-1.5 text-[12px] text-muted">{budget.free >= 0 ? `${money(budget.free, { cents: false })} livres` : `${money(-budget.free, { cents: false })} acima`}</p>
            </>
          ) : (
            <p className="font-display text-[19px] font-bold">Definir</p>
          )}
        </Link>
      </div>

      {(toPay.length > 0 || invoices.length > 0) && (
        <Section title={`Ainda a pagar · ${money(plan.toPay, { cents: false })}`}>
          <Group>
            {invoices.map((inv) => (
              <Link key={inv.card.id} href="/cartoes" className="block">
                <Row left={<span className="grid h-[38px] w-[38px] place-items-center rounded-[12px] bg-[#EFEAFB] text-[#6741D9]"><CreditCard size={19} /></span>}
                  title={`Fatura ${inv.card.name}`} subtitle={`vence ${shortDate(inv.due)}`}
                  right={<span className="text-[15px] font-semibold">{money(inv.total)}</span>} />
              </Link>
            ))}
            {toPay.map((p) => <ProjectedRow key={p.recurring.id} item={p} />)}
          </Group>
        </Section>
      )}

      {toReceive.length > 0 && (
        <Section title="A receber">
          <Group>{toReceive.map((p) => <ProjectedRow key={p.recurring.id} item={p} />)}</Group>
        </Section>
      )}

      <Section title="Últimos lançamentos" action={<Link href="/extrato" className="text-[13px] font-semibold text-brand">Ver tudo</Link>}>
        {recent.length > 0 ? (
          <Group>{recent.map((t) => <TxRow key={t.id} tx={t} />)}</Group>
        ) : (
          <Group className="px-5 py-6 text-center"><p className="text-[15px] font-semibold">Nenhum lançamento ainda</p><p className="mt-1 text-[14px] text-muted">Toque no + para lançar o primeiro gasto.</p></Group>
        )}
      </Section>
    </>
  );
}

function Legend({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-white/60"><span className="h-2 w-2 rounded-full" style={{ background: color }} />{label}</p>
      <p className="mt-0.5 truncate text-[14px] font-semibold">{money(value, { cents: false })}</p>
    </div>
  );
}
