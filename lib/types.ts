export type IncomeType = "clt" | "pj" | "ambos";
export type TxType = "expense" | "income" | "transfer";
export type Method = "pix" | "debito" | "credito" | "boleto" | "dinheiro";

export type Profile = {
  id: string;
  name: string;
  income_type: IncomeType;
  salary: number;
  payday: string;
  onboarded: boolean;
  role: "user" | "admin";
  tax_pct: number;
};

export type Category = {
  id: number;
  name: string;
  kind: "expense" | "income";
  icon: string;
  color: string;
  position: number;
};

export type Account = { id: number; name: string; initial_balance: number };

export type Card = {
  id: number;
  name: string;
  last4: string | null;
  color: string;
  credit_limit: number;
  closing_day: number;
  due_day: number;
};

export type Recurring = {
  id: number;
  description: string;
  type: "expense" | "income";
  amount: number;
  category_id: number | null;
  day: number;
  method: Method;
  active: boolean;
};

export type Transaction = {
  id: number;
  type: TxType;
  amount: number;
  description: string;
  category_id: number | null;
  date: string;
  method: Method;
  account_id: number | null;
  card_id: number | null;
  invoice_month: string | null;
  installment_group: string | null;
  installment_number: number | null;
  installments_total: number | null;
  recurring_id: number | null;
  split_name: string | null;
  split_amount: number | null;
  split_settled: boolean;
};

export type Budget = { id: number; category_id: number; amount: number };

export type Goal = {
  id: number;
  name: string;
  icon: string;
  color: string;
  target: number;
  saved: number;
  deadline: string | null;
};

export const METHOD_LABEL: Record<Method, string> = {
  pix: "Pix",
  debito: "Débito",
  credito: "Crédito",
  boleto: "Boleto",
  dinheiro: "Dinheiro",
};
