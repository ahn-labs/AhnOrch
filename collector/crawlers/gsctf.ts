import * as cheerio from 'cheerio';
import type { OrchestraCrawler } from './base.ts';
import type { Concert, Orchestra } from '../types.ts';

const GSCTF_ORIGIN = 'https://gsctf.or.kr';
const GAL_PATH = '/user/performance/performance/gal';
const VIEW_PATH = '/user/performance/view';

interface GsctfListItem {
  idx: string;
  title: string;
  startDate: string;
  endDate: string;
  timeInfo?: string;
  price?: string;
  venue: string;
  posterUrl?: string;
  detailUrl: string;
}

function getKstTodayIso(): string {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

function parseDateRange(raw: string): { startDate: string; endDate: string } | null {
  const matches = raw.match(/\d{4}-\d{2}-\d{2}/g);
  if (!matches || matches.length === 0) return null;
  const startDate = matches[0];
  const endDate = matches[1] ?? matches[0];
  return { startDate, endDate };
}

function extractFieldMap($el: cheerio.Cheerio<any>, $: cheerio.CheerioAPI): Record<string, string> {
  const map: Record<string, string> = {};
  $el.find('ul.info > li').each((_, li) => {
    const key = $(li).find('.d_t').text().replace(/\s+/g, '').trim();
    const val = $(li).find('.d_d').text().replace(/\s+/g, ' ').trim();
    if (key) map[key] = val;
  });
  return map;
}

async function fetchPage(pageNum: number): Promise<GsctfListItem[]> {
  const url = `${GSCTF_ORIGIN}${GAL_PATH}?pageNum=${pageNum}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'AhnOrch-Bot/1.0 (+https://github.com)' },
  });
  if (!res.ok) {
    throw new Error(`GSCTF HTTP ${res.status} (page ${pageNum})`);
  }

  const html = await res.text();
  const $ = cheerio.load(html);
  const items: GsctfListItem[] = [];

  $('.item_wrap > .item').each((_, el) => {
    const onclick =
      $(el).find('.more_btn').attr('onclick') ?? $(el).find('.left').attr('onclick') ?? '';
    const idx = onclick.match(/goDetail\(\s*event\s*,\s*(\d+)\s*\)/)?.[1];
    if (!idx) return;

    const title = $(el).find('.title').text().replace(/\s+/g, ' ').trim();
    const fields = extractFieldMap($(el), $);
    const dates = parseDateRange(fields['기간'] ?? '');
    if (!title || !dates) return;

    const imgSrc = $(el).find('.left img').attr('src');
    const posterUrl =
      imgSrc && !imgSrc.includes('noimg') ? new URL(imgSrc, GSCTF_ORIGIN).toString() : undefined;

    items.push({
      idx,
      title,
      startDate: dates.startDate,
      endDate: dates.endDate,
      timeInfo: fields['시간'] || undefined,
      price: fields['관람료'] || undefined,
      venue: fields['장소'] || '경산',
      posterUrl,
      detailUrl: `${GSCTF_ORIGIN}${VIEW_PATH}?idx=${idx}`,
    });
  });

  return items;
}

async function fetchDetail(item: GsctfListItem): Promise<{
  isGyeongsanSymphony: boolean;
  timeInfo?: string;
  price?: string;
  ticketUrl?: string;
  ticketOpenInfo?: string;
  posterUrl?: string;
}> {
  const res = await fetch(item.detailUrl, {
    headers: { 'User-Agent': 'AhnOrch-Bot/1.0 (+https://github.com)' },
  });
  if (!res.ok) {
    return {
      isGyeongsanSymphony:
        item.title.includes('경산시립교향악단') || item.title.includes('경산시향'),
    };
  }

  const html = await res.text();
  const $ = cheerio.load(html);

  const detailFields: Record<string, string> = {};
  $('.right_a .d_l').each((_, el) => {
    const key = $(el).find('.d_t').text().replace(/\s+/g, '').trim();
    const val = $(el).find('.d_d').text().replace(/\s+/g, ' ').trim();
    if (key) detailFields[key] = val;
  });

  const organizerText = `${item.title} ${detailFields['주최'] ?? ''} ${detailFields['주관'] ?? ''}`;
  const isGyeongsanSymphony =
    organizerText.includes('경산시립교향악단') || organizerText.includes('경산시향');

  const ticketLink = $('.reservation_wrap a[href^="http"]').first().attr('href');
  const fullText = $('.right_a, .detail_cont, .view_cont').text().replace(/\s+/g, ' ').trim();
  const openMatch = fullText.match(/티켓\s*오픈일?\s*[:：]?\s*(\d{4}[.-]\d{1,2}[.-]\d{1,2}(?:\s+\d{1,2}:\d{2})?)/);

  const detailImg = $('.left_a .swiper-slide img').first().attr('src');
  const posterUrl =
    detailImg && !detailImg.includes('noimg')
      ? new URL(detailImg, GSCTF_ORIGIN).toString()
      : item.posterUrl;

  return {
    isGyeongsanSymphony,
    timeInfo: detailFields['시간'] || item.timeInfo,
    price: detailFields['관람료'] || item.price,
    ticketUrl: ticketLink || item.detailUrl,
    ticketOpenInfo: openMatch?.[1],
    posterUrl,
  };
}

export const gyeongsanSymphonyCrawler: OrchestraCrawler = {
  orchestraId: 'gyeongsan-symphony',
  name: '경산시립교향악단 (경산문화관광재단)',
  enabled: true,

  async collect(orchestra: Orchestra, updatedAt: string): Promise<Concert[]> {
    const todayIso = getKstTodayIso();
    const upcomingCandidates: GsctfListItem[] = [];
    const seenIdx = new Set<string>();

    for (let page = 1; page <= 5; page++) {
      const pageItems = await fetchPage(page);
      if (pageItems.length === 0) break;

      let addedOnPage = 0;
      for (const item of pageItems) {
        if (seenIdx.has(item.idx)) continue;
        seenIdx.add(item.idx);
        addedOnPage++;

        if (item.endDate >= todayIso) {
          upcomingCandidates.push(item);
        }
      }
      if (addedOnPage === 0) break;
    }

    const concerts: Concert[] = [];
    for (const item of upcomingCandidates) {
      const detail = await fetchDetail(item);
      if (!detail.isGyeongsanSymphony) continue;

      concerts.push({
        id: `crawl-gsctf-${item.idx}`,
        orchestraId: orchestra.id,
        orchestraName: orchestra.name,
        region: orchestra.region,
        title: item.title,
        startDate: item.startDate,
        endDate: item.endDate,
        timeInfo: detail.timeInfo,
        ticketOpenInfo: detail.ticketOpenInfo,
        price: detail.price ?? item.price,
        venue: item.venue,
        ticketUrl: detail.ticketUrl ?? item.detailUrl,
        posterUrl: detail.posterUrl ?? item.posterUrl,
        source: 'CRAWL',
        sourceId: `gsctf-${item.idx}`,
        updatedAt,
      });
    }

    return concerts;
  },
};
