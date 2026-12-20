import { CalendarDays, LayoutList, MapPin, Search, X } from 'lucide-react';
import type { Region, ViewMode } from '../types.ts';
import { REGION_BADGE_CLASS } from '../utils/regionStyle.ts';

interface FilterBarProps {
  regions: Region[];
  selectedRegion: '전체' | Region;
  onSelectRegion: (region: '전체' | Region) => void;
  regionCounts: Record<'전체' | Region, number>;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  resultCount: number;
  totalCount: number;
}

export function FilterBar({
  regions,
  selectedRegion,
  onSelectRegion,
  regionCounts,
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  resultCount,
  totalCount,
}: FilterBarProps) {
  const pillShape = 'rounded-tl-lg rounded-br-lg rounded-tr-xs rounded-bl-xs';
  const inactivePillClass =
    'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-200';

  return (
    <section className="border-b border-neutral-200 bg-white/90 backdrop-blur-md dark:border-neutral-800/80 dark:bg-neutral-950/90">
      <div className="mx-auto flex max-w-7xl flex-col gap-1.5 px-2.5 py-2 sm:gap-2.5 sm:px-6 sm:py-3.5">
        {/* Top Row: Compact Search + View Toggle + Result Count */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="relative w-44 shrink-0 sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400 sm:left-3 sm:h-4 sm:w-4 dark:text-neutral-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="공연, 악단, 공연장 검색"
              className="w-full rounded-xl border border-neutral-200 bg-neutral-100/80 py-1 pr-7 pl-7 text-[11px] leading-tight text-neutral-900 placeholder-neutral-400 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20 sm:py-2 sm:pr-9 sm:pl-9 sm:text-sm dark:border-neutral-800 dark:bg-neutral-900/90 dark:text-neutral-100 dark:placeholder-neutral-500 dark:focus:border-amber-500/60"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-md p-1 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-800 sm:right-2 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                aria-label="검색어 지우기"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onViewModeChange(viewMode === 'list' ? 'calendar' : 'list')}
            title={viewMode === 'list' ? '캘린더 보기로 전환' : '리스트 보기로 전환'}
            aria-label={
              viewMode === 'list'
                ? '현재 리스트 보기 (클릭하여 캘린더 보기로 전환)'
                : '현재 캘린더 보기 (클릭하여 리스트 보기로 전환)'
            }
            className="inline-flex shrink-0 items-center gap-0.5 rounded-xl border border-neutral-200 bg-neutral-100 p-0.5 transition hover:border-neutral-300 sm:p-1 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
          >
            <span
              className={`rounded-lg p-1 transition sm:p-1.5 ${
                viewMode === 'list'
                  ? 'bg-white text-amber-600 shadow-sm dark:bg-neutral-800 dark:text-amber-300'
                  : 'text-neutral-400 dark:text-neutral-500'
              }`}
            >
              <LayoutList className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
            <span
              className={`rounded-lg p-1 transition sm:p-1.5 ${
                viewMode === 'calendar'
                  ? 'bg-white text-amber-600 shadow-sm dark:bg-neutral-800 dark:text-amber-300'
                  : 'text-neutral-400 dark:text-neutral-500'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </button>

          <span className="ml-auto shrink-0 text-[10px] leading-tight text-neutral-500 tabular-nums sm:text-xs dark:text-neutral-400">
            <span className="hidden sm:inline">검색 결과 </span>
            <strong className="text-neutral-900 dark:text-neutral-200">{resultCount}</strong>건
          </span>
        </div>

        {/* Region Filter Row matching AhnCine pill shape & compact rhythm */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => onSelectRegion('전체')}
            className={`inline-flex shrink-0 items-center gap-1 border px-2 py-0.5 text-[10px] leading-tight font-semibold tracking-tight transition sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs ${pillShape} ${
              selectedRegion === '전체'
                ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-400/60 dark:bg-amber-400/15 dark:text-amber-200'
                : inactivePillClass
            }`}
          >
            <span>전체</span>
            <span className="text-[9px] opacity-70 tabular-nums sm:text-[10px]">{totalCount}</span>
          </button>

          <span className="hidden items-center gap-1 px-1 text-xs font-medium text-neutral-500 sm:inline-flex dark:text-neutral-400">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400/80" />
            <span>권역</span>
          </span>

          {regions.map((region) => {
            const active = selectedRegion === region;
            const count = regionCounts[region] ?? 0;
            return (
              <button
                key={region}
                type="button"
                onClick={() => onSelectRegion(active ? '전체' : region)}
                className={`inline-flex shrink-0 items-center gap-1 border px-2 py-0.5 text-[10px] leading-tight font-medium tracking-tight transition sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs ${pillShape} ${
                  active ? REGION_BADGE_CLASS[region].active : inactivePillClass
                }`}
              >
                <span>{region}</span>
                <span className="text-[9px] opacity-70 tabular-nums sm:text-[10px]">{count}</span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
