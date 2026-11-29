"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarClock, Plus, ShieldCheck, Target } from "lucide-react";
import { useFinance } from "@/lib/store";
import { money, monthKey, parseMoney, shortDate, today } from "@/lib/format";
import { budgetStatus, categoriesOf, emergencyTarget, pendingRecurrings } from "@/lib/selectors";
import type { Goal, Method, Recurring } from "@/lib/types";
import { METHOD_LABEL } from "@/lib/types";
import { CategoryIcon, ICONS, TONES } from "@/components/icons";
import { Bar, Button, Chip, ConfirmButton, Empty, Field, Group, IconButton, PageHeader, Ring, Row, Section, Segmented, Sheet, cx, inputClass } from "@/components/ui";

type Tab = "orcamento" | "metas" | "fixas";

export default function PlanejarPage() {
  return (
    <Suspense>
      <Planejar />
    </Suspense>
  );
}

function Planejar() {
  const params = useSearchParams();
  const initial = (params.get("aba") as Tab) || "orcamento";
  const [tab, setTab] = useState<Tab>(["orcamento", "metas", "fixas"].includes(initial) ? initial : "orcamento");
  const [adding, setAdding] = useState(false);

  return (
    <>
      <PageHeader title="Planejar" action={tab !== "orcamento" && <IconButton label="Adicionar" onClick={() => setAdding(true)}><Plus size={21} /></IconButton>} />
      <div data-tour="abas"><Segmented value={tab} onChange={setTab} options={[{ value: "orcamento", label: "Orçamento" }, { value: "metas", label: "Metas" }, { value: "fixas", label: "Fixas" }]} /></div>
      <div data-tour="conteudo">
        {tab === "orcamento" && <Orcamento />}
        {tab === "metas" && <Metas adding={adding} setAdding={setAdding} />}
        {tab === "fixas" && <Fixas adding={adding} setAdding={setAdding} />}
      </div>
    </>
  );
}

function Orcamento() {
  const { transactions, budgets, categories, setBudget } = useFinance();
  const month = monthKey(new Date());
  const status = budgetStatus(transactions, budgets, month);
  const [editing, setEditing] = useState<number | null>(null);
  const expense = categoriesOf(categories, "expense");
  const withBudget = expense.filter((c) => budgets.some((b) => b.category_id === c.id));
  const without = expense.filter((c) => !budgets.some((b) => b.category_id === c.id));
  const d = new Date();
  const daysLeft = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate();

  return (
    <>
      <div className="mt-3 flex items-center gap-4 rounded-[20px] bg-surface p-4">
        <Ring value={status.pct} />
        <div>
          <p className="text-[13px] text-muted">{status.free >= 0 ? "Livre para gastar" : "Acima do orçamento"}</p>
          <p className={cx("font-display text-[26px] font-bold tracking-tight", status.free < 0 && "text-negative")}>{money(Math.abs(status.free))}</p>
          <p className="text-[13px] text-subtle">{status.total > 0 ? `de ${money(status.total, { cents: false })} · ${daysLeft === 1 ? "1 dia" : `${daysLeft} dias`}` : "Defina limites abaixo"}</p>
        </div>
      </div>

      {withBudget.length > 0 && (
        <Section title="Por categoria">
          <Group>
            {withBudget.map((c) => {
              const limit = budgets.find((b) => b.category_id === c.id)!.amount;
              const spent = status.spent.get(c.id) ?? 0;
              return (
                <button key={c.id} type="button" onClick={() => setEditing(c.id)}
                  className="press relative flex w-full items-center gap-3 px-4 py-3 text-left [&+&]:before:absolute [&+&]:before:top-0 [&+&]:before:right-0 [&+&]:before:left-[68px] [&+&]:before:h-px [&+&]:before:bg-line">
                  <CategoryIcon icon={c.icon} color={c.color} size={38} />
                  <span className="flex-1">
                    <span className="mb-1.5 flex justify-between">
                      <span className="text-[15px] font-semibold">{c.name}</span>
                      <span className="text-[14px] font-semibold">{money(spent, { cents: false })} <span className="font-medium text-subtle">/ {money(limit, { cents: false })}</span></span>
                    </span>
                    <Bar value={spent / limit} danger={spent > limit} />
                  </span>
                </button>
              );
            })}
          </Group>
        </Section>
      )}

      {without.length > 0 && (
        <Section title={withBudget.length ? "Sem limite" : "Escolha onde controlar"}>
          <div className="flex flex-wrap gap-2">
            {without.map((c) => (
              <button key={c.id} type="button" onClick={() => setEditing(c.id)} className="press inline-flex items-center gap-2 rounded-full bg-surface py-1.5 pr-3.5 pl-1.5 text-[13.5px] font-semibold">
                <CategoryIcon icon={c.icon} color={c.color} size={28} /> {c.name}
              </button>
            ))}
          </div>
        </Section>
      )}

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title="Limite do mês">
        {editing !== null && (
          <BudgetForm key={editing} categoryId={editing} current={budgets.find((b) => b.category_id === editing)?.amount ?? 0}
            onSave={async (v) => { await setBudget(editing, v); setEditing(null); }} />
        )}
      </Sheet>
    </>
  );
}

