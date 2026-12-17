import type { Concert } from './types.ts';

function normalizeCoreTitle(concert: Concert): string {
  const withoutOrch = concert.title
    .replaceAll(concert.orchestraName, '')
    .replace(/\[(?:부산|대구|경북|경남|창원|진주|포항|김해|통영|경산)\]/g, '')
    .replace(/\((?:부산|대구|경북|경남|창원|진주|포항|김해|통영|경산)\)/g, '')
    .replace(/-\s*(?:부산|대구|경북|경남)\s*$/g, '');
  const core = withoutOrch
    .replace(/20\d{2}/g, '')
    .replace(/\s+/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase();

  if (core) return core;
  return concert.title.replace(/\s+/g, '').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
}

function buildDedupeKey(c: Concert): string {
  return `${c.orchestraId}|${c.startDate}|${normalizeCoreTitle(c)}`;
}

const SOURCE_PRIORITY: Record<Concert['source'], number> = {
  MANUAL: 3,
  KOPIS: 2,
  CRAWL: 1,
};

/**
 * Merges freshly collected concerts with previous data for failed sources,
 * deduplicates overlapping entries, and sorts chronologically.
 */
export function mergeConcerts(params: {
  previousConcerts: Concert[];
  freshConcerts: Concert[];
  failedOrchestraIds: Set<string>;
  keepPreviousKopis: boolean;
  todayIso: string;
}): Concert[] {
  const { previousConcerts, freshConcerts, failedOrchestraIds, keepPreviousKopis, todayIso } =
    params;

  const retainedPrevious = previousConcerts.filter((c) => {
    if (c.endDate < todayIso) return false;
    if (keepPreviousKopis && c.source === 'KOPIS') return true;
    if (c.source === 'CRAWL' && failedOrchestraIds.has(c.orchestraId)) return true;
    return false;
  });

  const mergedMap = new Map<string, Concert>();

  for (const item of [...retainedPrevious, ...freshConcerts]) {
    if (!item.startDate || item.endDate < todayIso) continue;
    const key = buildDedupeKey(item);
    const existing = mergedMap.get(key);

    if (!existing) {
      mergedMap.set(key, item);
      continue;
    }

    const existingPriority = SOURCE_PRIORITY[existing.source];
    const nextPriority = SOURCE_PRIORITY[item.source];
    const primary = nextPriority >= existingPriority ? item : existing;
    const secondary = primary === item ? existing : item;

    mergedMap.set(key, {
      ...secondary,
      ...primary,
      // Fill optional fields from secondary source if primary lacks them
      timeInfo: primary.timeInfo ?? secondary.timeInfo,
      ticketOpenInfo: primary.ticketOpenInfo ?? secondary.ticketOpenInfo,
      price: primary.price ?? secondary.price,
      cast: primary.cast ?? secondary.cast,
      program: primary.program ?? secondary.program,
      ticketUrl: primary.ticketUrl ?? secondary.ticketUrl,
      posterUrl: primary.posterUrl ?? secondary.posterUrl,
    });
  }

  return Array.from(mergedMap.values()).sort((a, b) =>
    a.startDate === b.startDate
      ? a.orchestraName.localeCompare(b.orchestraName, 'ko')
      : a.startDate.localeCompare(b.startDate),
  );
}
