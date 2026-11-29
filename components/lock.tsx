"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Delete, Fingerprint, Lock } from "lucide-react";
import { cx } from "./ui";

// Local app lock. The PIN never leaves the phone: only its SHA-256 hash is kept.
const PIN_KEY = "grana_pin";
const BIO_KEY = "grana_bio";
const AWAY_MS = 60_000;

function read(key: string) { try { return localStorage.getItem(key); } catch { return null; } }
function write(key: string, v: string | null) { try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, v); } catch {} }

export async function hashPin(pin: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`grana:${pin}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const lockSettings = {
  hasPin: () => Boolean(read(PIN_KEY)),
  hasBio: () => Boolean(read(BIO_KEY)),
  setPin: async (pin: string | null) => { write(PIN_KEY, pin ? await hashPin(pin) : null); if (!pin) write(BIO_KEY, null); },
  bioAvailable: async () => {
    try { return Boolean(window.PublicKeyCredential) && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; }
  },
  /** Registers the phone's fingerprint / Face ID as a local unlock. */
  enableBio: async () => {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: "GRANA" },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: "grana", displayName: "GRANA" },
      pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required", residentKey: "discouraged" }, timeout: 60000,
    } }) as PublicKeyCredential | null;
    if (!cred) return false;
    write(BIO_KEY, btoa(String.fromCharCode(...new Uint8Array(cred.rawId))));
    return true;
  },
  disableBio: () => write(BIO_KEY, null),
};

async function askBio() {
  const id = read(BIO_KEY);
  if (!id) return false;
  try {
    const raw = Uint8Array.from(atob(id), (c) => c.charCodeAt(0));
    const ok = await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: "public-key", id: raw }], userVerification: "required", timeout: 60000 } });
    return Boolean(ok);
  } catch { return false; }
}

/** Covers the app with the PIN screen on open and after a minute in the background. */
export function LockGate({ children }: { children: ReactNode }) {
  const [locked, setLocked] = useState(() => lockSettings.hasPin());

  useEffect(() => {
    let away = 0;
    const onVis = () => {
      if (document.visibilityState === "hidden") away = Date.now();
      else if (away && Date.now() - away > AWAY_MS && lockSettings.hasPin()) setLocked(true);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  return <>{locked ? <LockScreen onUnlock={() => setLocked(false)} /> : children}</>;
}

function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [pin, setPin] = useState("");
  const [wrong, setWrong] = useState(false);
  const bio = lockSettings.hasBio();

  useEffect(() => { if (bio) askBio().then((ok) => ok && onUnlock()); }, [bio, onUnlock]);

  async function press(k: string) {
    if (k === "del") { setPin((p) => p.slice(0, -1)); return; }
    const next = (pin + k).slice(0, 4);
    setPin(next);
    setWrong(false);
    if (next.length === 4) {
      if ((await hashPin(next)) === read(PIN_KEY)) onUnlock();
      else { setWrong(true); navigator.vibrate?.(120); setTimeout(() => setPin(""), 350); }
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-bg px-8">
      <span className="grid h-14 w-14 place-items-center rounded-[18px] bg-brand-soft text-brand"><Lock size={26} /></span>
      <p className="font-display text-[20px] font-bold">{wrong ? "PIN errado" : "Digite seu PIN"}</p>
      <div className={cx("flex gap-4", wrong && "animate-[shake_.3s]")}>
        {[0, 1, 2, 3].map((i) => <span key={i} className={cx("h-3.5 w-3.5 rounded-full", i < pin.length ? (wrong ? "bg-negative" : "bg-ink") : "bg-line")} />)}
      </div>
      <div className="grid w-full max-w-[280px] grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "bio", "0", "del"].map((k) => k === "bio" ? (
          bio ? <button key={k} type="button" aria-label="Usar digital" onClick={() => askBio().then((ok) => ok && onUnlock())} className="press grid h-16 place-items-center rounded-full text-brand"><Fingerprint size={28} /></button> : <span key={k} />
        ) : (
          <button key={k} type="button" aria-label={k === "del" ? "Apagar" : k} onClick={() => press(k)}
            className={cx("press font-display grid h-16 place-items-center rounded-full text-[26px] font-semibold", k !== "del" && "bg-surface")}>
            {k === "del" ? <Delete size={24} /> : k}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Two-step PIN creation used in Perfil. */
export function PinSetup({ onDone }: { onDone: () => void }) {
  const [first, setFirst] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");

  async function press(k: string) {
    if (k === "del") { setPin((p) => p.slice(0, -1)); return; }
    const next = (pin + k).slice(0, 4);
    setPin(next);
    setError("");
    if (next.length < 4) return;
    if (!first) { setFirst(next); setPin(""); return; }
    if (next !== first) { setError("Os PINs não batem. Comece de novo."); setFirst(""); setPin(""); return; }
    await lockSettings.setPin(next);
    onDone();
  }

  return (
    <div className="flex flex-col items-center gap-5">
      <p className="text-[15px] font-semibold">{first ? "Repita o PIN" : "Crie um PIN de 4 números"}</p>
      <div className="flex gap-4">{[0, 1, 2, 3].map((i) => <span key={i} className={cx("h-3.5 w-3.5 rounded-full", i < pin.length ? "bg-ink" : "bg-line")} />)}</div>
      {error && <p className="text-[14px] font-semibold text-negative">{error}</p>}
      <div className="grid w-full max-w-[280px] grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((k, i) => k === "" ? <span key={i} /> : (
          <button key={k} type="button" aria-label={k === "del" ? "Apagar" : k} onClick={() => press(k)}
            className={cx("press font-display grid h-14 place-items-center rounded-full text-[24px] font-semibold", k !== "del" && "bg-surface")}>
            {k === "del" ? <Delete size={22} /> : k}
          </button>
        ))}
      </div>
    </div>
  );
}