function BudgetForm({ categoryId, current, onSave }: { categoryId: number; current: number; onSave: (v: number) => Promise<void> }) {
  const { categoryById } = useFinance();
  const c = categoryById(categoryId);
  const [value, setValue] = useState(current ? String(current) : "");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">{c && <CategoryIcon icon={c.icon} color={c.color} size={44} />}<b className="text-[17px]">{c?.name}</b></div>
      <Field label="Quanto quer gastar por mês (R$)">
        <input autoFocus inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} placeholder="500" />
      </Field>
      <Button onClick={() => onSave(parseMoney(value))}>Salvar limite</Button>
      {current > 0 && <Button variant="ghost" onClick={() => onSave(0)}>Remover limite</Button>}
    </div>
  );
}

const GOAL_PRESETS = [
  { name: "Reserva de emergência", icon: "shield", color: "green" },
  { name: "Viagem", icon: "plane", color: "sky" },
  { name: "Carro", icon: "car", color: "blue" },
  { name: "Casa própria", icon: "house", color: "brown" },
  { name: "Estudos", icon: "edu", color: "violet" },
];

function Metas({ adding, setAdding }: { adding: boolean; setAdding: (v: boolean) => void }) {
  const { goals, recurrings, transactions, saveGoal, profile } = useFinance();
  const [editing, setEditing] = useState<Goal | null>(null);
  const [busy, setBusy] = useState(false);
  const reserve = emergencyTarget(recurrings, transactions, profile?.salary ?? 0);
  const hasReserve = goals.some((g) => /reserva|emerg/i.test(g.name));
  return (
    <>
      {!hasReserve && reserve > 0 && (
        <div className="mt-3 flex items-center gap-3 rounded-[20px] bg-hero p-4 text-white">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[14px] bg-white/10"><ShieldCheck size={22} /></span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold">Reserva de emergência</p>
            <p className="text-[13px] text-white/65">6 meses do seu custo de vida: {money(reserve, { cents: false })}</p>
          </div>
          <button type="button" disabled={busy} onClick={async () => {
            setBusy(true);
            try { await saveGoal({ name: "Reserva de emergência", icon: "shield", color: "green", target: reserve, saved: 0, deadline: null }); } catch {} finally { setBusy(false); }
          }} className="press rounded-full bg-white px-3.5 py-2 text-[13px] font-bold text-[#0F1A14] disabled:opacity-50">Criar</button>
        </div>
      )}
      {goals.length === 0 ? (
        <div className="mt-3"><Empty icon={<Target size={24} />} title="Crie sua primeira meta"
          action={<button type="button" onClick={() => setAdding(true)} className="press rounded-full bg-brand px-5 py-2.5 text-[14px] font-bold text-white">Nova meta</button>} /></div>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {goals.map((g) => {
            const Icon = ICONS[g.icon] ?? Target;
            const tone = TONES[g.color] ?? TONES.green;
            return (
              <button key={g.id} type="button" onClick={() => setEditing(g)} className="press rounded-[20px] bg-surface p-3.5 text-left">
                <span data-tint className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: tone.bg, color: tone.fg }}><Icon size={19} /></span>
                <p className="mt-2.5 text-[14px] leading-tight font-semibold">{g.name}</p>
                <p className="font-display text-[17px] font-bold">{money(g.saved, { cents: false })}</p>
                <div className="my-2"><Bar value={g.saved / g.target} /></div>
                <p className="text-[12px] text-subtle">de {money(g.target, { cents: false })}{g.deadline ? ` · ${shortDate(g.deadline)}` : ""}</p>
              </button>
            );
          })}
        </div>
      )}
      <Sheet open={adding || editing !== null} onClose={() => { setAdding(false); setEditing(null); }} title={editing ? editing.name : "Nova meta"}>
        {(adding || editing) && <GoalForm key={editing?.id ?? "new"} goal={editing} onDone={() => { setAdding(false); setEditing(null); }} />}
      </Sheet>
    </>
  );
}

