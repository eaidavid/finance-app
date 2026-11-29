"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard, House, ListOrdered, Plus, Target } from "lucide-react";
import { cx } from "./ui";

const TABS = [
  { href: "/", label: "Início", Icon: House },
  { href: "/extrato", label: "Extrato", Icon: ListOrdered },
  null,
  { href: "/cartoes", label: "Cartões", Icon: CreditCard },
  { href: "/planejar", label: "Planejar", Icon: Target },
] as const;

export function TabBar({ onAdd }: { onAdd: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="Navegação principal"
      className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-40 mx-auto flex h-[68px] max-w-[456px] items-center justify-around rounded-[26px] bg-white/92 px-1.5 shadow-[0_8px_28px_rgba(15,26,20,.12),0_0_0_1px_rgba(15,26,20,.04)] backdrop-blur-xl">
      {TABS.map((tab) =>
        tab === null ? (
          <button key="add" type="button" onClick={onAdd} aria-label="Lançar" data-tour="add"
            className="press grid h-[56px] w-[56px] place-items-center rounded-[19px] bg-brand text-white shadow-[0_8px_18px_rgba(14,124,90,.35)]">
            <Plus size={28} strokeWidth={2.4} />
          </button>
        ) : (
          <Link key={tab.href} href={tab.href} prefetch
            aria-current={path === tab.href ? "page" : undefined}
            className={cx("press flex w-16 flex-col items-center gap-[3px] text-[10.5px] font-semibold", path === tab.href ? "text-brand" : "text-subtle")}>
            <tab.Icon size={23} strokeWidth={path === tab.href ? 2.2 : 1.8} />
            {tab.label}
          </Link>
        ),
      )}
    </nav>
  );
}
