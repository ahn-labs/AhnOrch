import type { DataSource, Region } from '../types.ts';

export const REGION_BADGE_CLASS: Record<Region, { active: string; tag: string; dot: string }> = {
  대구: {
    active:
      'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-400/60 dark:bg-amber-400/20 dark:text-amber-200',
    tag: 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-400/35 dark:bg-amber-500/15 dark:text-amber-200',
    dot: 'border-amber-300 bg-amber-400/90 text-neutral-950',
  },
  경북: {
    active:
      'border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-400/60 dark:bg-emerald-500/20 dark:text-emerald-200',
    tag: 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-400/35 dark:bg-emerald-500/15 dark:text-emerald-200',
    dot: 'border-emerald-300 bg-emerald-400/90 text-neutral-950',
  },
  부산: {
    active:
      'border-cyan-400 bg-cyan-50 text-cyan-900 dark:border-cyan-400/60 dark:bg-cyan-500/20 dark:text-cyan-200',
    tag: 'border-cyan-300 bg-cyan-50 text-cyan-800 dark:border-cyan-400/35 dark:bg-cyan-500/15 dark:text-cyan-200',
    dot: 'border-cyan-300 bg-cyan-400/90 text-neutral-950',
  },
  경남: {
    active:
      'border-violet-400 bg-violet-50 text-violet-900 dark:border-violet-400/60 dark:bg-violet-500/20 dark:text-violet-200',
    tag: 'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-400/35 dark:bg-violet-500/15 dark:text-violet-200',
    dot: 'border-violet-300 bg-violet-400/90 text-neutral-950',
  },
};

export const SOURCE_LABELS: Record<DataSource, string> = {
  KOPIS: 'KOPIS',
  CRAWL: '공식 크롤링',
  MANUAL: '직접 등록',
};

export function getDDayLabel(startDate: string, endDate: string, todayIso: string): string | null {
  if (todayIso >= startDate && todayIso <= endDate) return '오늘 공연';
  if (startDate < todayIso) return null;

  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const diffDays = Math.round((startMs - todayMs) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return '오늘';
  return `D-${diffDays}`;
}

export function formatDateRange(startDate: string, endDate: string): string {
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  const d = new Date(`${startDate}T00:00:00`);
  const weekday = days[d.getDay()];
  if (startDate === endDate) {
    return `${startDate} (${weekday})`;
  }
  return `${startDate} ~ ${endDate}`;
}
