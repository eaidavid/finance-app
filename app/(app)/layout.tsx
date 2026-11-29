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

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <FinanceProvider>
      <Shell>{children}</Shell>
    </FinanceProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { loading, profile, toast, transactions, recurrings, cards, notify } = useFinance();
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
      <Toast message={toast} />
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
