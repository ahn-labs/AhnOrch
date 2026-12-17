import * as cheerio from 'cheerio';
import type { OrchestraCrawler } from './base.ts';
import type { Concert, Orchestra } from '../types.ts';

const DCH_ORIGIN = 'https://www.daeguconcerthouse.or.kr';
const LIST_PATH =
  '/index.do?menu_id=00000012&menu_link=%2Ffront%2Fschedule%2FconcertSchedulePlanList.do';
const DETAIL_PATH =
  '/index.do?menu_id=00000012&menu_link=%2Ffront%2Fschedule%2FconcertScheduleDetailView.do';

const CLASSICAL_CATEGORIES = new Set([
  'Classic ON',
  '명연주시리즈',
  '더 마스터즈',
  '클래식 오아시스',
  '컴포저 하이라이트',
  'Ode to Beethoven',
  '아티스트 NOW',
  '대구시립교향악단',
  '대구시립합창단',
]);

const NON_CLASSICAL_RE =
  /국악|판소리|창극|민요|사물놀이|트로트|힙합|댄스|발레|무용|연극|뮤지컬|인형극|강좌|아카데미|토크콘서트/;

const CLASSICAL_KEYWORD_RE =
  /교향|오케스트라|필하모닉|심포니|리사이틀|콰르텟|실내악|앙상블|카메라타|협주곡|소나타|독주회|피아노|바이올린|첼로|비올라|플루트|오보에|클라리넷|트럼펫|호른|하프|소프라노|메조소프라노|바리톤|테너|베이스|합창|클래식|연주회|op\.|bwv|hob\.|concerto|symphony|sonata|quartet|베토벤|모차르트|바흐|비발디|브람스|말러|쇼팽|차이콥스키|슈베르트|슈만|파가니니|드보르작|라흐마니노프|하이든|헨델|멘델스존|드뷔시|라벨/i;

const DAY_KO: Record<string, string> = {
  Sun: '일요일',
  Mon: '월요일',
  Tue: '화요일',
  Wed: '수요일',
  Thu: '목요일',
  Fri: '금요일',
  Sat: '토요일',
};

interface RawListItem {
  conId: string;
  category: string;
  title: string;
  startDate: string;
  timeInfo?: string;
  ticketOpenNote?: string;
  price?: string;
  venue: string;
  posterUrl?: string;
  detailUrl: string;
}

function parseDateAndTime(rawDateText: string): { startDate: string; timeInfo?: string } | null {
  const cleaned = rawDateText.replace(/^일시\s*:\s*/i, '').replace(/\s+/g, ' ').trim();
  const match = cleaned.match(/(\d{4}-\d{2}-\d{2})(?:\s+([A-Za-z]{3}))?(?:\s+(\d{2}:\d{2}))?/);
  if (!match) return null;

  const [, startDate, engDay, time] = match;
  const koDay = engDay ? DAY_KO[engDay] : undefined;
  let timeInfo: string | undefined;
  if (koDay && time) {
    timeInfo = `${koDay}(${time})`;
  } else if (time) {
    timeInfo = time;
  }

  return { startDate, timeInfo };
}

function normalizeVenue(rawPlace: string): string {
  const cleaned = rawPlace.replace(/^장소\s*:\s*/i, '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '대구콘서트하우스';
  return cleaned.includes('대구콘서트하우스') ? cleaned : `대구콘서트하우스 (${cleaned})`;
}

function extractProgramText($: cheerio.CheerioAPI): string | undefined {
  let programText: string | undefined;

  $('#info01 h3.conTit22').each((_, heading) => {
    const label = $(heading).text().trim();
    if (!label.includes('프로그램')) return;

    const box = $(heading).next('.info_box');
    if (box.length === 0) return;

    const html = box.html() ?? '';
    const formatted = html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/\r/g, '')
      .split('\n')
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .join('\n')
      .trim();

    if (formatted) {
      programText = formatted;
    }
  });

  return programText;
}

function extractTicketOpenInfo($: cheerio.CheerioAPI): string | undefined {
  const raw = $('li.open').first().text().replace(/\s+/g, ' ').trim();
  if (!raw) return undefined;
  const cleaned = raw.replace(/^티켓\s*오픈일?\s*[:：]?\s*/i, '').trim();
  return cleaned || undefined;
}

async function fetchDetailInfo(
  detailUrl: string,
): Promise<{ program?: string; ticketOpenInfo?: string }> {
  try {
    const res = await fetch(detailUrl, {
      headers: { 'User-Agent': 'AhnOrch-Bot/1.0 (+https://github.com)' },
    });
    if (!res.ok) return {};
    const html = await res.text();
    const $ = cheerio.load(html);
    return {
      program: extractProgramText($),
      ticketOpenInfo: extractTicketOpenInfo($),
    };
  } catch {
    return {};
  }
}

