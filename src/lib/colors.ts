// CSS-05: Tailwind only generates classes it can read in full, so colour variants
// are spelled out here instead of being built as `text-${color}-400`.
export const COLOR = {
  emerald: { text: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', hoverBg: 'hover:bg-emerald-500/15' },
  amber: { text: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20', hoverBg: 'hover:bg-amber-500/15' },
  blue: { text: 'text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20', hoverBg: 'hover:bg-blue-500/15' },
  yellow: { text: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20', hoverBg: 'hover:bg-yellow-500/15' },
  orange: { text: 'text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20', hoverBg: 'hover:bg-orange-500/15' },
  purple: { text: 'text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/20', hoverBg: 'hover:bg-purple-500/15' },
  red: { text: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20', hoverBg: 'hover:bg-red-500/15' },
} as const;

export type ColorName = keyof typeof COLOR;

export function color(name: string | undefined) {
  return COLOR[(name as ColorName) ?? 'emerald'] ?? COLOR.emerald;
}
