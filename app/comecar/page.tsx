"use client";

import { useState } from "react";
import { Briefcase, Check, FileText, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { IncomeType } from "@/lib/types";
import { Button, Chip, Field, cx, inputClass } from "@/components/ui";
import { CARD_COLORS } from "@/components/icons";

const TYPES: { value: IncomeType; title: string; subtitle: string; Icon: typeof Briefcase; bg: string; fg: string }[] = [
  { value: "clt", title: "CLT", subtitle: "Salário, 13º e férias", Icon: Briefcase, bg: "#E6F4ED", fg: "#0E7C5A" },
  { value: "pj", title: "PJ / Autônomo", subtitle: "Notas, DAS e pró-labore", Icon: FileText, bg: "#E8EEFB", fg: "#3B5BDB" },
  { value: "ambos", title: "Os dois", subtitle: "CLT + renda extra", Icon: Wallet, bg: "#FDF0E6", fg: "#D9480F" },
];
const PAYDAYS = [["1", "1º"], ["5util", "5º dia útil"], ["15", "15"], ["20", "20"]] as const;
const BANKS: [string, string][] = [["Nubank", "roxo"], ["Itaú", "laranja"], ["Inter", "laranja"], ["C6", "preto"], ["Bradesco", "vermelho"], ["Santander", "vermelho"], ["Caixa", "azul"], ["BB", "azul"]];

export default function Comecar() {
  const [step, setStep] = useState(1);
  const [type, setType] = useState<IncomeType>("clt");
  const [salaryCents, setSalaryCents] = useState(0);
  const [payday, setPayday] = useState("5util");
  const [bank, setBank] = useState<[string, string] | null>(null);
  const [closing, setClosing] = useState("");
  const [due, setDue] = useState("");
  const [limit, setLimit] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const salaryText = (salaryCents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });
  const cardValid = bank && Number(closing) >= 1 && Number(closing) <= 31 && Number(due) >= 1 && Number(due) <= 31;

  async function finish(withCard: boolean) {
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
    window.location.assign(new URL("/", window.location.href));
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-6 pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <div className="mb-7 flex gap-1.5">
        <span className="h-1 flex-1 rounded-full bg-brand" />
        <span className={cx("h-1 flex-1 rounded-full", step === 2 ? "bg-brand" : "bg-line")} />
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

          <div className="flex-1" />
          <Button className="mt-8" onClick={() => setStep(2)}>Continuar</Button>
        </>
      ) : (
        <>
          <h1 className="font-display text-[30px] font-bold tracking-tight">Tem cartão de crédito?</h1>
          <p className="mt-1 mb-5 text-[15px] text-muted">Para acompanhar a fatura e as parcelas.</p>
          <div className="grid grid-cols-4 gap-2">
            {BANKS.map((b) => (
              <button key={b[0]} type="button" onClick={() => setBank(b)}
                className={cx("press flex flex-col items-center gap-1.5 rounded-2xl border-2 bg-surface p-2.5 text-[12px] font-semibold", bank?.[0] === b[0] ? "border-brand" : "border-transparent")}>
                <span className="h-7 w-10 rounded-md" style={{ background: CARD_COLORS[b[1]] }} />{b[0]}
              </button>
            ))}
          </div>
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
            <Button disabled={busy || !cardValid} onClick={() => finish(true)}>{busy ? "Preparando..." : "Começar"}</Button>
            <Button variant="ghost" disabled={busy} onClick={() => finish(false)}>Não tenho cartão</Button>
          </div>
        </>
      )}
    </main>
  );
}
