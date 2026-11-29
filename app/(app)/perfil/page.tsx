"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bell, Briefcase, EyeOff, Fingerprint, Lock, Users, Shapes, CalendarClock, ChevronRight, CreditCard, FileText, KeyRound, LogOut, ShieldCheck, Smartphone, Target, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CategoryManager } from "@/components/categories";
import { PinSetup, lockSettings } from "@/components/lock";
import { reminders } from "@/lib/reminders";
import { badges, earnedBefore } from "@/lib/achievements";
import { Award, Flame, PenLine, Sun, Trophy, CircleCheck, Shield } from "lucide-react";
import { splitBalances } from "@/lib/selectors";
import { useFinance } from "@/lib/store";
import { money, parseMoney } from "@/lib/format";
import type { IncomeType } from "@/lib/types";
import { Button, Chip, ConfirmButton, Field, Group, PageHeader, Row, Section, Sheet, cx, inputClass } from "@/components/ui";

const INCOME_LABEL: Record<IncomeType, string> = { clt: "CLT", pj: "PJ / Autônomo", ambos: "CLT + PJ" };
const PAYDAY_LABEL: Record<string, string> = { "1": "dia 1º", "5util": "5º dia útil", "15": "dia 15", "20": "dia 20" };

function RowIcon({ children, bg, fg }: { children: React.ReactNode; bg: string; fg: string }) {
  return <span data-tint className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px]" style={{ background: bg, color: fg }}>{children}</span>;
}

const BADGE_ICON: Record<string, typeof Award> = { pen: PenLine, flame: Flame, sun: Sun, target: Target, check: CircleCheck, card: CreditCard, shield: Shield, trophy: Trophy, users: Users };

const chevron = <ChevronRight size={18} className="text-subtle" />;

