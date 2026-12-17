export type Region = '대구' | '경북' | '부산' | '경남';

export type DataSource = 'KOPIS' | 'CRAWL' | 'MANUAL';

export interface Orchestra {
  id: string;
  name: string;
  region: Region;
  aliases: string[];
  strategy: 'kopis' | 'crawl' | 'both';
  homepage?: string;
}

export interface Concert {
  id: string;
  orchestraId: string;
  orchestraName: string;
  region: Region;
  title: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  timeInfo?: string;
  ticketOpenInfo?: string;
  price?: string;
  venue: string;
  cast?: string;
  program?: string;
  ticketUrl?: string;
  posterUrl?: string;
  source: DataSource;
  sourceId: string;
  updatedAt: string;
}

export interface SourceStatus {
  name: string;
  ok: boolean;
  count: number;
  message?: string;
}

export interface ConcertsSnapshot {
  updatedAt: string;
  sources: SourceStatus[];
  concerts: Concert[];
}
