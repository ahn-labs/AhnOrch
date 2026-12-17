import * as cheerio from 'cheerio';
import type { OrchestraCrawler } from './base.ts';
import type { Concert, Orchestra } from '../types.ts';

const BUSAN_ORIGIN = 'https://classicbusan.busan.go.kr';
const HISTORY_CREATE_URL = `${BUSAN_ORIGIN}/api/historyBack/create`;
const SEARCH_URL = `${BUSAN_ORIGIN}/product/performance/search`;

interface BusanPerformanceItem {
  ImageUrl?: string;
  Title?: string;
  TypeName?: string;
  ProductionTypeName?: string;
  GenreName?: string;
  PlayBeginDate?: string;
  PlayEndDate?: string;
  PlayPeriod?: string;
  PlayTime?: string | null;
  VenueName?: string;
  LinkUrl?: string;
}

interface BusanSearchResponse {
  Tag?: {
    Pager?: {
      TotalPageCount?: number;
      TotalItemCount?: number;
    };
    Performances?: BusanPerformanceItem[];
  };
}

interface BusanDetailData {
  Descriptions?: Array<{ Name?: string; Value?: string }>;
  Details?: Array<{ Name?: string; Value?: string }>;
}

function getKstYearAndToday(): { todayIso: string; nextYearEnd: string } {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const year = kst.getUTCFullYear();
  return {
    todayIso: kst.toISOString().slice(0, 10),
    nextYearEnd: `${year + 1}-12-31`,
  };
}

function normalizeDotDate(raw?: string): string {
  if (!raw) return '';
  return raw.replace(/\./g, '-').trim();
}

function toSafeBusanUrl(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed || trimmed.includes('noImage.svg')) return undefined;
  if (trimmed.startsWith('/')) return `${BUSAN_ORIGIN}${trimmed}`;
  return trimmed.replace(/^http:\/\/classicbusan\.busan\.go\.kr\//i, `${BUSAN_ORIGIN}/`);
}

function extractBalancedJson(str: string, startIdx: number): string | null {
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = startIdx; i < str.length; i++) {
    const ch = str[i];
    if (esc) {
      esc = false;
      continue;
    }
    if (ch === '\\' && inStr) {
      esc = true;
      continue;
    }
    if (ch === '"') {
      inStr = !inStr;
      continue;
    }
    if (inStr) continue;
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return str.slice(startIdx, i + 1);
    }
  }
  return null;
}

async function fetchSearchPage(
  open: string,
  close: string,
  pageIndex: number,
): Promise<BusanSearchResponse['Tag']> {
  const filter = {
    Open: open,
    Close: close,
    TypeID: null,
    PageIndex: pageIndex,
    PageSize: 50,
    LanguageID: 4101,
    ProductionTypeID: null,
    GenreID: null,
    VenueID: 0,
    SaleStatusID: null,
    SearchTerm: 0,
    SearchText: '',
    IsClosed: null,
  };

  const keyRes = await fetch(HISTORY_CREATE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'User-Agent': 'AhnOrch-Bot/1.0 (+https://github.com)',
    },
    body: new URLSearchParams({ value: JSON.stringify(filter) }),
  });

  if (!keyRes.ok) {
    throw new Error(`Busan Concert Hall key HTTP ${keyRes.status}`);
  }

  const keyJson = (await keyRes.json()) as { Code?: number; Tag?: string };
  if (!keyJson.Tag) {
    throw new Error('Busan Concert Hall search key missing');
  }

  // keyJson.Tag is already URL-encoded (e.g., ends with %3d); do not double-encode.
  const searchRes = await fetch(`${SEARCH_URL}?q=${keyJson.Tag}`, {
    headers: { 'User-Agent': 'AhnOrch-Bot/1.0 (+https://github.com)' },
  });
  if (!searchRes.ok) {
    throw new Error(`Busan Concert Hall search HTTP ${searchRes.status}`);
  }

  const searchJson = (await searchRes.json()) as BusanSearchResponse;
  return searchJson.Tag;
}

interface BusanDetailInfo {
  timeInfo?: string;
  ticketOpenInfo?: string;
  price?: string;
  program?: string;
}

