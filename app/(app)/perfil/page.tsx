"use client";

import Link from "next/link";
import { useState } from "react";
import { Briefcase, CalendarClock, ChevronRight, CreditCard, FileText, LogOut, Smartphone, Target, Wallet } from "lucide-react";
import { useFinance } from "@/lib/store";
import { money } from "@/lib/format";
import type { IncomeType } from "@/lib/types";
import { Button, Chip, Field, Group, PageHeader, Row, Section, Sheet, inputClass } from "@/components/ui";

const INCOME_LABEL: Record<IncomeType, string> = { clt: "CLT", pj: "PJ / Autônomo", ambos: "CLT + PJ" };
const PAYDAY_LABEL: Record<string, string> = { "1": "dia 1º", "5util": "5º dia útil", "15": "dia 15", "20": "dia 20" };

function RowIcon({ children, bg, fg }: { children: React.ReactNode; bg: string; fg: string }) {
  return <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px]" style={{ background: bg, color: fg }}>{children}</span>;
}

const chevron = <ChevronRight size={18} className="text-subtle" />;

export default function Perfil() {
  const { profile, email, cards, recurrings, goals, signOut } = useFinance();
  const [editing, setEditing] = useState(false);
  const [install, setInstall] = useState(false);
  if (!profile) return null;
  const initial = (profile.name.trim()[0] ?? "?").toUpperCase();

  return (
    <>
      <PageHeader title="Perfil" />

      <div className="flex items-center gap-4 rounded-[24px] bg-surface p-4">
        <span className="font-display grid h-16 w-16 place-items-center rounded-[20px] bg-brand-soft text-[26px] font-bold text-brand">{initial}</span>
        <div className="min-w-0 flex-1">
          <p className="font-display truncate text-[20px] font-bold">{profile.name || "Sem nome"}</p>
          <p className="truncate text-[14px] text-muted">{email}</p>
          <span className="mt-1.5 inline-block rounded-full bg-brand-soft px-2.5 py-0.5 text-[12px] font-bold text-brand">{INCOME_LABEL[profile.income_type]}</span>
        </div>
      </div>

      <Section title="Minha renda">
        <Group>
          <Row onClick={() => setEditing(true)} left={<RowIcon bg="#E6F4ED" fg="#0E7C5A"><Wallet size={19} /></RowIcon>}
            title={profile.income_type === "pj" ? "Pró-labore" : "Salário líquido"} subtitle={PAYDAY_LABEL[profile.payday] ?? `dia ${profile.payday}`}
            right={<span className="flex items-center gap-1 text-[15px] font-semibold">{money(profile.salary)}{chevron}</span>} />
          <Row onClick={() => setEditing(true)} left={<RowIcon bg="#E8EEFB" fg="#3B5BDB">{profile.income_type === "clt" ? <Briefcase size={19} /> : <FileText size={19} />}</RowIcon>}
            title="Tipo de renda" right={<span className="flex items-center gap-1 text-[14px] text-muted">{INCOME_LABEL[profile.income_type]}{chevron}</span>} />
        </Group>
      </Section>

      <Section title="Organização">
        <Group>
          <Link href="/cartoes" className="block"><Row left={<RowIcon bg="#EFEAFB" fg="#6741D9"><CreditCard size={19} /></RowIcon>} title="Cartões" right={<span className="flex items-center gap-1 text-[14px] text-muted">{cards.length}{chevron}</span>} /></Link>
          <Link href="/planejar?aba=fixas" className="block"><Row left={<RowIcon bg="#FFF4DB" fg="#B7700B"><CalendarClock size={19} /></RowIcon>} title="Contas fixas" right={<span className="flex items-center gap-1 text-[14px] text-muted">{recurrings.length}{chevron}</span>} /></Link>
          <Link href="/planejar?aba=metas" className="block"><Row left={<RowIcon bg="#E6F4ED" fg="#0E7C5A"><Target size={19} /></RowIcon>} title="Metas" right={<span className="flex items-center gap-1 text-[14px] text-muted">{goals.length}{chevron}</span>} /></Link>
        </Group>
      </Section>

      <Section title="App">
        <Group>
          <Row onClick={() => setInstall(true)} left={<RowIcon bg="#E7F5FF" fg="#1971C2"><Smartphone size={19} /></RowIcon>} title="Instalar no celular" right={chevron} />
          <Row onClick={signOut} left={<RowIcon bg="#FDECE8" fg="#D9442E"><LogOut size={19} /></RowIcon>} title={<span className="text-negative">Sair</span>} />
        </Group>
      </Section>

      <Sheet open={editing} onClose={() => setEditing(false)} title="Minha renda">
        {editing && <IncomeForm onDone={() => setEditing(false)} />}
      </Sheet>

      <Sheet open={install} onClose={() => setInstall(false)} title="Instalar no celular">
        <div className="flex flex-col gap-3 text-[15px]">
          <Group className="p-4"><b>iPhone (Safari)</b><p className="mt-1 text-muted">Toque em Compartilhar e depois em Adicionar à Tela de Início.</p></Group>
          <Group className="p-4"><b>Android (Chrome)</b><p className="mt-1 text-muted">Toque no menu ⋮ e depois em Instalar app.</p></Group>
        </div>
      </Sheet>
    </>
  );
}

function IncomeForm({ onDone }: { onDone: () => void }) {
  const { profile, updateProfile } = useFinance();
  const [name, setName] = useState(profile?.name ?? "");
  const [type, setType] = useState<IncomeType>(profile?.income_type ?? "clt");
  const [salary, setSalary] = useState(profile ? String(profile.salary) : "");
  const [payday, setPayday] = useState(profile?.payday ?? "5util");
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <Field label="Seu nome"><input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} /></Field>
      <div className="flex gap-2">{(Object.keys(INCOME_LABEL) as IncomeType[]).map((t) => <Chip key={t} active={type === t} onClick={() => setType(t)}>{INCOME_LABEL[t]}</Chip>)}</div>
      <Field label="Valor líquido por mês (R$)"><input inputMode="decimal" value={salary} onChange={(e) => setSalary(e.target.value)} className={inputClass} /></Field>
      <div className="flex flex-wrap gap-2">{Object.entries(PAYDAY_LABEL).map(([k, l]) => <Chip key={k} active={payday === k} onClick={() => setPayday(k)}>{l}</Chip>)}</div>
      <Button disabled={busy} onClick={async () => {
        setBusy(true);
        await updateProfile({ name: name.trim(), income_type: type, salary: Number(salary.replace(/\./g, "").replace(",", ".")) || 0, payday });
        onDone();
      }}>Salvar</Button>
    </div>
  );
}
