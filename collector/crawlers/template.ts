import * as cheerio from 'cheerio';
import { normalizeKoreanDate, type OrchestraCrawler } from './base.ts';
import type { Concert, Orchestra } from '../types.ts';

/**
 * 신규 악단 웹 크롤러 작성용 템플릿.
 *
 * 사용법:
 * 1. 이 파일을 복사해 악단명 파일(예: `collector/crawlers/gyeongbuk.ts`)을 만듭니다.
 * 2. `orchestraId`를 `data/orchestras.json`의 `id`와 일치시키고 `enabled: true`로 변경합니다.
 * 3. `collector/crawlers/index.ts`에 등록합니다.
 * 4. JS 렌더링이 필수인 SPA 사이트는 Playwright를 추가해 사용하세요.
 */
export const templateCrawler: OrchestraCrawler = {
  orchestraId: 'gyeongbuk-symphony',
  name: '경북도립교향악단 (템플릿)',
  enabled: false,

  async collect(orchestra: Orchestra, updatedAt: string): Promise<Concert[]> {
    const targetUrl = orchestra.homepage ?? 'https://example.com/schedule';
    const res = await fetch(targetUrl, {
      headers: { 'User-Agent': 'AhnOrch-Bot/1.0 (+https://github.com)' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${targetUrl}`);
    }

    const html = await res.text();
    const $ = cheerio.load(html);
    const concerts: Concert[] = [];

    $('.concert-item').each((idx, el) => {
      const title = $(el).find('.title').text().trim();
      const rawDate = $(el).find('.date').text().trim();
      const venue = $(el).find('.venue').text().trim() || '공연장 미정';
      const link = $(el).find('a').attr('href');
      const date = normalizeKoreanDate(rawDate);

      if (!title || !date) return;

      concerts.push({
        id: `crawl-${orchestra.id}-${date}-${idx}`,
        orchestraId: orchestra.id,
        orchestraName: orchestra.name,
        region: orchestra.region,
        title,
        startDate: date,
        endDate: date,
        venue,
        ticketUrl: link ? new URL(link, targetUrl).toString() : orchestra.homepage,
        source: 'CRAWL',
        sourceId: `${orchestra.id}-${date}-${idx}`,
        updatedAt,
      });
    });

    return concerts;
  },
};
