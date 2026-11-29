"use client";

import { useState } from "react";
import { CalendarDays, CreditCard, Diamond, Minus, Plus } from "lucide-react";
import { useFinance } from "@/lib/store";
import { addDays, dayLabel, money, today } from "@/lib/format";
import { categoriesOf } from "@/lib/selectors";
import { METHOD_LABEL, type Method } from "@/lib/types";
import { CategoryIcon } from "./icons";
import { Button, Chip, Keypad, Segmented, Sheet, cx, inputClass } from "./ui";

const METHODS: Method[] = ["pix", "debito", "credito", "boleto", "dinheiro"];

export function AddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose}>
      {open && <AddForm onDone={onClose} />}
    </Sheet>
  );
}

function AddForm({ onDone }: { onDone: () => void }) {
  const { categories, cards, addTransaction } = useFinance();
  const [type, setType] = useState<"expense" | "income">("expense");
  const [cents, setCents] = useState(0);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [method, setMethod] = useState<Method>("pix");
  const [cardId, setCardId] = useState<number | null>(cards[0]?.id ?? null);
  const [installments, setInstallments] = useState(1);
  const [date, setDate] = useState(today());
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const list = categoriesOf(categories, type);
  const amount = cents / 100;
  const isCredit = type === "expense" && method === "credito";
  const canSave = amount > 0 && categoryId !== null && (!isCredit || cardId !== null);

  async function save() {
    if (!canSave) return;
    setSaving(true);
    setError("");
    try {
      const category = categories.find((c) => c.id === categoryId);
      await addTransaction({
        type, amount, category_id: categoryId, date, method: type === "income" && method === "credito" ? "pix" : method,
        description: description || category?.name || "",
        card_id: isCredit ? cardId : null,
        installments: isCredit ? installments : 1,
      });
      onDone();
    } catch {
      setError("Não deu para salvar. Confira a internet e tente de novo.");
      setSaving(false);
    }
  }

  const [reais, centavos] = money(amount).replace("R$", "").trim().split(",");

  return (
    <div className="flex flex-col gap-4">
      <Segmented
        value={type}
        onChange={(v) => { setType(v); setCategoryId(null); }}
        options={[{ value: "expense", label: "Despesa", tone: "var(--negative)" }, { value: "income", label: "Receita", tone: "var(--brand)" }]}
      />

      <div className="text-center">
        <span className="font-display align-top text-[22px] leading-[52px] font-semibold text-muted">R$ </span>
        <span className="font-display text-[52px] font-bold tracking-tight">{reais}<span className="text-muted">,{centavos}</span></span>
        {isCredit && installments > 1 && (
          <p className="text-[13px] font-semibold text-muted">{installments}x de {money(amount / installments)}</p>
        )}
      </div>

      <div className="flex justify-center gap-2">
        {[today(), addDays(today(), -1)].map((d) => (
          <Chip key={d} active={date === d} onClick={() => setDate(d)}>{dayLabel(d)}</Chip>
        ))}
        <label className={cx("press inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13.5px] font-semibold",
          date !== today() && date !== addDays(today(), -1) ? "border-ink bg-ink text-white" : "border-line bg-surface")}>
          <CalendarDays size={15} />
          {date !== today() && date !== addDays(today(), -1) ? dayLabel(date) : "Outra data"}
          <input type="date" value={date} max="2099-12-31" onChange={(e) => e.target.value && setDate(e.target.value)} className="sr-only" />
        </label>
      </div>

      <div className="grid grid-cols-4 gap-x-1.5 gap-y-3">
        {list.map((c) => (
          <button key={c.id} type="button" onClick={() => setCategoryId(c.id)}
            className={cx("press flex flex-col items-center gap-1.5 text-[11.5px] leading-tight font-semibold", categoryId === c.id && "text-brand")}>
            <span className={cx("rounded-[17px] border-2 p-[3px]", categoryId === c.id ? "border-brand" : "border-transparent")}>
              <CategoryIcon icon={c.icon} color={c.color} size={44} />
            </span>
            <span className="line-clamp-2 text-center">{c.name}</span>
          </button>
        ))}
      </div>

      {type === "expense" && (
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {METHODS.map((m) => (
            <Chip key={m} active={method === m} onClick={() => setMethod(m)}>
              {m === "pix" && <Diamond size={14} />}
              {m === "credito" && <CreditCard size={14} />}
              {METHOD_LABEL[m]}
            </Chip>
          ))}
        </div>
      )}

      {isCredit && (cards.length === 0 ? (
        <p className="rounded-2xl bg-surface px-4 py-3 text-[14px] text-muted">Cadastre um cartão na aba Cartões para lançar no crédito.</p>
      ) : (
        <div className="flex items-center gap-2">
          <div className="no-scrollbar flex flex-1 gap-2 overflow-x-auto">
            {cards.map((c) => <Chip key={c.id} active={cardId === c.id} onClick={() => setCardId(c.id)}>{c.name}</Chip>)}
          </div>
          <div className="flex items-center gap-1 rounded-full bg-surface p-1">
            <button type="button" aria-label="Menos parcelas" onClick={() => setInstallments((n) => Math.max(1, n - 1))} className="press grid h-8 w-8 place-items-center rounded-full bg-soft"><Minus size={15} /></button>
            <span className="w-9 text-center text-[14px] font-bold">{installments}x</span>
            <button type="button" aria-label="Mais parcelas" onClick={() => setInstallments((n) => Math.min(24, n + 1))} className="press grid h-8 w-8 place-items-center rounded-full bg-soft"><Plus size={15} /></button>
          </div>
        </div>
      ))}

      <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descrição (opcional)" className={inputClass} maxLength={60} />

      <Keypad cents={cents} onChange={setCents} />

      {error && <p className="text-center text-[14px] font-semibold text-negative">{error}</p>}
      <Button onClick={save} disabled={!canSave || saving}>
        {saving ? "Salvando..." : type === "expense" ? "Salvar despesa" : "Salvar receita"}
      </Button>
    </div>
  );
}
