import { XMLParser } from 'fast-xml-parser';
import type { Concert, Orchestra, Region } from './types.ts';

const KOPIS_BASE = 'https://www.kopis.or.kr/openApi/restful/pblprfr';

const REGION_CODES: Record<Region, string> = {
  부산: '26',
  대구: '27',
  경북: '47',
  경남: '48',
};

const parser = new XMLParser({
  ignoreAttributes: false,
  trimValues: true,
  isArray: (name) => name === 'db' || name === 'relate',
});

interface KopisListItem {
  mt20id: string;
  prfnm?: string;
  prfpdfrom?: string;
  prfpdto?: string;
  fcltynm?: string;
  poster?: string;
}

interface KopisRelate {
  relatenm?: string;
  relateurl?: string;
}

interface KopisDetailItem extends KopisListItem {
  prfcast?: string;
  entrpsnm?: string;
  entrpsnmP?: string;
  entrpsnmA?: string;
  entrpsnmH?: string;
  entrpsnmS?: string;
  dtguidance?: string;
  pcseguidance?: string;
  sty?: string;
  relates?: { relate?: KopisRelate[] };
}

function formatDateParam(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function normalizeKopisDate(raw?: string): string {
  if (!raw) return '';
  return raw.replace(/\./g, '-').trim();
}

function normalizePosterUrl(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  return trimmed.replace(/^http:\/\/(?:www\.)?kopis\.or\.kr\//i, 'https://kopis.or.kr/');
}

function findMatchingOrchestra(
  orchestras: Orchestra[],
  textFields: Array<string | undefined>,
): Orchestra | undefined {
  const combined = textFields.filter(Boolean).join(' ').toLowerCase();
  if (!combined) return undefined;

  return orchestras.find((orch) =>
    orch.aliases.some((alias) => combined.includes(alias.toLowerCase())),
  );
}

async function fetchXml<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`KOPIS HTTP ${res.status} (${url.replace(/service=[^&]+/, 'service=***')})`);
  }
  const xml = await res.text();
  const parsed = parser.parse(xml) as T & {
    dbs?: { db?: Array<{ returncode?: string; errmsg?: string }> };
  };
  const errItem = parsed.dbs?.db?.[0];
  if (errItem?.returncode && errItem.returncode !== '00') {
    throw new Error(`KOPIS API 오류 (${errItem.returncode}): ${errItem.errmsg ?? 'Unknown error'}`);
  }
  return parsed;
}

async function fetchRegionList(
  apiKey: string,
  regionCode: string,
  stdate: string,
  eddate: string,
): Promise<KopisListItem[]> {
  const items: KopisListItem[] = [];
  const rows = 100;

  for (let page = 1; page <= 10; page++) {
    const params = new URLSearchParams({
      service: apiKey,
      stdate,
      eddate,
      cpage: String(page),
      rows: String(rows),
      signgucode: regionCode,
      shcate: 'CCCA', // 클래식(서양음악)
    });

    const parsed = await fetchXml<{ dbs?: { db?: KopisListItem[] } }>(
      `${KOPIS_BASE}?${params.toString()}`,
    );
    const batch = parsed.dbs?.db ?? [];
    items.push(...batch);

    if (batch.length < rows) break;
  }

  return items;
}

async function fetchDetail(apiKey: string, mt20id: string): Promise<KopisDetailItem | undefined> {
  const params = new URLSearchParams({ service: apiKey });
  const parsed = await fetchXml<{ dbs?: { db?: KopisDetailItem[] } }>(
    `${KOPIS_BASE}/${mt20id}?${params.toString()}`,
  );
  return parsed.dbs?.db?.[0];
}

/**
 * Fetches upcoming classical performances in Daegu, Gyeongbuk, Busan, and Gyeongnam
 * from the KOPIS Open API and matches them against registered orchestras.
 */
export async function collectFromKopis(
  apiKey: string,
  orchestras: Orchestra[],
  updatedAt: string,
): Promise<Concert[]> {
  const today = new Date();
  const end = new Date(today);
  end.setDate(end.getDate() + 120); // 향후 120일 일정 조회

  const stdate = formatDateParam(today);
  const eddate = formatDateParam(end);

  const kopisOrchestras = orchestras.filter((o) => o.strategy !== 'crawl');
  const results: Concert[] = [];
  const seenIds = new Set<string>();

  for (const [region, code] of Object.entries(REGION_CODES) as Array<[Region, string]>) {
    const list = await fetchRegionList(apiKey, code, stdate, eddate);

    for (const summary of list) {
      if (!summary.mt20id || seenIds.has(summary.mt20id)) continue;

      // 목록 단계에서 1차 필터링해 불필요한 상세 호출 최소화 가능하지만,
      // 출연진/기획사는 상세에만 있는 경우가 많아 상세 조회 후 매칭합니다.
      let detail: KopisDetailItem | undefined;
      try {
        detail = await fetchDetail(apiKey, summary.mt20id);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        console.warn(`[KOPIS] Skipping ${summary.mt20id}: ${msg}`);
        continue;
      }
      if (!detail) continue;

      const matched = findMatchingOrchestra(kopisOrchestras, [
        detail.prfnm,
        detail.prfcast,
        detail.entrpsnm,
        detail.entrpsnmP,
        detail.entrpsnmA,
        detail.entrpsnmH,
        detail.entrpsnmS,
      ]);

      if (!matched) continue;

      seenIds.add(summary.mt20id);
      const relateUrl = detail.relates?.relate?.find((r) => r.relateurl)?.relateurl;

      results.push({
        id: `kopis-${detail.mt20id}`,
        orchestraId: matched.id,
        orchestraName: matched.name,
        region,
        title: detail.prfnm ?? summary.prfnm ?? '제목 미상',
        startDate: normalizeKopisDate(detail.prfpdfrom ?? summary.prfpdfrom),
        endDate: normalizeKopisDate(detail.prfpdto ?? summary.prfpdto),
        timeInfo: detail.dtguidance || undefined,
        price: detail.pcseguidance || undefined,
        venue: detail.fcltynm ?? summary.fcltynm ?? '공연장 미정',
        cast: detail.prfcast || undefined,
        program: detail.sty || undefined,
        ticketUrl: relateUrl || matched.homepage,
        posterUrl: normalizePosterUrl(detail.poster || summary.poster),
        source: 'KOPIS',
        sourceId: detail.mt20id,
        updatedAt,
      });
    }
  }

  return results;
}