function isClassicalConcert(category: string, title: string, program?: string): boolean {
  const combined = `${category} ${title} ${program ?? ''}`;
  if (NON_CLASSICAL_RE.test(`${category} ${title}`)) {
    return false;
  }
  if (CLASSICAL_CATEGORIES.has(category)) {
    return true;
  }
  return CLASSICAL_KEYWORD_RE.test(combined);
}

async function fetchPageItems(page: number): Promise<RawListItem[]> {
  const url = `${DCH_ORIGIN}${LIST_PATH}&pageIndex=${page}`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'AhnOrch-Bot/1.0 (+https://github.com)' },
  });
  if (!res.ok) {
    throw new Error(`Daegu Concert House HTTP ${res.status} (page ${page})`);
  }

  const html = await res.text();
  const $ = cheerio.load(html);
  const items: RawListItem[] = [];

  $('ul.lst_performance > li').each((_, el) => {
    const href = $(el).find('a').attr('href') ?? '';
    const conId = href.match(/fn_view\('([^']+)'\)/)?.[1];
    if (!conId) return;

    const category = $(el).find('.category').text().replace(/\s+/g, ' ').trim();
    const title = $(el).find('.tit').text().replace(/\s+/g, ' ').trim();
    const dateParsed = parseDateAndTime($(el).find('.date').text());
    if (!title || !dateParsed) return;

    const venue = normalizeVenue($(el).find('.place').text());
    const priceText = $(el).find('.price').text().replace(/\s+/g, ' ').trim();
    const openMatch = priceText.match(/티켓\s*오픈\s*[:：]?\s*([^※]+)/);
    const ticketOpenNote = openMatch?.[1]?.trim() || undefined;
    const priceClean = priceText
      .replace(/^가격\s*[:：]?\s*/i, '')
      .replace(/※\s*티켓\s*오픈.*$/i, '')
      .trim();
    const price = priceClean || undefined;
    const imgSrc = $(el).find('.img img').attr('src');
    const posterUrl =
      imgSrc && !imgSrc.includes('noimages') ? new URL(imgSrc, DCH_ORIGIN).toString() : undefined;

    items.push({
      conId,
      category,
      title,
      startDate: dateParsed.startDate,
      timeInfo: dateParsed.timeInfo,
      ticketOpenNote,
      price,
      venue,
      posterUrl,
      detailUrl: `${DCH_ORIGIN}${DETAIL_PATH}&con_id=${encodeURIComponent(conId)}`,
    });
  });

  return items;
}

export const daeguConcertHouseCrawler: OrchestraCrawler = {
  orchestraId: 'daegu-concert-house',
  name: '대구콘서트하우스',
  enabled: true,

  async collect(orchestra: Orchestra, updatedAt: string): Promise<Concert[]> {
    const rawItems: RawListItem[] = [];
    const seenConIds = new Set<string>();

    for (let page = 1; page <= 15; page++) {
      const pageItems = await fetchPageItems(page);
      if (pageItems.length === 0) break;

      let addedOnPage = 0;
      for (const item of pageItems) {
        if (seenConIds.has(item.conId)) continue;
        seenConIds.add(item.conId);
        rawItems.push(item);
        addedOnPage++;
      }
      if (addedOnPage === 0) break;
    }

    // Fetch detail pages in small batches to extract classical program info cleanly
    const concerts: Concert[] = [];
    const batchSize = 5;

    for (let i = 0; i < rawItems.length; i += batchSize) {
      const slice = rawItems.slice(i, i + batchSize);
      const details = await Promise.all(slice.map((item) => fetchDetailInfo(item.detailUrl)));

      slice.forEach((item, idx) => {
        const { program, ticketOpenInfo } = details[idx];
        if (!isClassicalConcert(item.category, item.title, program)) return;

        const isDaeguSymphony =
          item.category === '대구시립교향악단' || item.title.includes('대구시립교향악단');

        concerts.push({
          id: `crawl-dch-${item.conId}`,
          orchestraId: isDaeguSymphony ? 'daegu-symphony' : orchestra.id,
          orchestraName: isDaeguSymphony
            ? '대구시립교향악단'
            : item.category
              ? `대구콘서트하우스 · ${item.category}`
              : orchestra.name,
          region: '대구',
          title: item.title,
          startDate: item.startDate,
          endDate: item.startDate,
          timeInfo: item.timeInfo,
          ticketOpenInfo: ticketOpenInfo ?? item.ticketOpenNote,
          price: item.price,
          venue: item.venue,
          program,
          ticketUrl: item.detailUrl,
          posterUrl: item.posterUrl,
          source: 'CRAWL',
          sourceId: item.conId,
          updatedAt,
        });
      });
    }

    return concerts;
  },
};