function GoalForm({ goal, onDone }: { goal: Goal | null; onDone: () => void }) {
  const { saveGoal, deleteGoal } = useFinance();
  const [preset, setPreset] = useState(GOAL_PRESETS.find((p) => p.name === goal?.name) ?? (goal ? null : GOAL_PRESETS[0]));
  const [name, setName] = useState(goal?.name ?? GOAL_PRESETS[0].name);
  const [target, setTarget] = useState(goal ? String(goal.target) : "");
  const [deposit, setDeposit] = useState("");
  const [busy, setBusy] = useState(false);
  const parse = parseMoney;
  const run = async (g: Goal) => { setBusy(true); try { await saveGoal(g); onDone(); } catch { setBusy(false); } };

  if (goal) {
    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-[20px] bg-surface p-4">
          <p className="text-[13px] text-muted">Guardado</p>
          <p className="font-display text-[28px] font-bold">{money(goal.saved)}</p>
          <div className="my-2"><Bar value={goal.saved / goal.target} /></div>
          <p className="text-[13px] text-subtle">Faltam {money(Math.max(goal.target - goal.saved, 0))} de {money(goal.target)}</p>
        </div>
        <Field label="Valor (R$)"><input autoFocus inputMode="decimal" value={deposit} onChange={(e) => setDeposit(e.target.value)} className={inputClass} placeholder="200" /></Field>
        <div className="grid grid-cols-2 gap-2.5">
          <Button disabled={busy || parse(deposit) <= 0} onClick={() => run({ ...goal, saved: goal.saved + parse(deposit) })}>Guardar</Button>
          <Button variant="ghost" disabled={busy || parse(deposit) <= 0 || parse(deposit) > goal.saved} onClick={() => run({ ...goal, saved: Math.max(goal.saved - parse(deposit), 0) })}>Retirar</Button>
        </div>
        <Field label="Meta total (R$)"><input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} className={inputClass} /></Field>
        <Button variant="ghost" disabled={busy || parse(target) <= 0 || parse(target) === goal.target} onClick={() => run({ ...goal, target: parse(target) })}>Salvar nova meta</Button>
        <ConfirmButton onConfirm={async () => { await deleteGoal(goal.id); onDone(); }}>Excluir meta</ConfirmButton>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {GOAL_PRESETS.map((p) => <Chip key={p.name} active={preset?.name === p.name} onClick={() => { setPreset(p); setName(p.name); }}>{p.name}</Chip>)}
      </div>
      <Field label="Nome"><input value={name} onChange={(e) => { setName(e.target.value); setPreset(null); }} className={inputClass} /></Field>
      <Field label="Quanto quer juntar (R$)"><input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} className={inputClass} placeholder="10000" /></Field>
      <Button disabled={busy || !name.trim() || parse(target) <= 0} onClick={async () => {
        await run({ id: 0, name: name.trim(), icon: preset?.icon ?? "target", color: preset?.color ?? "green", target: parse(target), saved: 0, deadline: null });
      }}>Criar meta</Button>
    </div>
  );
}

function Fixas({ adding, setAdding }: { adding: boolean; setAdding: (v: boolean) => void }) {
  const { recurrings, transactions, categoryById } = useFinance();
  const [editing, setEditing] = useState<Recurring | null>(null);
  const pending = new Set(pendingRecurrings(recurrings, transactions, 31).map((p) => p.recurring.id));
  const income = recurrings.filter((r) => r.type === "income");
  const expense = recurrings.filter((r) => r.type === "expense");
  const totalOut = expense.filter((r) => r.active).reduce((s, r) => s + r.amount, 0);

  const list = (items: Recurring[]) => (
    <Group>
      {items.map((r) => {
        const c = categoryById(r.category_id);
        return (
          <Row key={r.id} onClick={() => setEditing(r)}
            left={<CategoryIcon icon={c?.icon ?? "receipt"} color={c?.color ?? "amber"} size={38} />}
            title={r.description}
            subtitle={`todo dia ${r.day} · ${!r.active ? "pausada" : pending.has(r.id) ? (r.type === "income" ? "a receber" : "a pagar") : r.type === "income" ? "recebido" : "pago"}`}
            right={<span className={cx("text-[15px] font-semibold", r.type === "income" && "text-brand")}>{money(r.amount)}</span>} />
        );
      })}
    </Group>
  );

  return (
    <>
      {recurrings.length === 0 ? (
        <div className="mt-3"><Empty icon={<CalendarClock size={24} />} title="Cadastre aluguel, luz, internet..."
          action={<button type="button" onClick={() => setAdding(true)} className="press rounded-full bg-brand px-5 py-2.5 text-[14px] font-bold text-white">Nova conta fixa</button>} /></div>
      ) : (
        <>
          {expense.length > 0 && <div className="mt-3 rounded-[20px] bg-surface px-4 py-3"><p className="text-[13px] text-muted">Contas fixas por mês</p><p className="font-display text-[22px] font-bold">{money(totalOut)}</p></div>}
          {expense.length > 0 && <Section title="A pagar">{list(expense)}</Section>}
          {income.length > 0 && <Section title="A receber">{list(income)}</Section>}
        </>
      )}
      <Sheet open={adding || editing !== null} onClose={() => { setAdding(false); setEditing(null); }} title={editing ? "Editar conta fixa" : "Nova conta fixa"}>
        {(adding || editing) && <RecurringForm key={editing?.id ?? "new"} item={editing} onDone={() => { setAdding(false); setEditing(null); }} />}
      </Sheet>
    </>
  );
}

