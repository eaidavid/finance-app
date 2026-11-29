"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, ChevronRight, CreditCard, Eye, EyeOff, Sparkles, Target, Wallet } from "lucide-react";
import { useFinance } from "@/lib/store";
import { addMonths, dayLabel, daysLeftInMonth, firstName, greeting, money, moneyParts, monthKey, monthLabel, shortDate, today } from "@/lib/format";
import { budgetStatus, cardSnapshot, dailyAllowance, invoicesDueIn, lastWeek, monthReport, monthSummary, spendable } from "@/lib/selectors";
import { ProjectedRow, TxRow } from "@/components/tx-row";
import { Bar, Group, Row, Section, Sheet, cx } from "@/components/ui";
import { CategoryIcon } from "@/components/icons";
import { TourButton } from "@/components/tour";

export default function Home() {
  const { profile, transactions, budgets, cards, recurrings, hidden, setHidden } = useFinance();
  const [report, setReport] = useState(false);
  const month = monthKey(new Date());
  const summary = monthSummary(transactions, month);
  const budget = budgetStatus(transactions, budgets, month);
  const plan = spendable(recurrings, transactions, cards, profile);
  const toPay = plan.pending.filter((p) => p.recurring.type === "expense");
  const toReceive = plan.pending.filter((p) => p.recurring.type === "income");
  const invoices = invoicesDueIn(cards, transactions, month).filter((i) => i.due >= today());
  const days = daysLeftInMonth();
  const recent = transactions.filter((t) => t.date <= today()).slice(0, 5);
  const [big, cents] = moneyParts(plan.free);
  const over = plan.free < 0;
  const planned = summary.income + plan.toReceive;
  const scale = Math.max(planned, summary.expense + plan.toPay + plan.tax, 1);
  const taxW = (plan.tax / scale) * 100;
  const spentW = (summary.expense / scale) * 100;
  const payW = (plan.toPay / scale) * 100;
  const freeW = (Math.max(plan.free, 0) / scale) * 100;
  const { perDay, spentToday, leftToday, over: todayOver } = dailyAllowance(plan.free, transactions);
  const todayPct = perDay > 0 ? spentToday / perDay : spentToday > 0 ? 1 : 0;
  const week = lastWeek(transactions);
  const weekTop = Math.max(...week.map((w) => w.total), 1);
  // The limit line only shows when it fits the scale; otherwise it would flatten every bar.
  const showLine = perDay > 0 && perDay <= weekTop * 3;
  const weekMax = showLine ? Math.max(weekTop, perDay) : weekTop;
  const weekTotal = week.reduce((a, w) => a + w.total, 0);
  const prevMonth = addMonths(month, -1);
  const showReport = new Date().getDate() <= 7 && transactions.some((t) => t.date.startsWith(prevMonth));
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
          <TourButton />
          <button type="button" data-tour="olho" aria-label={hidden ? "Mostrar valores" : "Ocultar valores"} onClick={() => setHidden(!hidden)} className="press grid h-11 w-11 place-items-center rounded-2xl bg-surface">
            {hidden ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
          <Link href="/planejar?aba=fixas" aria-label="Contas a pagar" className="press relative grid h-11 w-11 place-items-center rounded-2xl bg-surface">
            <Bell size={21} />
            {toPay.some((p) => p.overdue) && <span className="absolute top-2.5 right-3 h-2 w-2 rounded-full border-2 border-surface bg-negative" />}
          </Link>
          <Link href="/perfil" aria-label="Perfil" className="press grid h-11 w-11 place-items-center rounded-2xl bg-brand-soft font-bold text-brand">
            {(firstName(profile?.name ?? "")[0] ?? "?").toUpperCase()}
          </Link>
        </div>
      </header>

      <section data-tour="livre" className="relative overflow-hidden rounded-[28px] bg-hero p-5 text-white">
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
          {spentW > 0 && <span className="keep rounded-full bg-[#F08C7A]" style={{ width: `${spentW}%` }} />}
          {payW > 0 && <span className="keep rounded-full bg-[#F2C14E]" style={{ width: `${payW}%` }} />}
          {taxW > 0 && <span className="keep rounded-full bg-[#B197FC]" style={{ width: `${taxW}%` }} />}
          {freeW > 0 && <span className="keep rounded-full bg-[#69BF98]" style={{ width: `${freeW}%` }} />}
        </div>
        <div className={cx("relative mt-2.5 grid text-[12px]", plan.tax > 0 ? "grid-cols-4 gap-1" : "grid-cols-3")}>
          <Legend color="#F08C7A" label="Gastou" value={summary.expense} />
          <Legend color="#F2C14E" label="A pagar" value={plan.toPay} />
          {plan.tax > 0 && <Legend color="#B197FC" label="Impostos" value={plan.tax} />}
          <Legend color="#69BF98" label="Livre" value={Math.max(plan.free, 0)} />
        </div>

        <div data-tour="limite" className="relative mt-4 flex items-center gap-3.5 rounded-[20px] bg-white/8 p-3.5">
          <div className="relative grid h-12 w-12 shrink-0 place-items-center">
            <svg width="48" height="48" viewBox="0 0 36 36" className="absolute inset-0" aria-hidden="true">
              <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="4" />
              <circle cx="18" cy="18" r="15" fill="none" stroke={todayOver ? "#FF9C8A" : "#69BF98"} strokeWidth="4" strokeLinecap="round"
                strokeDasharray={`${Math.min(todayPct, 1) * 94.2} 100`} transform="rotate(-90 18 18)" />
            </svg>
            <Wallet size={18} className="text-white/80" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[12px] text-white/60">Limite por dia</p>
            <p className="font-display text-[22px] leading-tight font-bold whitespace-nowrap">{money(perDay, { cents: false })}<span className="text-[14px] font-semibold text-white/50"> /dia</span></p>
          </div>
          <div className="shrink-0 text-right text-[12px] text-white/60">
            <p>hoje {money(spentToday, { cents: false })}</p>
            <p className={cx("text-[13px] font-semibold", todayOver ? "text-[#FF9C8A]" : "text-[#8FD6B5]")}>
              {todayOver ? `passou ${money(-leftToday, { cents: false })}` : spentToday > 0 ? `sobra ${money(leftToday, { cents: false })}` : "nada gasto"}
            </p>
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

      {showReport && (
        <button type="button" onClick={() => setReport(true)} className="press mt-3 flex w-full items-center gap-3 rounded-[20px] bg-brand-soft p-3.5 text-left">
          <span className="grid h-10 w-10 place-items-center rounded-[13px] bg-brand text-white"><Sparkles size={19} /></span>
          <span className="flex-1"><b className="block text-[15px]">Resumo de {monthLabel(prevMonth, false)}</b><span className="text-[13px] text-muted">Veja como fechou o mês</span></span>
          <ChevronRight size={18} className="text-brand" />
        </button>
      )}

      <Section tour="semana" title="Últimos 7 dias" action={<span className="text-[12px] font-semibold text-muted">{money(weekTotal, { cents: false })} na semana</span>}>
        <div className="relative flex h-[132px] items-end gap-2 rounded-[20px] bg-surface px-4 pt-4 pb-3">
          {showLine && <span className="pointer-events-none absolute right-4 left-4 border-t border-dashed border-subtle/60" style={{ bottom: `${12 + 22 + (perDay / weekMax) * 80}px` }} />}
          {week.map((w) => {
            const isToday = w.date === today();
            const overDay = perDay > 0 && w.total > perDay;
            return (
              <div key={w.date} className="flex flex-1 flex-col items-center gap-1.5">
                <div className={cx("w-full max-w-[26px] rounded-[7px]", overDay ? "bg-negative/80" : isToday ? "bg-brand" : "bg-brand/30")} style={{ height: `${Math.max((w.total / weekMax) * 80, w.total > 0 ? 4 : 2)}px` }} title={money(w.total)} />
                <span className={cx("text-[11px]", isToday ? "font-bold text-ink" : "text-subtle")}>{isToday ? "hoje" : dayLabel(w.date).slice(0, 3)}</span>
              </div>
            );
          })}
        </div>
      </Section>

      {(toPay.length > 0 || invoices.length > 0) && (
        <Section tour="pagar" title={`Ainda a pagar · ${money(plan.toPay, { cents: false })}`}>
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
      <Sheet open={report} onClose={() => setReport(false)} title={`Resumo de ${monthLabel(prevMonth, false)}`}>
        {report && <MonthReport month={prevMonth} />}
      </Sheet>
    </>
  );
}

function MonthReport({ month }: { month: string }) {
  const { transactions, categoryById } = useFinance();
  const r = monthReport(transactions, month);
  const diff = r.prevExpense > 0 ? (r.expense - r.prevExpense) / r.prevExpense : 0;
  const cat = r.top ? categoryById(r.top[0]) : undefined;
  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-[22px] bg-hero p-5 text-white">
        <p className="text-[13px] text-white/60">{r.left >= 0 ? "Sobrou no mês" : "Faltou no mês"}</p>
        <p className={cx("font-display text-[34px] font-bold", r.left < 0 && "text-[#FF9C8A]")}>{money(r.left)}</p>
        <p className="text-[13px] text-white/60">Entrou {money(r.income, { cents: false })} · saiu {money(r.expense, { cents: false })}</p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-[20px] bg-surface p-4">
          <p className="text-[12px] text-muted">vs. mês anterior</p>
          <p className={cx("font-display text-[20px] font-bold", diff > 0 ? "text-negative" : "text-brand")}>{r.prevExpense > 0 ? `${diff > 0 ? "+" : "−"}${Math.abs(Math.round(diff * 100))}%` : "—"}</p>
          <p className="text-[12px] text-subtle">{diff > 0 ? "gastou mais" : "gastou menos"}</p>
        </div>
        <div className="rounded-[20px] bg-surface p-4">
          <p className="text-[12px] text-muted">Lançamentos</p>
          <p className="font-display text-[20px] font-bold">{r.count}</p>
          <p className="text-[12px] text-subtle">despesas</p>
        </div>
      </div>
      {r.top && (
        <div className="flex items-center gap-3 rounded-[20px] bg-surface p-4">
          <CategoryIcon icon={cat?.icon ?? "tag"} color={cat?.color ?? "gray"} size={42} />
          <div className="flex-1"><p className="text-[12px] text-muted">Onde mais gastou</p><p className="text-[16px] font-bold">{cat?.name ?? "Sem categoria"}</p></div>
          <p className="font-display text-[17px] font-bold">{money(r.top[1], { cents: false })}</p>
        </div>
      )}
    </div>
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