export default function Perfil() {
  const { profile, email, cards, recurrings, goals, signOut, transactions, hidden, setHidden, notify, budgets } = useFinance();
  const [earned] = useState(earnedBefore);
  const list = badges({ transactions, goals, cards, budgets, recurrings }).map((b) => ({ ...b, done: b.done || earned.includes(b.id) }));
  const [splits, setSplits] = useState(false);
  const [pinSheet, setPinSheet] = useState(false);
  const [hasPin, setHasPin] = useState(() => lockSettings.hasPin());
  const [remind, setRemind] = useState(() => reminders.enabled());
  const owed = splitBalances(transactions).reduce((a, b) => a + b.total, 0);
  const [editing, setEditing] = useState(false);
  const [install, setInstall] = useState(false);
  const [password, setPassword] = useState(false);
  const [cats, setCats] = useState(false);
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

      <Section tour="conquistas" title={`Conquistas · ${list.filter((b) => b.done).length}/${list.length}`}>
        <div className="grid grid-cols-3 gap-2.5">
          {list.map((b) => {
            const Icon = BADGE_ICON[b.icon] ?? Award;
            return (
              <div key={b.id} className={cx("flex flex-col items-center rounded-[20px] bg-surface px-2 py-3.5 text-center", !b.done && "opacity-60")}>
                <span className={cx("grid h-12 w-12 place-items-center rounded-full", b.done ? "bg-[#FFF4DB] text-[#B7700B]" : "bg-soft text-subtle")}><Icon size={22} /></span>
                <p className="mt-2 text-[12.5px] leading-tight font-bold">{b.title}</p>
                <p className="mt-0.5 text-[11px] leading-tight text-muted">{b.done ? "conquistado" : b.hint}</p>
              </div>
            );
          })}
        </div>
      </Section>

      <Section tour="renda" title="Minha renda">
        <Group>
          <Row onClick={() => setEditing(true)} left={<RowIcon bg="#E6F4ED" fg="#0E7C5A"><Wallet size={19} /></RowIcon>}
            title={profile.income_type === "pj" ? "Pró-labore" : "Salário líquido"} subtitle={PAYDAY_LABEL[profile.payday] ?? `dia ${profile.payday}`}
            right={<span className="flex items-center gap-1 text-[15px] font-semibold">{money(profile.salary)}{chevron}</span>} />
          <Row onClick={() => setEditing(true)} left={<RowIcon bg="#E8EEFB" fg="#3B5BDB">{profile.income_type === "clt" ? <Briefcase size={19} /> : <FileText size={19} />}</RowIcon>}
            title="Tipo de renda" right={<span className="flex items-center gap-1 text-[14px] text-muted">{INCOME_LABEL[profile.income_type]}{chevron}</span>} />
        </Group>
      </Section>

      <Section tour="organizacao" title="Organização">
        <Group>
          <Link href="/cartoes" className="block"><Row left={<RowIcon bg="#EFEAFB" fg="#6741D9"><CreditCard size={19} /></RowIcon>} title="Cartões" right={<span className="flex items-center gap-1 text-[14px] text-muted">{cards.length}{chevron}</span>} /></Link>
          <Link href="/planejar?aba=fixas" className="block"><Row left={<RowIcon bg="#FFF4DB" fg="#B7700B"><CalendarClock size={19} /></RowIcon>} title="Contas fixas" right={<span className="flex items-center gap-1 text-[14px] text-muted">{recurrings.length}{chevron}</span>} /></Link>
          <Row onClick={() => setCats(true)} left={<RowIcon bg="#E3F5F3" fg="#0B7285"><Shapes size={19} /></RowIcon>} title="Categorias" right={chevron} />
          <Row onClick={() => setSplits(true)} left={<RowIcon bg="#FFF0F6" fg="#C2255C"><Users size={19} /></RowIcon>} title="Dividir contas"
            right={<span className="flex items-center gap-1 text-[14px] text-muted">{owed > 0 ? money(owed, { cents: false }) : ""}{chevron}</span>} />
          <Link href="/planejar?aba=metas" className="block"><Row left={<RowIcon bg="#E6F4ED" fg="#0E7C5A"><Target size={19} /></RowIcon>} title="Metas" right={<span className="flex items-center gap-1 text-[14px] text-muted">{goals.length}{chevron}</span>} /></Link>
        </Group>
      </Section>

      {profile.role === "admin" && (
        <Section title="Administração">
          <Group>
            <Link href="/admin" className="block"><Row left={<RowIcon bg="#0F1A14" fg="#FFFFFF"><ShieldCheck size={19} /></RowIcon>} title="Painel admin" right={chevron} /></Link>
          </Group>
        </Section>
      )}

      <Section tour="privacidade" title="Privacidade e avisos">
        <Group>
          <Row onClick={() => setHidden(!hidden)} left={<RowIcon bg="#EEF1EE" fg="#4E5A53"><EyeOff size={19} /></RowIcon>} title="Modo discreto" right={<Switch on={hidden} />} />
          <Row onClick={() => setPinSheet(true)} left={<RowIcon bg="#E8EEFB" fg="#3B5BDB"><Lock size={19} /></RowIcon>} title="Bloqueio com PIN" right={<span className="flex items-center gap-1 text-[14px] text-muted">{hasPin ? "ativo" : "desligado"}{chevron}</span>} />
          <Row onClick={async () => {
            if (remind) { reminders.disable(); setRemind(false); return; }
            const ok = await reminders.enable();
            setRemind(ok);
            notify(ok ? "Lembretes ligados: avisamos no dia e na véspera." : "Permita notificações nas configurações do celular.");
          }} left={<RowIcon bg="#FFF4DB" fg="#B7700B"><Bell size={19} /></RowIcon>} title="Lembretes de contas" right={<Switch on={remind} />} />
        </Group>
      </Section>

      <Section title="App">
        <Group>
          <Row onClick={() => setPassword(true)} left={<RowIcon bg="#EEF1EE" fg="#4E5A53"><KeyRound size={19} /></RowIcon>} title="Alterar senha" right={chevron} />
          <Row onClick={() => setInstall(true)} left={<RowIcon bg="#E7F5FF" fg="#1971C2"><Smartphone size={19} /></RowIcon>} title="Instalar no celular" right={chevron} />
          <Row onClick={signOut} left={<RowIcon bg="#FDECE8" fg="#D9442E"><LogOut size={19} /></RowIcon>} title={<span className="text-negative">Sair</span>} />
        </Group>
      </Section>

      <Sheet open={editing} onClose={() => setEditing(false)} title="Minha renda">
        {editing && <IncomeForm onDone={() => setEditing(false)} />}
      </Sheet>

      <Sheet open={cats} onClose={() => setCats(false)} title="Categorias">
        {cats && <CategoryManager />}
      </Sheet>

      <Sheet open={password} onClose={() => setPassword(false)} title="Alterar senha">
        {password && <PasswordForm onDone={() => setPassword(false)} />}
      </Sheet>

      <Sheet open={splits} onClose={() => setSplits(false)} title="Dividir contas">
        {splits && <SplitList />}
      </Sheet>

      <Sheet open={pinSheet} onClose={() => setPinSheet(false)} title="Bloqueio com PIN">
        {pinSheet && <PinSettings hasPin={hasPin} onChange={(v) => { setHasPin(v); if (v) setPinSheet(false); }} />}
      </Sheet>

      <Sheet open={install} onClose={() => setInstall(false)} title="Instalar no celular">
        <div className="flex flex-col gap-3 text-[15px]">
          <Group className="p-4"><b>iPhone (Safari)</b><p className="mt-1 text-muted">Toque em Compartilhar e depois em Adicionar à Tela de Início.</p></Group>
          <Group className="p-4"><b>Android (Chrome)</b><p className="mt-1 text-muted">Toque no menu ⋮ e depois em Instalar app.</p></Group>
          <Group className="p-4"><b>Atalho de gasto rápido</b><p className="mt-1 text-muted">No Android, segure o ícone do Grana e escolha Gasto rápido. Dá para arrastar o atalho para a tela.</p></Group>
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
  const [tax, setTax] = useState(profile?.tax_pct ? String(profile.tax_pct) : "");
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <Field label="Seu nome"><input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} /></Field>
      <div className="flex gap-2">{(Object.keys(INCOME_LABEL) as IncomeType[]).map((t) => <Chip key={t} active={type === t} onClick={() => setType(t)}>{INCOME_LABEL[t]}</Chip>)}</div>
      <Field label="Valor líquido por mês (R$)"><input inputMode="decimal" value={salary} onChange={(e) => setSalary(e.target.value)} className={inputClass} /></Field>
      <div className="flex flex-wrap gap-2">{Object.entries(PAYDAY_LABEL).map(([k, l]) => <Chip key={k} active={payday === k} onClick={() => setPayday(k)}>{l}</Chip>)}</div>
      {type !== "clt" && (
        <Field label="Guardar para impostos (% do que entra)">
          <input inputMode="decimal" value={tax} onChange={(e) => setTax(e.target.value.replace(/[^\d,.]/g, "").slice(0, 5))} className={inputClass} placeholder="Ex.: 6 (Simples/DAS)" />
        </Field>
      )}
      <Button disabled={busy} onClick={async () => {
        setBusy(true);
        const pct = Math.min(Math.max(Number(tax.replace(",", ".")) || 0, 0), 50);
        try { await updateProfile({ name: name.trim(), income_type: type, salary: parseMoney(salary), payday, tax_pct: type === "clt" ? 0 : pct }); onDone(); } catch { setBusy(false); }
      }}>Salvar</Button>
    </div>
  );
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function save() {
    setBusy(true);
    setError("");
    const { error } = await createClient().auth.updateUser({ password: value });
    setBusy(false);
    if (error) { setError(/different/i.test(error.message) ? "Use uma senha diferente da atual." : "Não deu certo. Tente de novo."); return; }
    setDone(true);
    setTimeout(onDone, 1200);
  }

  return (
    <div className="flex flex-col gap-4">
      <Field label="Nova senha"><input type="password" autoComplete="new-password" minLength={8} value={value} onChange={(e) => setValue(e.target.value)} className={inputClass} placeholder="Mínimo 8 caracteres" /></Field>
      {error && <p className="text-[14px] font-semibold text-negative">{error}</p>}
      {done && <p className="text-[14px] font-semibold text-brand">Senha alterada.</p>}
      <Button disabled={busy || value.length < 8 || done} onClick={save}>Salvar senha</Button>
    </div>
  );
}

