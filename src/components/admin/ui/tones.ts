/** Cores do painel (opção B): cada tipo de número/etiqueta tem um tom. */
export type Tone = "green" | "teal" | "blue" | "amber" | "red" | "neutral";

export const TONE: Record<Tone, { bg: string; ink: string; bar: string }> = {
  green: { bg: "bg-tint-green", ink: "text-tint-green-ink", bar: "bg-tint-green-ink" },
  teal: { bg: "bg-tint-teal", ink: "text-tint-teal-ink", bar: "bg-tint-teal-ink" },
  blue: { bg: "bg-tint-blue", ink: "text-tint-blue-ink", bar: "bg-tint-blue-ink" },
  amber: { bg: "bg-tint-amber", ink: "text-tint-amber-ink", bar: "bg-tint-amber-ink" },
  red: { bg: "bg-tint-red", ink: "text-tint-red-ink", bar: "bg-tint-red-ink" },
  neutral: { bg: "bg-card", ink: "text-ink", bar: "bg-ink" },
};
