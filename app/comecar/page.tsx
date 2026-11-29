"use client";

import { useState } from "react";
import { Briefcase, Check, FileText, PartyPopper, Wallet } from "lucide-react";
import { skipAllTours } from "@/components/tour";
import { today } from "@/lib/format";
import { BANKS } from "@/lib/banks";
import { createClient } from "@/lib/supabase/client";
import type { IncomeType } from "@/lib/types";
import { Button, Chip, Field, cx, inputClass } from "@/components/ui";
import { CARD_COLORS } from "@/components/icons";

const TYPES: { value: IncomeType; title: string; subtitle: string; Icon: typeof Briefcase; bg: string; fg: string }[] = [
  { value: "clt", title: "CLT", subtitle: "Salário, 13º e férias", Icon: Briefcase, bg: "#E6F4ED", fg: "#0E7C5A" },
  { value: "pj", title: "PJ / Autônomo", subtitle: "Notas, DAS e pró-labore", Icon: FileText, bg: "#E8EEFB", fg: "#3B5BDB" },
  { value: "ambos", title: "Os dois", subtitle: "CLT + renda extra", Icon: Wallet, bg: "#FDF0E6", fg: "#D9480F" },
];
const BILLS: { name: string; day: string; cat: RegExp }[] = [
  { name: "Aluguel", day: "10", cat: /moradia|casa/i },
  { name: "Condomínio", day: "10", cat: /moradia|casa/i },
  { name: "Luz", day: "15", cat: /contas|casa|moradia/i },
  { name: "Água", day: "15", cat: /contas|casa|moradia/i },
  { name: "Internet", day: "20", cat: /contas|casa|assinatura/i },
  { name: "Celular", day: "20", cat: /contas|assinatura|casa/i },
  { name: "Academia", day: "5", cat: /sa[úu]de|lazer/i },
  { name: "Streaming", day: "15", cat: /assinatura|lazer/i },
];
const PAYDAYS = [["1", "1º"], ["5util", "5º dia útil"], ["15", "15"], ["20", "20"]] as const;

