import type { OrchestraCrawler } from './base.ts';
import { busanConcertHallCrawler } from './busanConcertHall.ts';
import { daeguConcertHouseCrawler } from './daeguConcertHouse.ts';
import { gyeongsanSymphonyCrawler } from './gsctf.ts';

/**
 * 활성화된 악단/공연장별 크롤러 목록.
 * 새 크롤러를 구현하면 이 배열에 추가하세요.
 */
export const crawlers: OrchestraCrawler[] = [
  daeguConcertHouseCrawler,
  gyeongsanSymphonyCrawler,
  busanConcertHallCrawler,
];
