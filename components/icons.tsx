import {
  ArrowDownLeft, ArrowUpRight, Bolt, Briefcase, Car, Diamond, FileText, Gift, GraduationCap, Heart, House,
  Plane, Receipt, Shield, ShoppingBag, ShoppingCart, Tag, Target, TrendingUp, Tv, Utensils, Wallet, type LucideIcon,
} from "lucide-react";

export const ICONS: Record<string, LucideIcon> = {
  cart: ShoppingCart, food: Utensils, car: Car, house: House, bolt: Bolt, heart: Heart, gift: Gift, tv: Tv,
  edu: GraduationCap, bag: ShoppingBag, tag: Tag, brief: Briefcase, wallet: Wallet, pix: Diamond, up: TrendingUp,
  plane: Plane, doc: FileText, receipt: Receipt, target: Target, shield: Shield, in: ArrowDownLeft, out: ArrowUpRight,
};

/** Soft tile background and icon color for each category color name. */
export const TONES: Record<string, { bg: string; fg: string }> = {
  green: { bg: "#E6F4ED", fg: "#0E7C5A" },
  red: { bg: "#FDECE8", fg: "#D9442E" },
  blue: { bg: "#E8EEFB", fg: "#3B5BDB" },
  brown: { bg: "#F3EDE3", fg: "#8A6A3A" },
  amber: { bg: "#FFF4DB", fg: "#B7700B" },
  pink: { bg: "#FCE9F1", fg: "#C2255C" },
  orange: { bg: "#FDF0E6", fg: "#D9480F" },
  violet: { bg: "#EFEAFB", fg: "#6741D9" },
  sky: { bg: "#E7F5FF", fg: "#1971C2" },
  teal: { bg: "#E3F5F3", fg: "#0B7285" },
  gray: { bg: "#EEF1EE", fg: "#4E5A53" },
};

export const CARD_COLORS: Record<string, string> = {
  roxo: "linear-gradient(135deg,#4C1D7A,#8A3FD1)",
  laranja: "linear-gradient(135deg,#C2410C,#F97316)",
  preto: "linear-gradient(135deg,#0F1A14,#3A463F)",
  azul: "linear-gradient(135deg,#1E3A8A,#3B82F6)",
  verde: "linear-gradient(135deg,#065F46,#10B981)",
  vermelho: "linear-gradient(135deg,#9F1239,#E11D48)",
  amarelo: "linear-gradient(135deg,#B45309,#F5B700)",
  ciano: "linear-gradient(135deg,#0E7490,#22B8CF)",
  rosa: "linear-gradient(135deg,#9D174D,#EC4899)",
  prata: "linear-gradient(135deg,#475569,#94A3B8)",
};

export function CategoryIcon({ icon, color, size = 40 }: { icon: string; color: string; size?: number }) {
  const Icon = ICONS[icon] ?? Tag;
  const tone = TONES[color] ?? TONES.gray;
  return (
    <span
      data-tint
      className="grid shrink-0 place-items-center"
      style={{ width: size, height: size, borderRadius: size * 0.32, background: tone.bg, color: tone.fg }}
    >
      <Icon size={size * 0.5} strokeWidth={2} />
    </span>
  );
}