export default function Comecar() {
  const [step, setStep] = useState(1);
  const [type, setType] = useState<IncomeType>("clt");
  const [salaryCents, setSalaryCents] = useState(0);
  const [payday, setPayday] = useState("5util");
  const [bank, setBank] = useState<[string, string] | null>(null);
  const [allBanks, setAllBanks] = useState(false);
  const [query, setQuery] = useState("");
  const [closing, setClosing] = useState("");
  const [due, setDue] = useState("");
  const [limit, setLimit] = useState("");
  const [tax, setTax] = useState("");
  const [withCard, setWithCard] = useState(false);
  const [bills, setBills] = useState<Record<string, { amount: string; day: string }>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const salaryText = (salaryCents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
  const cardValid = bank && Number(closing) >= 1 && Number(closing) <= 31 && Number(due) >= 1 && Number(due) <= 31;

  const billList = Object.entries(bills).map(([name, b]) => ({ name, amount: Number(b.amount.replace(/\./g, "").replace(",", ".")) || 0, day: Math.min(Math.max(Number(b.day) || 1, 1), 31) }));
  const fixedTotal = billList.reduce((a, b) => a + b.amount, 0);
  const taxPct = type === "clt" ? 0 : Math.min(Math.max(Number(tax.replace(",", ".")) || 0, 0), 50);
  const monthlyLeft = salaryCents / 100 - fixedTotal - (salaryCents / 100) * taxPct / 100;

  async function finish() {
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    const { error } = await supabase.rpc("complete_onboarding", {
      p_name: (data.user?.user_metadata?.name as string) ?? "",
      p_income_type: type,
      p_salary: salaryCents / 100,
      p_payday: payday,
      p_card: withCard && bank ? { name: bank[0], color: bank[1], closing_day: Number(closing), due_day: Number(due), credit_limit: Number(limit.replace(/\./g, "").replace(",", ".")) || 0 } : null,
    });
    if (error) {
      setError("Não deu para salvar. Tente de novo.");
      setBusy(false);
      return;
    }
    // Extras after the profile exists: PJ tax reserve, the salary and the fixed bills as
    // recurring items. Whatever already fell due this month counts as paid/received, so a
    // new user does not start with a screen full of "atrasado".
    if (taxPct > 0 && data.user) await supabase.from("profiles").update({ tax_pct: taxPct }).eq("id", data.user.id);
    const { data: cats } = await supabase.from("categories").select("id,name,kind");
    const expense = (cats ?? []).filter((c) => c.kind === "expense");
    // The salary itself is created by complete_onboarding; only the bills are added here.
    const items = [
      ...billList.filter((b) => b.amount > 0).map((b) => {
        const rule = BILLS.find((x) => x.name === b.name)?.cat;
        const cat = (rule && expense.find((c) => rule.test(c.name))) ?? expense[0];
        return { description: b.name, type: "expense", amount: b.amount, day: b.day, method: "boleto", category_id: cat?.id ?? null, active: true };
      }),
    ];
    if (items.length) await supabase.from("recurrings").insert(items);
    const { data: saved } = await supabase.from("recurrings").select("id,description,type,amount,day,method,category_id");
    {
      const now = today();
      const lastDay = new Date(Number(now.slice(0, 4)), Number(now.slice(5, 7)), 0).getDate();
      const due = (saved ?? []).filter((r) => Math.min(r.day, lastDay) <= Number(now.slice(8, 10)));
      if (due.length) {
        await supabase.from("transactions").insert(due.map((r) => ({
          type: r.type, amount: r.amount, description: r.description, category_id: r.category_id, method: r.method, recurring_id: r.id,
          date: `${now.slice(0, 8)}${String(Math.min(r.day, lastDay)).padStart(2, "0")}`,
        })));
      }
    }
    setBusy(false);
    setStep(4);
  }

  function enter(tour: boolean) {
    if (!tour) skipAllTours();
    window.location.assign(new URL("/", window.location.href));
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-6 pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <div className="mb-7 flex gap-1.5">
        {[1, 2, 3, 4].map((n) => <span key={n} className={cx("h-1 flex-1 rounded-full transition-colors", step >= n ? "bg-brand" : "bg-line")} />)}
      </div>

      {step === 1 ? (
        <>
          <h1 className="font-display text-[30px] font-bold tracking-tight">Como você recebe?</h1>
          <p className="mt-1 mb-5 text-[15px] text-muted">Leva 20 segundos.</p>
          <div className="grid gap-2.5">
            {TYPES.map((t) => (
              <button key={t.value} type="button" onClick={() => setType(t.value)}
                className={cx("press flex items-center gap-3.5 rounded-[20px] border-2 bg-surface p-4 text-left", type === t.value ? "border-brand" : "border-transparent")}>
                <span className="grid h-11 w-11 place-items-center rounded-[14px]" style={{ background: t.bg, color: t.fg }}><t.Icon size={23} /></span>
                <span className="flex-1"><b className="block text-[16px]">{t.title}</b><span className="text-[13px] text-muted">{t.subtitle}</span></span>
                <span className={cx("grid h-6 w-6 place-items-center rounded-full", type === t.value ? "bg-brand text-white" : "border-2 border-line")}>{type === t.value && <Check size={15} strokeWidth={3} />}</span>
              </button>
            ))}
          </div>

          <p className="mt-6 mb-2 px-1 text-[13px] font-semibold tracking-[0.06em] text-muted uppercase">{type === "pj" ? "Retirada mensal" : "Salário líquido"}</p>
          <label className="flex items-baseline gap-1.5 rounded-[20px] bg-surface px-5 py-4">
            <span className="text-[20px] font-semibold text-muted">R$</span>
            <input inputMode="numeric" aria-label="Valor" value={salaryText}
              onChange={(e) => setSalaryCents(Math.min(Number(e.target.value.replace(/\D/g, "")) || 0, 9999999999))}
              className="font-display w-full bg-transparent text-[32px] font-bold tracking-tight outline-none" />
          </label>

          <p className="mt-6 mb-2 px-1 text-[13px] font-semibold tracking-[0.06em] text-muted uppercase">Dia do pagamento</p>
          <div className="flex flex-wrap gap-2">{PAYDAYS.map(([v, l]) => <Chip key={v} active={payday === v} onClick={() => setPayday(v)}>{l}</Chip>)}</div>

          {type !== "clt" && (
            <>
              <p className="mt-6 mb-2 px-1 text-[13px] font-semibold tracking-[0.06em] text-muted uppercase">Guardar para impostos (%)</p>
              <div className="flex flex-wrap gap-2">
                {["0", "6", "11", "15"].map((v) => <Chip key={v} active={(tax || "0") === v} onClick={() => setTax(v)}>{v === "0" ? "Não guardo" : `${v}%`}</Chip>)}
              </div>
            </>
          )}

          <div className="flex-1" />
          <Button className="mt-8" disabled={salaryCents <= 0} onClick={() => setStep(2)}>Continuar</Button>
        </>
      ) : step === 3 ? (
        <>
          <h1 className="font-display text-[30px] font-bold tracking-tight">Contas de todo mês</h1>
          <p className="mt-1 mb-5 text-[15px] text-muted">Toque nas que você paga. Dá para mudar depois.</p>
          <div className="flex flex-wrap gap-2">
            {BILLS.map((b) => (
              <Chip key={b.name} active={b.name in bills} onClick={() => setBills((cur) => {
                const next = { ...cur };
                if (b.name in next) delete next[b.name]; else next[b.name] = { amount: "", day: b.day };
                return next;
              })}>{b.name in bills && <Check size={14} strokeWidth={3} />}{b.name}</Chip>
            ))}
          </div>
          {billList.length > 0 && (
            <div className="mt-5 grid gap-2">
              {billList.map((b) => (
                <div key={b.name} className="grid grid-cols-[1fr_110px_76px] items-center gap-2 rounded-[18px] bg-surface p-2 pl-4">
                  <b className="text-[15px]">{b.name}</b>
                  <input inputMode="decimal" aria-label={`Valor ${b.name}`} placeholder="R$" value={bills[b.name].amount}
                    onChange={(e) => setBills((cur) => ({ ...cur, [b.name]: { ...cur[b.name], amount: e.target.value.replace(/[^\d,.]/g, "") } }))} className={cx(inputClass, "py-2.5")} />
                  <input inputMode="numeric" aria-label={`Dia ${b.name}`} value={bills[b.name].day}
                    onChange={(e) => setBills((cur) => ({ ...cur, [b.name]: { ...cur[b.name], day: e.target.value.replace(/\D/g, "").slice(0, 2) } }))} className={cx(inputClass, "py-2.5 text-center")} />
                </div>
              ))}
              <p className="px-1 text-[12px] text-subtle">valor · dia do vencimento</p>
            </div>
          )}
          {error && <p className="mt-4 text-[14px] font-semibold text-negative">{error}</p>}
          <div className="flex-1" />
          <div className="mt-8 grid gap-2.5">
            <Button disabled={busy} onClick={finish}>{busy ? "Preparando..." : billList.length ? "Continuar" : "Pular por enquanto"}</Button>
            <Button variant="ghost" disabled={busy} onClick={() => setStep(2)}>Voltar</Button>
          </div>
        </>
      ) : step === 4 ? (
        <>
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="grid h-20 w-20 place-items-center rounded-[26px] bg-brand-soft text-brand"><PartyPopper size={38} /></span>
            <h1 className="font-display mt-6 text-[30px] font-bold tracking-tight">Tudo pronto!</h1>
            <p className="mt-2 text-[15px] text-muted">Pelo que você contou, sobra por mês</p>
            <p className={cx("font-display mt-1 text-[38px] font-bold tracking-tight", monthlyLeft < 0 ? "text-negative" : "text-brand")}>
              {monthlyLeft.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })}
            </p>
            <p className="mt-1 text-[14px] text-muted">
              ≈ {Math.max(monthlyLeft / 30, 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })} por dia para o resto
            </p>
          </div>
          <div className="mt-8 grid gap-2.5">
            <Button onClick={() => enter(true)}>Ver tour rápido</Button>
            <Button variant="ghost" onClick={() => enter(false)}>Pular, já sei usar</Button>
          </div>
        </>
      ) : (
        <>
          <h1 className="font-display text-[30px] font-bold tracking-tight">Tem cartão de crédito?</h1>
          <p className="mt-1 mb-5 text-[15px] text-muted">Para acompanhar a fatura e as parcelas.</p>
          {allBanks && <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar banco ou loja" className={cx(inputClass, "mb-3")} />}
          <div className={cx("grid grid-cols-4 gap-2", allBanks && "max-h-[300px] overflow-y-auto")}>
            {(allBanks ? BANKS.filter(([n]) => n.toLowerCase().includes(query.trim().toLowerCase())) : BANKS.slice(0, 8)).map((b) => (
              <button key={b[0]} type="button" onClick={() => setBank(b)}
                className={cx("press flex flex-col items-center gap-1.5 rounded-2xl border-2 bg-surface p-2.5 text-center text-[12px] leading-tight font-semibold", bank?.[0] === b[0] ? "border-brand" : "border-transparent")}>
                <span className="h-7 w-10 rounded-md" style={{ background: CARD_COLORS[b[1]] }} />{b[0]}
              </button>
            ))}
            {allBanks && query.trim() && (
              <button type="button" onClick={() => setBank([query.trim().slice(0, 30), "preto"])}
                className={cx("press flex flex-col items-center gap-1.5 rounded-2xl border-2 bg-surface p-2.5 text-[12px] font-semibold", bank?.[0] === query.trim().slice(0, 30) ? "border-brand" : "border-transparent")}>
                <span className="h-7 w-10 rounded-md" style={{ background: CARD_COLORS.preto }} />Usar “{query.trim().slice(0, 12)}”
              </button>
            )}
          </div>
          {!allBanks && <button type="button" onClick={() => setAllBanks(true)} className="press mt-3 w-full rounded-2xl bg-surface py-3 text-[14px] font-semibold text-brand">Ver todos os bancos e lojas</button>}
          {bank && (
            <div className="mt-5 grid grid-cols-3 gap-3">
              <Field label="Fecha dia"><input inputMode="numeric" value={closing} onChange={(e) => setClosing(e.target.value.replace(/\D/g, "").slice(0, 2))} className={inputClass} placeholder="3" /></Field>
              <Field label="Vence dia"><input inputMode="numeric" value={due} onChange={(e) => setDue(e.target.value.replace(/\D/g, "").slice(0, 2))} className={inputClass} placeholder="10" /></Field>
              <Field label="Limite"><input inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value)} className={inputClass} placeholder="5000" /></Field>
            </div>
          )}
          {error && <p className="mt-4 text-[14px] font-semibold text-negative">{error}</p>}
          <div className="flex-1" />
          <div className="mt-8 grid gap-2.5">
            <Button disabled={!cardValid} onClick={() => { setWithCard(true); setStep(3); }}>Continuar</Button>
            <Button variant="ghost" onClick={() => { setWithCard(false); setStep(3); }}>Não tenho cartão</Button>
          </div>
        </>
      )}
    </main>
  );
}