function Switch({ on }: { on: boolean }) {
  return (
    <span className={cx("relative inline-block h-[30px] w-[50px] rounded-full transition-colors", on ? "bg-brand" : "bg-line")}>
      <span className={cx("absolute top-[3px] h-6 w-6 rounded-full bg-white shadow transition-all", on ? "left-[23px]" : "left-[3px]")} />
    </span>
  );
}

function SplitList() {
  const { transactions, updateTransaction } = useFinance();
  const list = splitBalances(transactions);
  if (!list.length) return <p className="px-1 pb-2 text-[15px] text-muted">Nada a acertar. Para dividir, abra um gasto e preencha &quot;Dividir com alguém&quot;.</p>;
  return (
    <div className="flex flex-col gap-3">
      {list.map((p) => (
        <Group key={p.name} className="p-4">
          <div className="flex items-center justify-between">
            <div><p className="text-[16px] font-bold">{p.name}</p><p className="text-[13px] text-muted">{p.items.length} gasto{p.items.length > 1 ? "s" : ""} · te deve</p></div>
            <p className="font-display text-[20px] font-bold text-brand">{money(p.total)}</p>
          </div>
          <div className="mt-3">
            <Button variant="ghost" onClick={async () => { try { for (const t of p.items) await updateTransaction(t.id, { split_settled: true }); } catch {} }}>Já acertamos</Button>
          </div>
        </Group>
      ))}
    </div>
  );
}

function PinSettings({ hasPin, onChange }: { hasPin: boolean; onChange: (v: boolean) => void }) {
  const [bio, setBio] = useState(() => lockSettings.hasBio());
  const [canBio, setCanBio] = useState(false);
  const { notify } = useFinance();
  useEffect(() => { lockSettings.bioAvailable().then(setCanBio); }, []);
  if (!hasPin) return <PinSetup onDone={() => { onChange(true); notify("PIN ativado."); }} />;
  return (
    <div className="flex flex-col gap-3">
      {canBio && (
        <Group><Row onClick={async () => {
          if (bio) { lockSettings.disableBio(); setBio(false); return; }
          try { const ok = await lockSettings.enableBio(); setBio(ok); } catch { notify("Não deu para ativar a digital neste celular."); }
        }} left={<span className="grid h-9 w-9 place-items-center rounded-[11px] bg-brand-soft text-brand"><Fingerprint size={19} /></span>} title="Desbloquear com digital / Face ID" right={<Switch on={bio} />} /></Group>
      )}
      <ConfirmButton onConfirm={async () => { await lockSettings.setPin(null); onChange(false); }}>Desligar bloqueio</ConfirmButton>
    </div>
  );
}
