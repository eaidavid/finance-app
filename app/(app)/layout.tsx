"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FinanceProvider, useFinance } from "@/lib/store";
import { TabBar } from "@/components/tab-bar";
import { AddSheet } from "@/components/add-sheet";
import { Toast } from "@/components/ui";
import { LockGate } from "@/components/lock";
import { TourHost } from "@/components/tour";
import { dailyAllowance, spendable } from "@/lib/selectors";
import { money, today } from "@/lib/format";
import { notifyBills } from "@/lib/reminders";
import { badges } from "@/lib/achievements";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <FinanceProvider>
      <Shell>{children}</Shell>
    </FinanceProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { loading, profile, toast, transactions, recurrings, cards, notify, goals, budgets } = useFinance();
  const router = useRouter();
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!loading && profile && !profile.onboarded) router.replace("/comecar");
  }, [loading, profile, router]);

  // Daily ceiling alert: once a day, the moment today's spending passes the limit.
  const ready = !loading && Boolean(profile?.onboarded);
  const day = ready ? dailyAllowance(spendable(recurrings, transactions, cards, profile).free, transactions) : null;
  const over = Boolean(day?.over && day.spentToday > 0);
  const limit = day?.perDay ?? 0;
  useEffect(() => {
    if (!over) return;
    const key = `grana_over_${today()}`;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, "1"); } catch {}
    navigator.vibrate?.([80, 60, 80]);
    notify(`Passou do limite de hoje (${money(limit, { cents: false })}). Segura o resto do dia!`);
  }, [over, limit, notify]);

  // New badge → one toast. The first run only records what is already unlocked.
  const unlocked = ready ? badges({ transactions, goals, cards, budgets, recurrings }).filter((b) => b.done) : [];
  const unlockedKey = unlocked.map((b) => b.id).join(",");
  useEffect(() => {
    if (!ready) return;
    let seen: string[] | null = null;
    try { seen = JSON.parse(localStorage.getItem("grana_badges") ?? "null"); } catch {}
    const ids = unlockedKey ? unlockedKey.split(",") : [];
    const fresh = seen ? ids.filter((id) => !seen.includes(id)) : [];
    try { localStorage.setItem("grana_badges", JSON.stringify([...new Set([...(seen ?? []), ...ids])])); } catch {}
    if (fresh.length) {
      const b = unlocked.find((x) => x.id === fresh[0]);
      if (b) { navigator.vibrate?.(60); notify(`🏆 Conquista: ${b.title}`); }
    }
  }, [ready, unlockedKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Home-screen shortcut "Gasto rápido" opens the + sheet right away.
  useEffect(() => {
    if (!ready || !window.location.search.includes("lancar=1")) return;
    window.history.replaceState(null, "", window.location.pathname);
    setAdding(true); // eslint-disable-line react-hooks/set-state-in-effect
  }, [ready]);

  useEffect(() => {
    if (ready) notifyBills(recurrings, transactions, cards);
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading || !profile?.onboarded) return <Splash />;

  return (
    <LockGate>
    <div className="mx-auto min-h-dvh max-w-[480px] px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-[calc(env(safe-area-inset-bottom)+110px)]">
      {children}
      <TabBar onAdd={() => setAdding(true)} />
      <AddSheet open={adding} onClose={() => setAdding(false)} />
      <Toast toast={toast} />
      <TourHost />
    </div>
    </LockGate>
  );
}

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <img src="/icons/icon-192.png" alt="Grana" className="h-16 w-16 animate-pulse rounded-[20px]" />
    </div>
  );
}
