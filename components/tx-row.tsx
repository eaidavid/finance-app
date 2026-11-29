"use client";

import { useState } from "react";
import { useFinance } from "@/lib/store";
import { dayLabel, money } from "@/lib/format";
import { METHOD_LABEL, type Transaction } from "@/lib/types";
import { CategoryIcon } from "./icons";
import { Button, Row, Sheet } from "./ui";

export function TxRow({ tx, showDate = true }: { tx: Transaction; showDate?: boolean }) {
  const { categoryById, cards, deleteTransaction } = useFinance();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const cat = categoryById(tx.category_id);
  const card = cards.find((c) => c.id === tx.card_id);
  const income = tx.type === "income";
  const via = card ? `${card.name}` : METHOD_LABEL[tx.method];
  const parcel = tx.installments_total ? ` · ${tx.installment_number}/${tx.installments_total}` : "";
  const subtitle = [showDate ? dayLabel(tx.date) : null, via + parcel].filter(Boolean).join(" · ");

  return (
    <>
      <Row
        onClick={() => setOpen(true)}
        left={<CategoryIcon icon={cat?.icon ?? (income ? "in" : "tag")} color={cat?.color ?? "gray"} size={38} />}
        title={tx.description || cat?.name || "Lançamento"}
        subtitle={subtitle}
        right={<span className={`text-[15px] font-semibold whitespace-nowrap ${income ? "text-brand" : ""}`}>{income ? "+ " : "− "}{money(tx.amount)}</span>}
      />
      <Sheet open={open} onClose={() => setOpen(false)} title="Lançamento">
        <div className="mb-5 flex flex-col items-center gap-2 text-center">
          <CategoryIcon icon={cat?.icon ?? "tag"} color={cat?.color ?? "gray"} size={56} />
          <p className="text-[15px] font-semibold">{tx.description || cat?.name}</p>
          <p className={`font-display text-[34px] font-bold ${income ? "text-brand" : ""}`}>{income ? "+ " : "− "}{money(tx.amount)}</p>
          <p className="text-[14px] text-muted">{[cat?.name, dayLabel(tx.date), via + parcel].filter(Boolean).join(" · ")}</p>
        </div>
        <Button variant="danger" disabled={busy} onClick={async () => { setBusy(true); await deleteTransaction(tx.id); setOpen(false); }}>
          {tx.installment_group ? "Apagar todas as parcelas" : "Apagar lançamento"}
        </Button>
      </Sheet>
    </>
  );
}
