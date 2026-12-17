import type { Concert, Orchestra } from '../types.ts';

export interface OrchestraCrawler {
  /** Must match an id in data/orchestras.json */
  orchestraId: string;
  /** Human-readable name for logs and source status */
  name: string;
  /** Whether this crawler is active (disabled templates are skipped cleanly) */
  enabled: boolean;
  /** Fetches and normalizes concerts for this orchestra */
  collect(orchestra: Orchestra, updatedAt: string): Promise<Concert[]>;
}

/**
 * Normalizes Korean date strings like "2026.12.24", "2026-12-24", or "2026년 12월 24일"
 * into YYYY-MM-DD format.
 */
export function normalizeKoreanDate(raw: string): string | null {
  const match = raw.match(/(\d{4})[.\-년\s]+(\d{1,2})[.\-월\s]+(\d{1,2})/);
  if (!match) return null;
  const [, year, month, day] = match;
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
}
