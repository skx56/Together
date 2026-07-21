/** Shared palette for space accents. */
export const SPACE_COLORS = [
  "#2f5d50",
  "#3d6b8c",
  "#8a4b3b",
  "#6b4f8a",
  "#b85c38",
  "#2a6f6f",
  "#8b5a2b",
  "#4a6741",
  "#9c3d54",
  "#3f5a8c",
  "#5c6b3a",
  "#7a3e5c",
  "#2f4f6f",
  "#a65d3b",
  "#4d5c7a",
  "#6e3b3b",
  "#3b6e5a",
  "#5a4a7a",
  "#7a6b3b",
  "#2f5d7a",
  "#8c5a6e",
  "#456b3d",
  "#6b3d4a",
  "#3d5a6b",
] as const;

export type SpaceColor = (typeof SPACE_COLORS)[number];

const KIND_DEFAULT: Record<string, SpaceColor> = {
  family: "#2f5d50",
  friends: "#8a4b3b",
  work: "#3d6b8c",
  clubs: "#6b4f8a",
};

export function isSpaceColor(value: unknown): value is SpaceColor {
  return typeof value === "string" && (SPACE_COLORS as readonly string[]).includes(value);
}

export function defaultSpaceColor(kind?: string): SpaceColor {
  return KIND_DEFAULT[kind || "family"] || SPACE_COLORS[0];
}

/** Pick a palette color least used among existing spaces. */
export function pickDistinctColor(used: string[], kind?: string): SpaceColor {
  const counts = new Map<string, number>();
  for (const c of SPACE_COLORS) counts.set(c, 0);
  for (const c of used) {
    if (counts.has(c)) counts.set(c, (counts.get(c) || 0) + 1);
  }
  let best: SpaceColor = defaultSpaceColor(kind);
  let bestCount = Infinity;
  for (const c of SPACE_COLORS) {
    const n = counts.get(c) || 0;
    if (n < bestCount) {
      best = c;
      bestCount = n;
    }
  }
  return best;
}

export function contrastOn(hex: string): "#ffffff" | "#1c1b19" {
  const h = hex.replace("#", "");
  if (h.length !== 6) return "#ffffff";
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62 ? "#1c1b19" : "#ffffff";
}
