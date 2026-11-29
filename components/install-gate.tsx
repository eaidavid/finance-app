"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Copy, MoreVertical, PlusSquare, Share } from "lucide-react";

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Platform = "ios-safari" | "ios-other" | "android" | null;

function detect(): Platform {
  const ua = navigator.userAgent;
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return null;
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  if (ios) return /CriOS|FxiOS|EdgiOS|Instagram|FBAN|FBAV|Line|WhatsApp/.test(ua) ? "ios-other" : "ios-safari";
  if (/Android/.test(ua)) return "android";
  return null; // Desktop browsers keep working in the browser.
}

/**
 * On phones the app only runs installed: opened in the browser, it shows how to
 * add Grana to the home screen instead of the app.
 */
export function InstallGate({ children }: { children: ReactNode }) {
  const [platform, setPlatform] = useState<Platform>(null);
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    // Platform is only knowable in the browser, after hydration.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlatform(detect());
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as BeforeInstallPromptEvent); };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  if (!platform) return <>{children}</>;

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === "accepted") setInstalled(true);
    setPrompt(null);
  }

  async function copyLink() {
    try { await navigator.clipboard.writeText(window.location.origin); setCopied(true); } catch { setCopied(false); }
  }

  return (
    <div className="fixed inset-0 z-[100] flex flex-col overflow-y-auto bg-bg px-6 pt-[calc(env(safe-area-inset-top)+40px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <div className="flex flex-col items-center text-center">
        <img src="/icons/icon-192.png" alt="" className="h-20 w-20 rounded-[24px] shadow-[0_12px_28px_rgba(14,124,90,.3)]" />
        <h1 className="font-display mt-6 text-[30px] leading-tight font-bold tracking-tight">Instale o Grana</h1>
        <p className="mt-2 text-[15px] text-muted">{installed ? "Pronto! Abra o Grana pela tela inicial do celular." : "Ele funciona como app no seu celular: abre em tela cheia e fica na tela inicial."}</p>
      </div>

      {!installed && (
        <div className="mt-8 flex flex-col gap-3">
          {platform === "ios-safari" && (
            <>
              <Step n={1} icon={<Share size={20} />} text={<>Toque em <b>Compartilhar</b> na barra do Safari</>} />
              <Step n={2} icon={<PlusSquare size={20} />} text={<>Escolha <b>Adicionar à Tela de Início</b></>} />
              <Step n={3} icon={<img src="/icons/icon-192.png" alt="" className="h-5 w-5 rounded-md" />} text={<>Abra o <b>Grana</b> pela tela inicial</>} />
            </>
          )}
          {platform === "ios-other" && (
            <>
              <Step n={1} icon={<Copy size={20} />} text={<>Copie o link e abra no <b>Safari</b></>} />
              <Step n={2} icon={<Share size={20} />} text={<>No Safari, toque em <b>Compartilhar</b> e em <b>Adicionar à Tela de Início</b></>} />
              <button type="button" onClick={copyLink} className="press mt-2 h-[54px] rounded-2xl bg-brand text-[16px] font-bold text-white">{copied ? "Link copiado" : "Copiar link"}</button>
            </>
          )}
          {platform === "android" && (prompt ? (
            <button type="button" onClick={install} className="press h-[54px] rounded-2xl bg-brand text-[16px] font-bold text-white">Instalar app</button>
          ) : (
            <>
              <Step n={1} icon={<MoreVertical size={20} />} text={<>Toque no menu <b>⋮</b> do navegador</>} />
              <Step n={2} icon={<PlusSquare size={20} />} text={<>Escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b></>} />
              <Step n={3} icon={<img src="/icons/icon-192.png" alt="" className="h-5 w-5 rounded-md" />} text={<>Abra o <b>Grana</b> pela tela inicial</>} />
            </>
          ))}
        </div>
      )}
    </div>
  );
}

function Step({ n, icon, text }: { n: number; icon: ReactNode; text: ReactNode }) {
  return (
    <div className="flex items-center gap-3.5 rounded-[20px] bg-surface p-4">
      <span className="font-display grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand text-[14px] font-bold text-white">{n}</span>
      <span className="flex-1 text-[15px]">{text}</span>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-soft text-ink">{icon}</span>
    </div>
  );
}
