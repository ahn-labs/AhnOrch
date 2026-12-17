export type Region = '대구' | '경북' | '부산' | '경남';

export type DataSource = 'KOPIS' | 'CRAWL' | 'MANUAL';

export type DateRangeFilter = 'all' | 'week' | 'month';

export type ViewMode = 'list' | 'calendar';

export type ThemeMode = 'light' | 'dark';

export interface Concert {
  id: string;
  orchestraId: string;
  orchestraName: string;
  region: Region;
  title: string;
  startDate: string;
  endDate: string;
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
