/**
 * Design Lab L1 data — UX-03 `visual_identity_contract.md` §4–§7.
 * Hex literals are allowed ONLY in this file (documentation data for the Lab); components render
 * colours through the `swatch` utility classes. The lint rule for hex excludes `lib/design-lab/**`.
 */

export type ColorToken = {
  name: string;
  hex: string;
  role: string;
  /** Static utility class — written out in full so Tailwind can see it. */
  swatch: string;
  note?: string;
};

export const COLOR_TOKENS: readonly ColorToken[] = [
  { name: "paper", hex: "#F8FAFC", role: "background", swatch: "bg-paper" },
  { name: "surface", hex: "#FFFFFF", role: "card, popover, primary-foreground", swatch: "bg-surface" },
  { name: "ink", hex: "#0F172A", role: "foreground", swatch: "bg-ink" },
  { name: "ink-2", hex: "#475569", role: "secondary-foreground", swatch: "bg-ink-2" },
  { name: "muted", hex: "#64748B", role: "muted-foreground, input border", swatch: "bg-muted" },
  { name: "line", hex: "#E2E8F0", role: "border", swatch: "bg-line" },
  { name: "line-strong", hex: "#CBD5E1", role: "outline buttons, dividers", swatch: "bg-line-strong" },
  { name: "cobalt", hex: "#3370FF", role: "ring, accents, charts", swatch: "bg-cobalt", note: "not for text" },
  { name: "cobalt-ink", hex: "#1D4ED8", role: "primary, links", swatch: "bg-cobalt-ink" },
  { name: "cobalt-deep", hex: "#1E40AF", role: "primary hover", swatch: "bg-cobalt-deep" },
  { name: "cobalt-soft", hex: "#EBF1FF", role: "accent", swatch: "bg-cobalt-soft" },
  { name: "amber-ink", hex: "#B45309", role: "warning text", swatch: "bg-amber-ink" },
  { name: "amber-soft", hex: "#FEF3C7", role: "warning fill", swatch: "bg-amber-soft" },
  { name: "ok", hex: "#15803D", role: "success", swatch: "bg-ok" },
  { name: "ok-soft", hex: "#DCFCE7", role: "success fill", swatch: "bg-ok-soft" },
  { name: "warn", hex: "#B45309", role: "warning", swatch: "bg-warn" },
  { name: "warn-soft", hex: "#FEF9C3", role: "warning fill", swatch: "bg-warn-soft" },
  { name: "danger", hex: "#DC2626", role: "destructive", swatch: "bg-danger" },
  { name: "danger-soft", hex: "#FEE2E2", role: "error fill", swatch: "bg-danger-soft" },
  { name: "penalty", hex: "#1E3A8A", role: "post-MVP, reserved", swatch: "bg-penalty" },
  { name: "penalty-soft", hex: "#E0E7FF", role: "post-MVP, reserved", swatch: "bg-penalty-soft" },
  { name: "tier-1", hex: "#EA580C", role: "post-MVP, reserved", swatch: "bg-tier-1" },
  { name: "tier-2", hex: "#94A3B8", role: "post-MVP, reserved", swatch: "bg-tier-2" },
  { name: "tier-3", hex: "#EAB308", role: "post-MVP, reserved", swatch: "bg-tier-3" },
  { name: "gold", hex: "#EAB308", role: "lesson leader accent (border)", swatch: "bg-gold", note: "decor only, not text" },
  { name: "gold-soft", hex: "#FDF0B8", role: "lesson leader row fill", swatch: "bg-gold-soft" },
  { name: "gold-ink", hex: "#854D0E", role: "lesson leader icon", swatch: "bg-gold-ink" },
];

export type ContrastPair = {
  /** Foreground (text / icon) token and hex. */
  fg: { name: string; hex: string };
  bg: { name: string; hex: string };
  /** Ratio documented in UX-03 §5 — the Lab recomputes it and flags drift. */
  documented: number;
  /** Required minimum for the pair's use (4.5 text, 3 non-text / large). */
  required: 4.5 | 3;
  usage: string;
};

