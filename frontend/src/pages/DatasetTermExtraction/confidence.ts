import type { SourceTerm } from "@/types";

export function getUnsureIds(terms: SourceTerm[]): Set<number> {
  const scored = terms.filter((t) => t.score != null);
  scored.sort((a, b) => Math.abs((a.score as number) - 0.5) - Math.abs((b.score as number) - 0.5));
  const half = Math.ceil(scored.length / 2);
  return new Set(scored.slice(0, half).map((t) => t.id));
}

export function formatScore(score?: number | null): string {
  return score == null ? "" : `${Math.round(score * 100)}%`;
}