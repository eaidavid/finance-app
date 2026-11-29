"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, ChevronLeft, Copy, Plus, ReceiptText, Search, ShieldCheck, UserPlus, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useFinance } from "@/lib/store";
import { dayLabel, isoDate } from "@/lib/format";
import { Button, Chip, Field, Group, IconButton, Row, Section, Sheet, cx, inputClass } from "@/components/ui";

type Stats = { users: number; new_7d: number; active_7d: number; transactions: number; pending: number };
type AdminUser = {
  id: string; name: string; email: string; income_type: string; role: "user" | "admin"; onboarded: boolean;
  created_at: string; last_sign_in_at: string | null; confirmed: boolean; banned: boolean;
  transactions: number; last_activity: string | null;
};
type Filter = "all" | "pending" | "inactive" | "blocked";

const INCOME: Record<string, string> = { clt: "CLT", pj: "PJ", ambos: "CLT + PJ" };
const ERRORS: Record<string, string> = {
  "email already registered": "Esse e-mail já tem conta.",
  "invalid email": "E-mail inválido.",
  "password too short": "A senha precisa ter pelo menos 8 caracteres.",
  "cannot block yourself": "Você não pode bloquear a própria conta.",
  "cannot remove your own admin access": "Você não pode tirar o próprio acesso de admin.",
};

function when(ts: string | null) {
  return ts ? dayLabel(isoDate(new Date(ts))) : "nunca";
}

function tempPassword() {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return `Grana-${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").replace(/(.{4})/, "$1-")}`;
}

