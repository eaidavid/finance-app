"use client";

import { useRef, useState } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { CARD_COLORS, CategoryIcon } from "@/components/icons";
import { cx } from "@/components/ui";

const SLIDES = [
  { title: "Saiba quanto pode gastar por dia", text: "O app desconta as contas do mês e mostra o seu limite. Sem caderno.", art: <SobrouArt /> },
  { title: "Lançou, tá anotado", text: "Pix, débito, crédito ou boleto em poucos toques.", art: <LancarArt /> },
  { title: "Fatura e parcela sem susto", text: "Veja a fatura do cartão e quanto já está comprometido.", art: <CartaoArt /> },
];

// Remembered by the proxy so returning visitors go straight to sign-in.
function finish(path: "/entrar" | "/entrar?criar=1") {
  document.cookie = "grana_welcome=1; path=/; max-age=31536000; samesite=lax";
  window.location.assign(new URL(path, window.location.href));
}

export default function BemVindo() {
  const [index, setIndex] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const last = index === SLIDES.length - 1;

  function go(i: number) {
    track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" });
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col pt-[calc(env(safe-area-inset-top)+16px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <div className="flex items-center justify-between px-6">
        <span className="flex items-center gap-2">
          <img src="/icons/icon-192.png" alt="" className="h-8 w-8 rounded-[10px]" />
          <span className="font-display text-[20px] font-bold">Grana</span>
        </span>
        {!last && <button type="button" onClick={() => finish("/entrar")} className="text-[15px] font-semibold text-muted">Pular</button>}
      </div>

      <div ref={track} className="no-scrollbar flex flex-1 snap-x snap-mandatory overflow-x-auto"
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {SLIDES.map((s) => (
          <section key={s.title} className="flex w-full shrink-0 snap-center flex-col justify-center px-6">
            <div className="flex min-h-[300px] items-center justify-center">{s.art}</div>
            <h1 className="font-display mt-8 text-[30px] leading-[1.1] font-bold tracking-tight">{s.title}</h1>
            <p className="mt-3 text-[16px] text-muted">{s.text}</p>
          </section>
        ))}
      </div>

      <div className="px-6">
        <div className="mb-6 flex gap-1.5">
          {SLIDES.map((s, i) => <span key={s.title} className={cx("h-1.5 rounded-full transition-all", i === index ? "w-6 bg-brand" : "w-1.5 bg-line")} />)}
        </div>
        {last ? (
          <div className="grid gap-2.5">
            <button type="button" onClick={() => finish("/entrar?criar=1")} className="press h-[54px] rounded-2xl bg-brand text-[16px] font-bold text-white">Criar minha conta</button>
            <button type="button" onClick={() => finish("/entrar")} className="press h-[54px] rounded-2xl bg-soft text-[16px] font-bold">Já tenho conta</button>
          </div>
        ) : (
          <button type="button" onClick={() => go(index + 1)} className="press h-[54px] w-full rounded-2xl bg-ink text-[16px] font-bold text-white">Próximo</button>
        )}
      </div>
    </main>
  );
}

function SobrouArt() {
  return (
    <div className="w-full max-w-[320px] rotate-[-3deg] rounded-[26px] bg-hero p-5 text-white shadow-[0_24px_50px_rgba(15,26,20,.25)]">
      <p className="text-[13px] text-white/70">Sobrou em novembro</p>
      <p className="font-display mt-1 mb-3 text-[34px] font-bold tracking-tight">R$ 1.284<span className="text-white/45">,10</span></p>
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-white/8 px-3 py-2"><p className="flex items-center gap-1 text-[11px] text-white/70"><ArrowDownLeft size={12} color="#69BF98" />Entrou</p><p className="text-[15px] font-bold">R$ 4.850</p></div>
        <div className="rounded-2xl bg-white/8 px-3 py-2"><p className="flex items-center gap-1 text-[11px] text-white/70"><ArrowUpRight size={12} color="#F08C7A" />Saiu</p><p className="text-[15px] font-bold">R$ 3.565</p></div>
      </div>
    </div>
  );
}

function LancarArt() {
  const cats: [string, string, string][] = [["cart", "green", "Mercado"], ["food", "red", "iFood"], ["car", "blue", "Uber"], ["bolt", "amber", "Luz"]];
  return (
    <div className="w-full max-w-[320px] rounded-[26px] bg-surface p-5 shadow-[0_24px_50px_rgba(15,26,20,.12)]">
      <p className="font-display text-center text-[40px] font-bold tracking-tight"><span className="align-top text-[18px] leading-[44px] text-muted">R$ </span>58<span className="text-muted">,90</span></p>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {cats.map(([icon, color, name], i) => (
          <div key={name} className={cx("flex flex-col items-center gap-1 text-[11px] font-semibold", i === 1 && "text-brand")}>
            <span className={cx("rounded-[15px] border-2 p-[2px]", i === 1 ? "border-brand" : "border-transparent")}><CategoryIcon icon={icon} color={color} size={40} /></span>{name}
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-center gap-1.5 text-[12px] font-semibold">
        {["Pix", "Débito", "Crédito"].map((m) => <span key={m} className={cx("rounded-full border px-3 py-1.5", m === "Crédito" ? "border-ink bg-ink text-white" : "border-line")}>{m}</span>)}
      </div>
    </div>
  );
}

function CartaoArt() {
  return (
    <div className="relative h-[230px] w-full max-w-[320px]">
      <div className="absolute top-6 left-6 h-[180px] w-[280px] rotate-[8deg] rounded-[22px] opacity-70" style={{ background: CARD_COLORS.laranja }} />
      <div className="absolute top-2 left-0 h-[190px] w-[290px] rotate-[-4deg] rounded-[22px] p-5 text-white shadow-[0_24px_50px_rgba(76,29,122,.35)]" style={{ background: CARD_COLORS.roxo }}>
        <p className="font-display text-[17px] font-bold">Nubank</p>
        <p className="mt-6 text-[12px] text-white/75">Fatura atual · vence 10/12</p>
        <p className="font-display text-[28px] font-bold">R$ 1.920,40</p>
        <div className="mt-2 h-1.5 rounded-full bg-white/20"><div className="h-full w-2/5 rounded-full bg-white" /></div>
        <p className="mt-1.5 text-[11px] text-white/80">Geladeira · parcela 4 de 10</p>
      </div>
    </div>
  );
}