async function fetchDetailInfo(detailUrl: string): Promise<BusanDetailInfo> {
  try {
    const res = await fetch(detailUrl, {
      headers: { 'User-Agent': 'AhnOrch-Bot/1.0 (+https://github.com)' },
    });
    if (!res.ok) return {};

    const html = await res.text();
    const $ = cheerio.load(html);
    let detailData: BusanDetailData | undefined;

    $('script').each((_, el) => {
      if (detailData) return;
      const txt = $(el).html() ?? '';
      const marker = txt.indexOf('data: {"PerformanceID":');
      if (marker === -1) return;
      const jsonStart = txt.indexOf('{', marker);
      const jsonStr = extractBalancedJson(txt, jsonStart);
      if (!jsonStr) return;
      try {
        const parsed = JSON.parse(jsonStr) as BusanDetailData;
        if (parsed.Descriptions) {
          detailData = parsed;
        }
      } catch {
        // Ignore malformed inline Vue script block
      }
    });

    if (!detailData) return {};

    const rawTime = detailData.Descriptions?.find((d) => d.Name === '공연시간')?.Value?.trim();
    const timeMatch = rawTime?.match(/([가-힣]+요일)\s+(\d{2}:\d{2})/);
    const timeInfo = timeMatch ? `${timeMatch[1]}(${timeMatch[2]})` : rawTime || undefined;
    const price = detailData.Descriptions?.find((d) => d.Name === '가격')?.Value?.trim() || undefined;

    const noticeHtml = detailData.Details?.find((d) => d.Name === '공지사항')?.Value ?? '';
    const noticePlain = noticeHtml
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const openMatch = noticePlain.match(
      /티켓\s*오픈(?:일|일시)?\s*[:：]?\s*(\d{4}[.-]\d{1,2}[.-]\d{1,2}(?:\([^)]+\))?(?:\s+\d{1,2}:\d{2})?)/,
    );

    const introHtml = detailData.Details?.find((d) => d.Name === '공연소개')?.Value ?? '';
    const introPlain = introHtml
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .split('\n')
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .join('\n')
      .trim();

    return {
      timeInfo,
      ticketOpenInfo: openMatch?.[1],
      price,
      program: introPlain || undefined,
    };
  } catch {
    return {};
  }
}

export const busanConcertHallCrawler: OrchestraCrawler = {
  orchestraId: 'busan-concert-hall',
  name: '부산콘서트홀',
  enabled: true,

  async collect(orchestra: Orchestra, updatedAt: string): Promise<Concert[]> {
    const { todayIso, nextYearEnd } = getKstYearAndToday();
    const allItems: BusanPerformanceItem[] = [];
    const seenUrls = new Set<string>();

    for (let page = 1; page <= 10; page++) {
      const tag = await fetchSearchPage(todayIso, nextYearEnd, page);
      const batch = tag?.Performances ?? [];
      if (batch.length === 0) break;

      for (const item of batch) {
        const key = item.LinkUrl ?? `${item.Title}-${item.PlayBeginDate}`;
        if (seenUrls.has(key)) continue;
        seenUrls.add(key);
        allItems.push(item);
      }

      const totalPages = tag?.Pager?.TotalPageCount ?? 1;
      if (page >= totalPages) break;
    }

    const classicalItems = allItems.filter((item) => {
      const title = item.Title?.trim() ?? '';
      if (!title || /공연\s*취소/i.test(title)) return false;
      if (item.GenreName && item.GenreName !== '클래식') return false;
      return true;
    });

    const concerts: Concert[] = [];
    const batchSize = 5;

    for (let i = 0; i < classicalItems.length; i += batchSize) {
      const slice = classicalItems.slice(i, i + batchSize);
      const details = await Promise.all(
        slice.map((item) =>
          item.LinkUrl ? fetchDetailInfo(item.LinkUrl) : Promise.resolve<BusanDetailInfo>({}),
        ),
      );

      slice.forEach((item, idx) => {
        const title = item.Title!.trim();
        const startDate = normalizeDotDate(item.PlayBeginDate);
        const endDate = normalizeDotDate(item.PlayEndDate) || startDate;
        if (!startDate) return;

        const detailUrl = item.LinkUrl ?? orchestra.homepage;
        const sourceIdMatch = detailUrl?.match(/\/(\d+)(?:\?|$)/);
        const sourceId = sourceIdMatch ? `busan-${sourceIdMatch[1]}` : `busan-${startDate}-${idx}`;

        const isBusanPhil =
          title.includes('부산시립교향악단') || title.includes('부산시향');

        const venueRaw = item.VenueName?.trim();
        const venue = venueRaw
          ? venueRaw.includes('부산콘서트홀')
            ? venueRaw
            : `부산콘서트홀 (${venueRaw})`
          : '부산콘서트홀';

        concerts.push({
          id: `crawl-${sourceId}`,
          orchestraId: isBusanPhil ? 'busan-philharmonic' : orchestra.id,
          orchestraName: isBusanPhil
            ? '부산시립교향악단'
            : item.ProductionTypeName
              ? `부산콘서트홀 · ${item.ProductionTypeName}`
              : orchestra.name,
          region: '부산',
          title,
          startDate,
          endDate,
          timeInfo: details[idx].timeInfo ?? (item.PlayTime || undefined),
          ticketOpenInfo: details[idx].ticketOpenInfo,
          price: details[idx].price,
          venue,
          program: details[idx].program,
          ticketUrl: detailUrl,
          posterUrl: toSafeBusanUrl(item.ImageUrl),
          source: 'CRAWL',
          sourceId,
          updatedAt,
        });
      });
    }

    return concerts;
  },
};
