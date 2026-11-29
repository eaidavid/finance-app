"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useFinance } from "@/lib/store";
import type { Category } from "@/lib/types";
import { CategoryIcon, ICONS, TONES } from "./icons";
import { Button, ConfirmButton, Field, Group, Row, Segmented, cx, inputClass } from "./ui";

const ICON_CHOICES = ["cart", "food", "car", "house", "bolt", "heart", "gift", "tv", "edu", "bag", "plane", "receipt", "brief", "wallet", "pix", "up", "doc", "tag"];

export function CategoryManager() {
  const { categories } = useFinance();
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [editing, setEditing] = useState<Category | "new" | null>(null);

  if (editing) return <CategoryForm key={editing === "new" ? "new" : editing.id} item={editing === "new" ? null : editing} kind={kind} onDone={() => setEditing(null)} />;

  return (
    <div className="flex flex-col gap-4">
      <Segmented value={kind} onChange={setKind} options={[{ value: "expense", label: "Despesas" }, { value: "income", label: "Receitas" }]} />
      <Group>
        {categories.filter((c) => c.kind === kind).map((c) => (
          <Row key={c.id} onClick={() => setEditing(c)} left={<CategoryIcon icon={c.icon} color={c.color} size={36} />} title={c.name} />
        ))}
      </Group>
      <Button variant="ghost" onClick={() => setEditing("new")}><span className="inline-flex items-center gap-2"><Plus size={18} />Nova categoria</span></Button>
    </div>
  );
}

function CategoryForm({ item, kind, onDone }: { item: Category | null; kind: "expense" | "income"; onDone: () => void }) {
  const { categories, saveCategory, deleteCategory } = useFinance();
  const [name, setName] = useState(item?.name ?? "");
  const [icon, setIcon] = useState(item?.icon ?? "tag");
  const [color, setColor] = useState(item?.color ?? "green");
  const [busy, setBusy] = useState(false);
  const trimmed = name.trim();
  const duplicate = categories.some((c) => c.kind === (item?.kind ?? kind) && c.id !== item?.id && c.name.toLowerCase() === trimmed.toLowerCase());

  async function save() {
    setBusy(true);
    try { await saveCategory({ id: item?.id, name: trimmed, kind: item?.kind ?? kind, icon, color }); onDone(); } catch { setBusy(false); }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3"><CategoryIcon icon={icon} color={color} size={48} /><b className="text-[17px]">{trimmed || "Nova categoria"}</b></div>
      <Field label="Nome"><input value={name} maxLength={30} onChange={(e) => setName(e.target.value)} className={inputClass} placeholder="Ex.: Pets" /></Field>
      {duplicate && <p className="px-1 text-[13px] font-semibold text-negative">Já existe uma categoria com esse nome.</p>}
      <div className="grid grid-cols-6 gap-2">
        {ICON_CHOICES.map((k) => {
          const Icon = ICONS[k];
          return (
            <button key={k} type="button" aria-label={`Ícone ${k}`} onClick={() => setIcon(k)}
              className={cx("press grid h-11 place-items-center rounded-xl border-2 bg-surface", icon === k ? "border-brand text-brand" : "border-transparent")}><Icon size={20} /></button>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2.5">
        {Object.entries(TONES).map(([k, t]) => (
          <button key={k} type="button" aria-label={`Cor ${k}`} onClick={() => setColor(k)}
            className={cx("press h-9 w-9 rounded-full ring-offset-2 ring-offset-bg", color === k && "ring-2 ring-ink")} style={{ background: t.fg }} />
        ))}
      </div>
      <Button disabled={busy || !trimmed || duplicate} onClick={save}>Salvar categoria</Button>
      <Button variant="ghost" onClick={onDone}>Voltar</Button>
      {item && <ConfirmButton onConfirm={async () => { await deleteCategory(item.id); onDone(); }}>Excluir categoria</ConfirmButton>}
      {item && <p className="px-1 text-center text-[12px] text-muted">Os lançamentos dela ficam sem categoria.</p>}
    </div>
  );
}
