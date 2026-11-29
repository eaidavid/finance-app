"use client";

import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Bell, CreditCard, Target } from "lucide-react";
import { useFinance } from "@/lib/store";
import { dayLabel, firstName, greeting, money, moneyParts, monthKey, monthLabel, parseDate, shortDate, today } from "@/lib/format";
import { budgetStatus, cardSnapshot, monthSummary, pendingRecurrings } from "@/lib/selectors";
import { CategoryIcon } from "@/components/icons";
import { TxRow } from "@/components/tx-row";
import { Bar, Group, Row, Section } from "@/components/ui";

export default function Home() {
  const { profile, transactions, budgets, cards, recurrings, categoryById, addTransaction } = useFinance();
  const month = monthKey(new Date());
  const summary = monthSummary(transactions, month);
  const budget = budgetStatus(transactions, budgets, month);
  const pending = pendingRecurrings(recurrings, transactions, 7);
  const recent = transactions.filter((t) => t.date <= today()).slice(0, 5);
  const [big, cents] = moneyParts(summary.left);
  const d = new Date();
  const daysLeft = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate();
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
            {pending.length > 0 && <span className="absolute top-2.5 right-3 h-2 w-2 rounded-full border-2 border-surface bg-negative" />}
          </Link>
          <Link href="/perfil" aria-label="Perfil" className="press grid h-11 w-11 place-items-center rounded-2xl bg-brand-soft font-bold text-brand">
            {(firstName(profile?.name ?? "")[0] ?? "?").toUpperCase()}
          </Link>
        </div>
      </header>

      <section className="rounded-[26px] bg-hero p-5 text-white">
        <div className="flex items-center justify-between">
          <span className="text-[14px] text-white/70">Sobrou em {monthLabel(month, false)}</span>
          <span className="rounded-full bg-white/12 px-2.5 py-1 text-[12px] font-semibold">
            {daysLeft === 0 ? "último dia" : daysLeft === 1 ? "falta 1 dia" : `faltam ${daysLeft} dias`}
          </span>
        </div>
        <p className="font-display mt-1.5 mb-3.5 text-[38px] font-bold tracking-tight">
          {summary.left < 0 && "−"}{big.replace("-", "")}<span className="text-white/45">{cents}</span>
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white/8 px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[12px] text-white/70"><ArrowDownLeft size={14} color="#69BF98" strokeWidth={2.4} />Entrou</p>
            <p className="mt-0.5 text-[17px] font-bold">{money(summary.income, { cents: false })}</p>
          </div>
          <div className="rounded-2xl bg-white/8 px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-[12px] text-white/70"><ArrowUpRight size={14} color="#F08C7A" strokeWidth={2.4} />Saiu</p>
            <p className="mt-0.5 text-[17px] font-bold">{money(summary.expense, { cents: false })}</p>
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

      {pending.length > 0 && (
        <Section title="Próximos 7 dias">
          <Group>
            {pending.map(({ recurring: r, date, overdue }) => {
              const cat = categoryById(r.category_id);
              const income = r.type === "income";
              return (
                <Row key={r.id}
                  left={<CategoryIcon icon={cat?.icon ?? "receipt"} color={cat?.color ?? "amber"} size={38} />}
                  title={r.description}
                  subtitle={<span className={overdue ? "text-negative" : ""}>{overdue ? `atrasado · ${shortDate(date)}` : dayLabel(date) === "Hoje" ? "hoje" : `dia ${parseDate(date).getDate()}`} · {money(r.amount)}</span>}
                  right={
                    <button type="button"
                      onClick={() => addTransaction({ type: r.type, amount: r.amount, description: r.description, category_id: r.category_id, date: today(), method: r.method, recurring_id: r.id })}
                      className="press rounded-full bg-brand-soft px-3.5 py-2 text-[13px] font-bold text-brand">
                      {income ? "Recebi" : "Paguei"}
                    </button>
                  }
                />
              );
            })}
          </Group>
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
