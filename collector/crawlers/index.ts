import type { OrchestraCrawler } from './base.ts';
import { templateCrawler } from './template.ts';

/**
 * 활성화된 악단별 크롤러 목록.
 * 새 크롤러를 구현하면 이 배열에 추가하세요.
 */
export const crawlers: OrchestraCrawler[] = [
  templateCrawler,
];
