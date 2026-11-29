"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button, Field, Segmented, inputClass } from "@/components/ui";

const ERRORS: Record<string, string> = {
  "Invalid login credentials": "E-mail ou senha incorretos.",
  "User already registered": "Este e-mail já tem conta. Entre com sua senha.",
  "Email not confirmed": "Confirme seu e-mail pelo link que enviamos.",
};

export default function Entrar() {
  const [mode, setMode] = useState<"entrar" | "criar">("entrar");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    // Read after hydration: this page is prerendered without query params.
    const params = new URLSearchParams(window.location.search);
    /* eslint-disable react-hooks/set-state-in-effect */
    setConfirmed(params.has("confirmado"));
    if (params.has("criar")) setMode("criar");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const supabase = createClient();
    const result = mode === "entrar"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { data: { name: name.trim() }, emailRedirectTo: `${window.location.origin}/auth/confirmar` } });
    if (result.error) {
      const { message, status } = result.error;
      setError(
        ERRORS[message]
          ?? (status === 429 || /rate limit/i.test(message) ? "Muitos cadastros agora. Espere alguns minutos e tente de novo."
          : /password/i.test(message) ? "A senha precisa ter pelo menos 6 caracteres."
          : /email/i.test(message) && /invalid/i.test(message) ? "Esse e-mail não parece válido."
          : "Não deu certo. Confira a internet e tente de novo."),
      );
      setBusy(false);
      return;
    }
    if (!result.data.session) {
      setSent(true);
      setBusy(false);
      return;
    }
    window.location.assign(new URL("/", window.location.href));
  }

  if (sent) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col items-center justify-center gap-3 px-6 text-center">
        <span className="grid h-16 w-16 place-items-center rounded-[20px] bg-brand-soft text-brand"><MailCheck size={30} /></span>
        <h1 className="font-display text-[26px] font-bold">Confira seu e-mail</h1>
        <p className="text-[15px] text-muted">Enviamos um link para {email}. Toque nele para entrar.</p>
        <button type="button" onClick={() => { setSent(false); setMode("entrar"); }} className="mt-2 text-[15px] font-semibold text-brand">Voltar</button>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-6 pt-[calc(env(safe-area-inset-top)+48px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <div className="flex items-center gap-3">
        <img src="/icons/icon-192.png" alt="" className="h-12 w-12 rounded-[15px]" />
        <span className="font-display text-[26px] font-bold tracking-tight">Grana</span>
      </div>
      <h1 className="font-display mt-6 text-[32px] leading-tight font-bold tracking-tight">Seu dinheiro organizado.<br /><span className="text-brand">Sobra mais todo mês.</span></h1>

      <form onSubmit={submit} className="mt-8 flex flex-col gap-4">
        <Segmented value={mode} onChange={(m) => { setMode(m); setError(""); }} options={[{ value: "entrar", label: "Entrar" }, { value: "criar", label: "Criar conta" }]} />
        {mode === "criar" && (
          <Field label="Seu nome"><input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" className={inputClass} placeholder="Como quer ser chamado" /></Field>
        )}
        <Field label="E-mail"><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={inputClass} placeholder="voce@email.com" /></Field>
        <Field label="Senha">
          <div className="relative">
            <input required type={show ? "text" : "password"} minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === "entrar" ? "current-password" : "new-password"} className={`${inputClass} pr-12`} placeholder="Mínimo 6 caracteres" />
            <button type="button" aria-label={show ? "Esconder senha" : "Mostrar senha"} onClick={() => setShow((v) => !v)} className="absolute top-1/2 right-3 -translate-y-1/2 p-1 text-muted">
              {show ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </Field>
        {confirmed && !error && <p className="rounded-2xl bg-brand-soft px-4 py-3 text-[14px] font-semibold text-brand">E-mail confirmado. Entre com sua senha.</p>}
        {error && <p className="text-[14px] font-semibold text-negative">{error}</p>}
        <Button type="submit" disabled={busy} className="mt-2">{busy ? "Aguarde..." : mode === "entrar" ? "Entrar" : "Criar conta"}</Button>
      </form>
    </main>
  );
}