const H = Object.fromEntries(COLOR_TOKENS.map((token) => [token.name, token.hex]));
const pick = (name: string) => ({ name, hex: H[name] ?? "#000000" });

export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  { fg: pick("ink"), bg: pick("paper"), documented: 17.06, required: 4.5, usage: "body text on page" },
  { fg: pick("ink"), bg: pick("surface"), documented: 17.85, required: 4.5, usage: "body text on card" },
  { fg: pick("ink-2"), bg: pick("surface"), documented: 7.58, required: 4.5, usage: "secondary text" },
  { fg: pick("muted"), bg: pick("surface"), documented: 4.76, required: 4.5, usage: "captions; field border (3:1)" },
  { fg: pick("muted"), bg: pick("paper"), documented: 4.55, required: 4.5, usage: "captions on page" },
  { fg: pick("cobalt-ink"), bg: pick("cobalt-soft"), documented: 5.92, required: 4.5, usage: "active item" },
  { fg: pick("surface"), bg: pick("cobalt-ink"), documented: 6.7, required: 4.5, usage: "primary button" },
  { fg: pick("surface"), bg: pick("cobalt-deep"), documented: 8.72, required: 4.5, usage: "primary button hover" },
  { fg: pick("ok"), bg: pick("surface"), documented: 5.02, required: 4.5, usage: "success text" },
  { fg: pick("danger"), bg: pick("surface"), documented: 4.83, required: 4.5, usage: "field error" },
  { fg: pick("ink"), bg: pick("danger-soft"), documented: 14.61, required: 4.5, usage: "error banner text (D-8)" },
  { fg: pick("surface"), bg: pick("penalty"), documented: 10.36, required: 4.5, usage: "penalty button (reserved)" },
  { fg: pick("ink"), bg: pick("gold-soft"), documented: 15.59, required: 4.5, usage: "lesson leader row text (D-16)" },
  { fg: pick("ink-2"), bg: pick("gold-soft"), documented: 6.62, required: 4.5, usage: "lesson leader secondary text" },
  { fg: pick("gold-ink"), bg: pick("gold-soft"), documented: 5.98, required: 4.5, usage: "lesson leader icon" },
  { fg: pick("cobalt-ink"), bg: pick("gold-soft"), documented: 5.85, required: 4.5, usage: "link inside leader row" },
];

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** WCAG 2.1 contrast ratio of two `#RRGGBB` colours. */
export function contrastRatio(fgHex: string, bgHex: string): number {
  const [a, b] = [luminance(fgHex), luminance(bgHex)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export const TYPE_SCALE = [
  { role: "Page title (h1)", classes: "font-display text-[1.75rem] sm:text-[2.125rem] font-medium leading-[1.1]", spec: "28 → 34 px", sample: "Домашнее задание" },
  { role: "Section title (h2)", classes: "font-display text-[1.25rem] font-medium leading-snug", spec: "20 px", sample: "Проверка работ" },
  { role: "Login hero (h1)", classes: "font-display text-[2.25rem] font-medium leading-[1.05] tracking-[-0.015em]", spec: "36 px", sample: "Вход" },
  { role: "Large number (score)", classes: "font-display text-3xl tabular-nums", spec: "30 px", sample: "128" },
  { role: "KPI tile number", classes: "font-display text-2xl tabular-nums", spec: "24 px", sample: "7.4" },
  { role: "Body", classes: "text-base", spec: "18 px", sample: "Ученик сдал работу вовремя." },
  { role: "Caption", classes: "text-sm text-muted", spec: "15.75 px", sample: "Группа «Ковчег», 12 ноября" },
  { role: "Button", classes: "text-base font-medium", spec: "18 px", sample: "Сохранить" },
] as const;

export const SHAPES = [
  { name: "Field / button (default)", classes: "rounded-lg h-9", spec: "rounded-lg · h-9 (40.5 px)" },
  { name: "Compact control (tables)", classes: "rounded-lg h-8", spec: "rounded-lg · h-8 (36 px)" },
  { name: "Touch primary", classes: "rounded-lg h-11", spec: "rounded-lg · h-11 (49.5 px)" },
  { name: "Card", classes: "rounded-xl border border-line bg-surface", spec: "rounded-xl · border line · no shadow" },
  { name: "Bottom sheet", classes: "rounded-t-2xl", spec: "rounded-t-2xl · max-h-[92dvh]" },
  { name: "Floating panel", classes: "rounded-xl border border-line bg-surface shadow-float", spec: "border + single shadow" },
] as const;

export const MOTION = [
  { name: "ease-out-soft", spec: "cubic-bezier(0.22, 1, 0.36, 1)", duration: "100–300 ms" },
  { name: "motion-reduce", spec: "no scale / panel transitions", duration: "—" },
  { name: "reduce-transparency", spec: "no backdrop blur", duration: "—" },
] as const;

export type SpaceToken = {
  /** CSS variable declared in `:root` of `globals.css`. */
  variable: `--space-${string}`;
  /** Tailwind namespace entry in `@theme inline` (`--spacing-*`). */
  theme: `--spacing-${string}`;
  /** Utility written out in full so Tailwind can see it. */
  utility: string;
  /** rem on mobile / on `md+` / on `lg+` (same value repeated when it does not change). */
  rem: readonly [string, string, string];
  /** px at the 18 px root, same order as `rem`. */
  px: readonly [string, string, string];
  role: string;
};

/** UX-03 §7а / ADR-022 §4.2. The Lab recomputes nothing here: `tokens.test.ts` checks `globals.css`. */
export const SPACE_TOKENS: readonly SpaceToken[] = [
  { variable: "--space-hint", theme: "--spacing-hint", utility: "gap-hint", rem: ["0.45", "0.45", "0.45"], px: ["8.1", "8.1", "8.1"], role: "word → «?», icon → text in a button" },
  { variable: "--space-label", theme: "--spacing-label", utility: "mb-label", rem: ["0.35", "0.35", "0.35"], px: ["6.3", "6.3", "6.3"], role: "label → field" },
  { variable: "--space-chip", theme: "--spacing-chip", utility: "gap-chip", rem: ["0.45", "0.45", "0.45"], px: ["8.1", "8.1", "8.1"], role: "chain of chips / tabs / buttons, both axes" },
  { variable: "--space-stack", theme: "--spacing-stack", utility: "gap-stack", rem: ["0.9", "0.9", "0.9"], px: ["16.2", "16.2", "16.2"], role: "between blocks inside a card, between form fields" },
  { variable: "--space-card", theme: "--spacing-card", utility: "p-card", rem: ["0.9", "1.35", "1.35"], px: ["16.2", "24.3", "24.3"], role: "card → card, card padding" },
  { variable: "--space-card-sm", theme: "--spacing-card-sm", utility: "p-card-sm", rem: ["0.65", "0.65", "0.65"], px: ["11.7", "11.7", "11.7"], role: "compact record card padding on mobile lists (bricks, lesson table)" },
  { variable: "--space-section", theme: "--spacing-section", utility: "py-section", rem: ["1.8", "2.2", "2.2"], px: ["32.4", "39.6", "39.6"], role: "section → section of a page" },
  { variable: "--space-page-x", theme: "--spacing-page", utility: "px-page", rem: ["0.9", "1.35", "1.8"], px: ["16.2", "24.3", "32.4"], role: "side padding of the shell container" },
];

export type ControlHeight = {
  variable: "--control-h" | "--control-h-compact" | "--control-h-touch";
  rem: string;
  px: string;
  utility: string;
  role: string;
};

/** UX-03 D-9 / D-14, ADR-022 §4.3. */
export const CONTROL_HEIGHTS: readonly ControlHeight[] = [
  { variable: "--control-h", rem: "2.25", px: "40.5", utility: "h-9", role: "field, Select, DateField, button" },
  { variable: "--control-h-compact", rem: "2", px: "36", utility: "h-8", role: "filters, tables; minimum interactive size" },
  { variable: "--control-h-touch", rem: "2.75", px: "49.5", utility: "h-11", role: "primary action below md" },
];
