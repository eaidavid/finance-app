"use client";

import { X } from "lucide-react";
import { TourButton } from "./tour";
import { useEffect, useState, type ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function PageHeader({ title, action, help = true }: { title: string; action?: ReactNode; help?: boolean }) {
  return (
    <header className="flex items-center justify-between pt-2 pb-4">
      <h1 className="font-display text-[30px] font-bold tracking-tight">{title}</h1>
      <div className="flex gap-2.5">{help && <TourButton />}{action}</div>
    </header>
  );
}

export function IconButton({ children, onClick, label, className }: { children: ReactNode; onClick?: () => void; label: string; className?: string }) {
  return (
    <button type="button" aria-label={label} onClick={onClick}
      className={cx("press grid h-11 w-11 place-items-center rounded-2xl bg-surface text-ink", className)}>
      {children}
    </button>
  );
}

export function Section({ title, action, children, className, tour }: { title?: string; action?: ReactNode; children: ReactNode; className?: string; tour?: string }) {
  return (
    <section data-tour={tour} className={cx("mt-6", className)}>
      {title && (
        <div className="mb-2 flex items-center justify-between px-1">
          <h2 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Group({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("overflow-hidden rounded-[20px] bg-surface", className)}>{children}</div>;
}

export function Row({ left, title, subtitle, right, onClick }: { left?: ReactNode; title: ReactNode; subtitle?: ReactNode; right?: ReactNode; onClick?: () => void }) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag type={onClick ? "button" : undefined} onClick={onClick}
      className={cx("relative flex w-full items-center gap-3 px-4 py-3 text-left [&+&]:before:absolute [&+&]:before:top-0 [&+&]:before:right-0 [&+&]:before:left-[68px] [&+&]:before:h-px [&+&]:before:bg-line", onClick && "press")}>
      {left}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{title}</span>
        {subtitle && <span className="block truncate text-[13px] text-muted">{subtitle}</span>}
      </span>
      {right}
    </Tag>
  );
}

export function Segmented<T extends string>({ options, value, onChange, className }: { options: { value: T; label: string; tone?: string }[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <div className={cx("flex rounded-[14px] bg-soft p-[3px]", className)} role="tablist">
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={o.value === value} onClick={() => onChange(o.value)}
          className={cx("flex-1 rounded-[11px] py-2 text-[14px] font-semibold transition-colors", o.value === value ? "bg-surface shadow-[0_1px_3px_rgba(0,0,0,.08)]" : "text-muted")}
          style={o.value === value && o.tone ? { color: o.tone } : undefined}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ active, children, onClick }: { active?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick}
      className={cx("press inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13.5px] font-semibold whitespace-nowrap",
        active ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink")}>
      {children}
    </button>
  );
}

export function Bar({ value, danger }: { value: number; danger?: boolean }) {
  return (
    <div className="h-[7px] overflow-hidden rounded-full bg-soft">
      <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.min(Math.max(value, 0), 1) * 100}%`, background: danger ? "var(--negative)" : "var(--brand)" }} />
    </div>
  );
}

export function Ring({ value, size = 76 }: { value: number; size?: number }) {
  const v = Math.min(Math.max(value, 0), 1);
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="15" fill="none" stroke="var(--soft)" strokeWidth="4.5" />
      <circle cx="18" cy="18" r="15" fill="none" stroke={value > 1 ? "var(--negative)" : "var(--brand)"} strokeWidth="4.5"
        strokeDasharray={`${v * 94.2} 100`} strokeLinecap="round" transform="rotate(-90 18 18)" />
    </svg>
  );
}

export function Button({ children, onClick, disabled, variant = "primary", type = "button", className }: { children: ReactNode; onClick?: () => void; disabled?: boolean; variant?: "primary" | "ghost" | "danger"; type?: "button" | "submit"; className?: string }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={cx("press h-[54px] w-full rounded-2xl text-[16px] font-bold disabled:opacity-40",
        variant === "primary" && "bg-brand text-white",
        variant === "ghost" && "bg-soft text-ink",
        variant === "danger" && "bg-[#FDECE8] text-negative", className)}>
      {children}
    </button>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block px-1 text-[13px] font-semibold text-muted">{label}</span>
      {children}
    </label>
  );
}

export const inputClass = "h-[52px] w-full rounded-2xl bg-surface px-4 text-[16px] font-medium outline-none ring-brand focus:ring-2";

/** Bottom sheet, the native pattern for quick forms. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" aria-label="Fechar" className="animate-fade absolute inset-0 bg-[rgba(15,26,20,.45)]" onClick={onClose} />
      <div className="animate-sheet relative max-h-[92dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[28px] bg-bg px-5 pt-2 pb-[calc(env(safe-area-inset-bottom)+20px)]">
        <div className="mx-auto mb-3 h-[5px] w-10 rounded-full bg-line" />
        {title && (
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-[22px] font-bold">{title}</h2>
            <button type="button" aria-label="Fechar" onClick={onClose} className="press grid h-9 w-9 place-items-center rounded-xl bg-soft"><X size={18} /></button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export function Empty({ icon, title, action }: { icon: ReactNode; title: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[20px] bg-surface px-6 py-8 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-soft text-brand">{icon}</span>
      <p className="text-[15px] font-semibold">{title}</p>
      {action}
    </div>
  );
}

/** Digit-by-digit money keypad: typing 3,1,2,4,5 gives 312,45. */
export function Keypad({ cents, onChange }: { cents: number; onChange: (cents: number) => void }) {
  const press = (k: string) => {
    if (k === "del") onChange(Math.floor(cents / 10));
    else if (k === "00") onChange(Math.min(cents * 100, 99999999999));
    else onChange(Math.min(cents * 10 + Number(k), 99999999999));
  };
  return (
    <div className="grid grid-cols-3 rounded-[20px] bg-surface py-1">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "del"].map((k) => (
        <button key={k} type="button" onClick={() => press(k)} aria-label={k === "del" ? "Apagar" : k}
          className="press font-display h-[52px] text-[24px] font-semibold">
          {k === "del" ? "⌫" : k}
        </button>
      ))}
    </div>
  );
}

/** Destructive button that needs a second tap, so nothing is deleted by accident. */
export function ConfirmButton({ children, onConfirm, disabled }: { children: ReactNode; onConfirm: () => Promise<void> | void; disabled?: boolean }) {
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = window.setTimeout(() => setArmed(false), 3000);
    return () => window.clearTimeout(t);
  }, [armed]);
  return (
    <Button variant="danger" disabled={disabled || busy} onClick={async () => {
      if (!armed) { setArmed(true); return; }
      setBusy(true);
      try { await onConfirm(); } catch { setBusy(false); setArmed(false); }
    }}>
      {armed ? "Toque de novo para confirmar" : children}
    </Button>
  );
}

export function Toast({ toast }: { toast: { message: string; action?: { label: string; run: () => void } } | null }) {
  if (!toast) return null;
  return (
    <div role="status" className={cx("animate-fade fixed inset-x-4 top-[calc(env(safe-area-inset-top)+12px)] z-[60] mx-auto flex max-w-[440px] items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-[14px] font-semibold text-white shadow-lg", !toast.action && "justify-center text-center")}>
      <span className="flex-1">{toast.message}</span>
      {toast.action && <button type="button" onClick={toast.action.run} className="press -my-1 rounded-full bg-brand px-3.5 py-1.5 text-[13px] font-bold text-[#fff]">{toast.action.label}</button>}
    </div>
  );
}
