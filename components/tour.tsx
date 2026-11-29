"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { CircleHelp, X } from "lucide-react";
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type Step = { target: string; title: string; text: string };

// One short tour per tab. Targets are elements marked with data-tour="...".
export const TOURS: Record<string, Step[]> = {
  inicio: [
    { target: "livre", title: "Livre para gastar", text: "O que sobra no mês depois das contas que ainda vão vencer." },
    { target: "limite", title: "Limite por dia", text: "Gaste até esse valor por dia e o mês fecha no azul. Não precisa gastar tudo!" },
    { target: "olho", title: "Modo discreto", text: "Esconde os valores quando tiver alguém olhando." },
    { target: "semana", title: "Sua semana", text: "Cada barra é um dia. Vermelho: passou do limite." },
    { target: "pagar", title: "Ainda a pagar", text: "Pagou uma conta? Toque em Paguei e ela sai daqui." },
    { target: "add", title: "Lançar gasto", text: "Toque no + ou escreva rápido, tipo “mercado 52”." },
  ],
  extrato: [
    { target: "busca", title: "Busca", text: "Ache qualquer lançamento pelo nome ou categoria." },
    { target: "mes", title: "Meses", text: "Os meses futuros já mostram as contas fixas previstas." },
    { target: "filtros", title: "Filtros", text: "Filtre por categoria, cartão, forma de pagamento ou valor." },
    { target: "lista", title: "Editar", text: "Toque num lançamento para editar, dividir ou apagar." },
  ],
  cartoes: [
    { target: "carrossel", title: "Seus cartões", text: "Arraste para o lado para trocar de cartão." },
    { target: "simular", title: "Simular compra", text: "Antes de parcelar, veja se cabe no mês e nas próximas faturas." },
    { target: "fatura", title: "Faturas", text: "Use as setas para ver faturas passadas e futuras." },
    { target: "novo-cartao", title: "Novo cartão", text: "Cadastre outro cartão aqui." },
  ],
  planejar: [
    { target: "abas", title: "Planejar", text: "Orçamento por categoria, metas e contas fixas." },
    { target: "conteudo", title: "Comece por aqui", text: "Defina limites e metas. O app avisa quando passar." },
  ],
  perfil: [
    { target: "conquistas", title: "Conquistas", text: "Selos por bons hábitos. Os apagados mostram o que falta." },
    { target: "renda", title: "Sua renda", text: "O salário entra sozinho nas contas fixas. PJ define a % de imposto." },
    { target: "organizacao", title: "Organização", text: "Cartões, contas fixas, categorias e quem te deve." },
    { target: "privacidade", title: "Privacidade e avisos", text: "PIN, modo discreto e lembretes de contas." },
  ],
};

const ROUTES: Record<string, string> = { "/": "inicio", "/extrato": "extrato", "/cartoes": "cartoes", "/planejar": "planejar", "/perfil": "perfil" };
const seenKey = (name: string) => `grana_tour_${name}`;
const SKIP_ALL = "grana_tour_off";

function get(k: string) { try { return localStorage.getItem(k); } catch { return "1"; } }
function set(k: string) { try { localStorage.setItem(k, "1"); } catch {} }

export function skipAllTours() { set(SKIP_ALL); }

export function startTour(name?: string) {
  window.dispatchEvent(new CustomEvent("grana:tour", { detail: name }));
}

/** "?" button that replays the tour of the current screen. */
export function TourButton({ className }: { className?: string }) {
  return (
    <button type="button" aria-label="Como usar esta tela" onClick={() => startTour()}
      className={cx("press grid h-11 w-11 place-items-center rounded-2xl bg-surface text-muted", className)}>
      <CircleHelp size={21} />
    </button>
  );
}

export function TourHost() {
  const path = usePathname();
  const name = ROUTES[path];
  const [steps, setSteps] = useState<Step[] | null>(null);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const open = useCallback((n: string | undefined) => {
    const list = (TOURS[n ?? ""] ?? []).filter((s) => document.querySelector(`[data-tour="${s.target}"]`));
    if (!list.length) return;
    setI(0);
    setSteps(list);
  }, []);

  const close = useCallback(() => {
    if (name) set(seenKey(name));
    setSteps(null);
    setRect(null);
  }, [name]);

  // Replay on demand from any "?" button.
  useEffect(() => {
    const on = (e: Event) => open((e as CustomEvent<string | undefined>).detail ?? name);
    window.addEventListener("grana:tour", on);
    return () => window.removeEventListener("grana:tour", on);
  }, [open, name]);

  // First visit to a tab opens its tour once.
  useEffect(() => {
    if (!name || get(SKIP_ALL) || get(seenKey(name))) return;
    const t = window.setTimeout(() => open(name), 700);
    return () => window.clearTimeout(t);
  }, [name, open]);

  const step = steps?.[i];
  useLayoutEffect(() => {
    if (!step) return;
    const el = document.querySelector(`[data-tour="${step.target}"]`);
    if (!el) return;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    const measure = () => setRect(el.getBoundingClientRect());
    const t = window.setTimeout(measure, 380);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, { passive: true });
    return () => { window.clearTimeout(t); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure); };
  }, [step]);

  if (!steps || !step) return null;
  const last = i === steps.length - 1;
  const pad = 8;
  const below = rect ? window.innerHeight - rect.bottom > 230 : true;

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-label={step.title}>
      {rect ? (
        <div className="pointer-events-none absolute rounded-[22px] transition-all duration-300 ease-out"
          style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2, boxShadow: "0 0 0 9999px rgba(6,12,9,.72), 0 0 0 3px rgba(105,191,152,.9)" }} />
      ) : <div className="absolute inset-0 bg-[rgba(6,12,9,.72)]" />}

      {rect && (
        <div className="animate-fade absolute right-4 left-4 mx-auto max-w-[400px] rounded-[22px] bg-surface p-4 shadow-[0_18px_40px_rgba(0,0,0,.3)]"
          style={below ? { top: rect.bottom + pad + 12 } : { bottom: window.innerHeight - rect.top + pad + 12 }}>
          <div className="flex items-start justify-between gap-3">
            <p className="font-display text-[18px] font-bold">{step.title}</p>
            <button type="button" aria-label="Fechar tutorial" onClick={close} className="press -mt-1 -mr-1 p-1 text-muted"><X size={20} /></button>
          </div>
          <p className="mt-1 text-[15px] leading-snug text-muted">{step.text}</p>
          <div className="mt-4 flex items-center justify-between">
            <div className="flex gap-1.5">{steps.map((s, k) => <span key={s.target} className={cx("h-1.5 rounded-full transition-all", k === i ? "w-5 bg-brand" : "w-1.5 bg-line")} />)}</div>
            <div className="flex gap-2">
              {i > 0 && <button type="button" onClick={() => setI(i - 1)} className="press rounded-full bg-soft px-4 py-2 text-[14px] font-bold">Voltar</button>}
              <button type="button" onClick={() => (last ? close() : setI(i + 1))} className="press rounded-full bg-brand px-4 py-2 text-[14px] font-bold text-white">{last ? "Entendi" : "Próximo"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