const BILL_PRESETS = ["Aluguel", "Condomínio", "Luz", "Água", "Internet", "Celular", "Academia", "Plano de saúde", "Escola", "DAS"];

function RecurringForm({ item, onDone }: { item: Recurring | null; onDone: () => void }) {
  const { categories, transactions, recurrings, saveRecurring, deleteRecurring, addTransaction } = useFinance();
  const [type, setType] = useState<"expense" | "income">(item?.type ?? "expense");
  const [description, setDescription] = useState(item?.description ?? "");
  const [amount, setAmount] = useState(item ? String(item.amount) : "");
  const [day, setDay] = useState(item ? String(item.day) : "");
  const [categoryId, setCategoryId] = useState<number | null>(item?.category_id ?? null);
  const [method, setMethod] = useState<Method>(item?.method ?? "boleto");
  const [busy, setBusy] = useState(false);
  const value = parseMoney(amount);
  const done = item ? !pendingRecurrings(recurrings, transactions, 31).some((p) => p.recurring.id === item.id) : false;
  const save = async (extra: Partial<Recurring> = {}) => {
    setBusy(true);
    try {
      await saveRecurring({ id: item?.id, description: description.trim(), type, amount: value, day: Number(day), category_id: categoryId, method: type === "income" ? "pix" : method, ...extra });
      onDone();
    } catch { setBusy(false); }
  };
  const valid = description.trim() && value > 0 && Number(day) >= 1 && Number(day) <= 31;
  const cats = categoriesOf(categories, type);

  return (
    <div className="flex flex-col gap-4">
      {item && item.active && (
        <div className="flex items-center gap-3 rounded-[20px] bg-surface p-4">
          <div className="flex-1">
            <p className="text-[13px] text-muted">Este mês</p>
            <p className="text-[16px] font-bold">{done ? (item.type === "income" ? "Recebido" : "Pago") : (item.type === "income" ? "A receber" : "A pagar")}</p>
          </div>
          {!done && (
            <button type="button" disabled={busy}
              onClick={async () => { setBusy(true); try { await addTransaction({ type: item.type, amount: item.amount, description: item.description, category_id: item.category_id, date: today(), method: item.method, recurring_id: item.id }); onDone(); } catch { setBusy(false); } }}
              className="press rounded-full bg-brand px-4 py-2.5 text-[14px] font-bold text-white disabled:opacity-50">
              {item.type === "income" ? "Recebi agora" : "Paguei agora"}
            </button>
          )}
        </div>
      )}
      <Segmented value={type} onChange={(v) => { setType(v); setCategoryId(null); }} options={[{ value: "expense", label: "Conta a pagar" }, { value: "income", label: "Entrada fixa" }]} />
      {type === "expense" && !item && (
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {BILL_PRESETS.map((p) => <Chip key={p} active={description === p} onClick={() => setDescription(p)}>{p}</Chip>)}
        </div>
      )}
      <Field label="Descrição"><input value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} placeholder={type === "expense" ? "Ex.: Aluguel" : "Ex.: Salário"} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Valor (R$)"><input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} placeholder="1600" /></Field>
        <Field label="Todo dia"><input inputMode="numeric" value={day} onChange={(e) => setDay(e.target.value.replace(/\D/g, "").slice(0, 2))} className={inputClass} placeholder="10" /></Field>
      </div>
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {cats.map((c) => (
          <button key={c.id} type="button" onClick={() => setCategoryId(c.id)}
            className={cx("press inline-flex shrink-0 items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-1.5 text-[13.5px] font-semibold", categoryId === c.id ? "border-ink bg-ink text-white" : "border-line bg-surface")}>
            <CategoryIcon icon={c.icon} color={c.color} size={26} /> {c.name}
          </button>
        ))}
      </div>
      {type === "expense" && (
        <div className="flex gap-2">
          {(["boleto", "pix", "debito"] as Method[]).map((m) => <Chip key={m} active={method === m} onClick={() => setMethod(m)}>{METHOD_LABEL[m]}</Chip>)}
        </div>
      )}
      <Button disabled={!valid || busy} onClick={() => save()}>Salvar</Button>
      {item && <Button variant="ghost" disabled={busy || !valid} onClick={() => save({ active: !item.active })}>{item.active ? "Pausar" : "Reativar"}</Button>}
      {item && <ConfirmButton onConfirm={async () => { await deleteRecurring(item.id); onDone(); }}>Excluir</ConfirmButton>}
    </div>
  );
}

