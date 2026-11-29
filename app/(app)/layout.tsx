"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FinanceProvider, useFinance } from "@/lib/store";
import { TabBar } from "@/components/tab-bar";
import { AddSheet } from "@/components/add-sheet";
import { Toast } from "@/components/ui";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <FinanceProvider>
      <Shell>{children}</Shell>
    </FinanceProvider>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const { loading, profile, toast } = useFinance();
  const router = useRouter();
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!loading && profile && !profile.onboarded) router.replace("/comecar");
  }, [loading, profile, router]);

  if (loading || !profile?.onboarded) return <Splash />;

  return (
    <div className="mx-auto min-h-dvh max-w-[480px] px-5 pt-[calc(env(safe-area-inset-top)+12px)] pb-[calc(env(safe-area-inset-bottom)+110px)]">
      {children}
      <TabBar onAdd={() => setAdding(true)} />
      <AddSheet open={adding} onClose={() => setAdding(false)} />
      <Toast message={toast} />
    </div>
  );
}

function Splash() {
  return (
    <div className="grid min-h-dvh place-items-center">
      <img src="/icons/icon-192.png" alt="Grana" className="h-16 w-16 animate-pulse rounded-[20px]" />
    </div>
  );
}