export default function Admin() {
  const { profile } = useFinance();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [creating, setCreating] = useState(false);
  const [weekAgo, setWeekAgo] = useState(0);

  const load = useCallback(async () => {
    const [s, u] = await Promise.all([supabase.rpc("admin_stats"), supabase.rpc("admin_users")]);
    if (s.data) setStats(s.data as Stats);
    if (u.data) setUsers((u.data as AdminUser[]).map((x) => ({ ...x, transactions: Number(x.transactions) })));
    setWeekAgo(Date.now() - 7 * 86400000);
  }, [supabase]);

  useEffect(() => {
    if (profile?.role !== "admin") { router.replace("/perfil"); return; }
    // Fetching admin data from the browser client after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [profile, router, load]);

  const list = users.filter((u) => {
    if (filter === "pending" && u.confirmed) return false;
    if (filter === "blocked" && !u.banned) return false;
    if (filter === "inactive" && (!u.last_activity ? false : new Date(u.last_activity).getTime() >= weekAgo)) return false;
    const q = query.trim().toLowerCase();
    return !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  if (profile?.role !== "admin") return null;

  return (
    <>
      <header className="flex items-center justify-between pt-2 pb-4">
        <div className="flex items-center gap-2">
          <IconButton label="Voltar" onClick={() => router.push("/perfil")}><ChevronLeft size={21} /></IconButton>
          <h1 className="font-display text-[30px] font-bold tracking-tight">Admin</h1>
        </div>
        <IconButton label="Criar conta" onClick={() => setCreating(true)}><Plus size={21} /></IconButton>
      </header>

      <div className="grid grid-cols-2 gap-2.5">
        <Stat icon={<Users size={19} />} tone="#0E7C5A" bg="#E6F4ED" label="Usuários" value={stats?.users} hint={stats ? `+${stats.new_7d} na semana` : ""} />
        <Stat icon={<Activity size={19} />} tone="#3B5BDB" bg="#E8EEFB" label="Ativos (7 dias)" value={stats?.active_7d} hint="lançaram algo" />
        <Stat icon={<ReceiptText size={19} />} tone="#6741D9" bg="#EFEAFB" label="Lançamentos" value={stats?.transactions} hint="no total" />
        <Stat icon={<ShieldCheck size={19} />} tone="#B7700B" bg="#FFF4DB" label="Pendentes" value={stats?.pending} hint="sem e-mail confirmado" />
      </div>

      <Section title={`Usuários · ${list.length}`}>
        <div className="relative mb-3">
          <Search size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-subtle" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar por nome ou e-mail" className={`${inputClass} pl-11`} />
        </div>
        <div className="no-scrollbar -mx-5 mb-3 flex gap-2 overflow-x-auto px-5">
          {([["all", "Todos"], ["pending", "Pendentes"], ["inactive", "Sem uso"], ["blocked", "Bloqueados"]] as const).map(([v, l]) => (
            <Chip key={v} active={filter === v} onClick={() => setFilter(v)}>{l}</Chip>
          ))}
        </div>
        <Group>
          {list.map((u) => (
            <Row key={u.id} onClick={() => setSelected(u)}
              left={<Avatar name={u.name || u.email} admin={u.role === "admin"} />}
              title={u.name || u.email}
              subtitle={`${u.email} · ${u.transactions} lanç.`}
              right={<StatusPill user={u} />} />
          ))}
          {list.length === 0 && <p className="px-4 py-6 text-center text-[14px] text-muted">Nenhum usuário aqui.</p>}
        </Group>
      </Section>

      <Sheet open={selected !== null} onClose={() => setSelected(null)} title="Usuário">
        {selected && <UserDetail key={selected.id} user={selected} self={selected.id === profile.id} onChanged={async () => { await load(); setSelected(null); }} />}
      </Sheet>

      <Sheet open={creating} onClose={() => setCreating(false)} title="Criar conta">
        {creating && <CreateUser onDone={async () => { await load(); }} />}
      </Sheet>
    </>
  );
}

function Stat({ icon, tone, bg, label, value, hint }: { icon: React.ReactNode; tone: string; bg: string; label: string; value?: number; hint: string }) {
  return (
    <div className="rounded-[20px] bg-surface p-3.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: bg, color: tone }}>{icon}</span>
      <p className="mt-2.5 text-[13px] text-muted">{label}</p>
      <p className="font-display text-[24px] font-bold">{value ?? "–"}</p>
      <p className="text-[12px] text-subtle">{hint}</p>
    </div>
  );
}

function Avatar({ name, admin }: { name: string; admin: boolean }) {
  return (
    <span className={cx("font-display relative grid h-[38px] w-[38px] shrink-0 place-items-center rounded-[12px] text-[15px] font-bold", admin ? "bg-ink text-white" : "bg-brand-soft text-brand")}>
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

function StatusPill({ user }: { user: AdminUser }) {
  const [label, cls] = user.banned ? ["Bloqueado", "bg-[#FDECE8] text-negative"]
    : !user.confirmed ? ["Pendente", "bg-[#FFF4DB] text-[#B7700B]"]
    : user.role === "admin" ? ["Admin", "bg-ink text-white"]
    : ["Ativo", "bg-brand-soft text-brand"];
  return <span className={cx("shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold", cls)}>{label}</span>;
}

function UserDetail({ user, self, onChanged }: { user: AdminUser; self: boolean; onChanged: () => Promise<void> }) {
  const supabase = useMemo(() => createClient(), []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(fn: string, args: Record<string, unknown>) {
    setBusy(true);
    setError("");
    const { error } = await supabase.rpc(fn, args);
    if (error) { setError(ERRORS[error.message] ?? "Não deu certo. Tente de novo."); setBusy(false); return; }
    await onChanged();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Avatar name={user.name || user.email} admin={user.role === "admin"} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] font-bold">{user.name || "Sem nome"}</p>
          <p className="truncate text-[14px] text-muted">{user.email}</p>
        </div>
        <StatusPill user={user} />
      </div>

      <Group>
        <Row title="Renda" right={<span className="text-[14px] text-muted">{user.onboarded ? INCOME[user.income_type] ?? user.income_type : "cadastro incompleto"}</span>} />
        <Row title="Lançamentos" right={<span className="text-[14px] text-muted">{user.transactions}</span>} />
        <Row title="Último lançamento" right={<span className="text-[14px] text-muted">{when(user.last_activity)}</span>} />
        <Row title="Último acesso" right={<span className="text-[14px] text-muted">{when(user.last_sign_in_at)}</span>} />
        <Row title="Conta criada" right={<span className="text-[14px] text-muted">{when(user.created_at)}</span>} />
      </Group>

      {error && <p className="text-[14px] font-semibold text-negative">{error}</p>}

      {!user.confirmed && <Button disabled={busy} onClick={() => run("admin_confirm_user", { p_user: user.id })}>Aprovar e-mail</Button>}
      {!self && (
        <Button variant="ghost" disabled={busy} onClick={() => run("admin_set_role", { p_user: user.id, p_role: user.role === "admin" ? "user" : "admin" })}>
          {user.role === "admin" ? "Tirar acesso de admin" : "Tornar admin"}
        </Button>
      )}
      {!self && (
        <Button variant={user.banned ? "ghost" : "danger"} disabled={busy} onClick={() => run("admin_set_banned", { p_user: user.id, p_banned: !user.banned })}>
          {user.banned ? "Desbloquear" : "Bloquear acesso"}
        </Button>
      )}
    </div>
  );
}

function CreateUser({ onDone }: { onDone: () => Promise<void> }) {
  const supabase = useMemo(() => createClient(), []);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password] = useState(tempPassword);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(false);
  const [copied, setCopied] = useState(false);

  async function create() {
    setBusy(true);
    setError("");
    const { error } = await supabase.rpc("admin_create_user", { p_name: name, p_email: email, p_password: password });
    setBusy(false);
    if (error) { setError(ERRORS[error.message] ?? "Não deu certo. Tente de novo."); return; }
    setCreated(true);
    await onDone();
  }

  const message = `Sua conta no Grana está pronta!\nEntre em ${typeof window !== "undefined" ? window.location.origin : ""}\nE-mail: ${email}\nSenha: ${password}\nDepois troque a senha em Perfil.`;

  if (created) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand"><UserPlus size={26} /></span>
          <p className="text-[17px] font-bold">Conta criada</p>
          <p className="text-[14px] text-muted">Mande o acesso para a pessoa. Ela troca a senha em Perfil.</p>
        </div>
        <Group className="p-4 text-[14px] whitespace-pre-line">{message}</Group>
        <Button onClick={async () => { try { await navigator.clipboard.writeText(message); setCopied(true); } catch { setCopied(false); } }}>
          <span className="inline-flex items-center gap-2"><Copy size={18} />{copied ? "Copiado" : "Copiar acesso"}</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Field label="Nome"><input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Nome da pessoa" /></Field>
      <Field label="E-mail"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} placeholder="pessoa@email.com" /></Field>
      <Field label="Senha temporária"><div className={`${inputClass} flex items-center font-mono`}>{password}</div></Field>
      {error && <p className="text-[14px] font-semibold text-negative">{error}</p>}
      <Button disabled={busy || !email.trim()} onClick={create}>{busy ? "Criando..." : "Criar conta"}</Button>
    </div>
  );
}
