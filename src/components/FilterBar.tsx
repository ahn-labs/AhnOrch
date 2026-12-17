import { useEffect, useState } from 'react';
import {
  CalendarDays,
  LayoutList,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { DateRangeFilter, Region, ViewMode } from '../types.ts';
import { REGION_BADGE_CLASS } from '../utils/regionStyle.ts';

interface FilterBarProps {
  regions: Region[];
  selectedRegion: '전체' | Region;
  onSelectRegion: (region: '전체' | Region) => void;
  regionCounts: Record<'전체' | Region, number>;
  dateRange: DateRangeFilter;
  onSelectDateRange: (range: DateRangeFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  resultCount: number;
  totalCount: number;
}

const DATE_RANGE_OPTIONS: Array<{ value: DateRangeFilter; label: string }> = [
  { value: 'all', label: '전체 예정' },
  { value: 'week', label: '이번 주' },
  { value: 'month', label: '이번 달' },
];

export function FilterBar({
  regions,
  selectedRegion,
  onSelectRegion,
  regionCounts,
  dateRange,
  onSelectDateRange,
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  resultCount,
  totalCount,
}: FilterBarProps) {
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);

  useEffect(() => {
    if (!mobileSheetOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileSheetOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileSheetOpen]);

  const activeMobileFilterCount =
    (selectedRegion !== '전체' ? 1 : 0) + (dateRange !== 'all' ? 1 : 0);

  const resetAllFilters = () => {
    onSelectRegion('전체');
    onSelectDateRange('all');
  };

  const renderViewToggle = () => (
    <button
      type="button"
      onClick={() => onViewModeChange(viewMode === 'list' ? 'calendar' : 'list')}
      title={viewMode === 'list' ? '캘린더 보기로 전환' : '리스트 보기로 전환'}
      aria-label={
        viewMode === 'list'
          ? '현재 리스트 보기 (클릭하여 캘린더 보기로 전환)'
          : '현재 캘린더 보기 (클릭하여 리스트 보기로 전환)'
      }
      className="inline-flex items-center gap-0.5 rounded-xl border border-neutral-200 bg-neutral-100 p-0.5 transition hover:border-neutral-300 sm:p-1 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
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
  );

  return (
    <>
      <section className="z-20 border-b border-neutral-200 bg-white/90 backdrop-blur-md sm:sticky sm:top-0 dark:border-neutral-800/80 dark:bg-neutral-950/90">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3.5">
          {/* Top Row: Search + Desktop Controls */}
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-2.5">
            <div className="flex items-center gap-2 lg:flex-1">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400 sm:left-3.5 sm:h-4 sm:w-4 dark:text-neutral-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="공연명, 악단, 공연장, 지휘자·곡목으로 검색..."
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-100/80 py-1.5 pr-8 pl-8 text-xs text-neutral-900 placeholder-neutral-400 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20 sm:py-2.5 sm:pr-9 sm:pl-10 sm:text-sm dark:border-neutral-800 dark:bg-neutral-900/90 dark:text-neutral-100 dark:placeholder-neutral-500 dark:focus:border-amber-500/60"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-800 sm:right-2.5 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                    aria-label="검색어 지우기"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMobileSheetOpen(true)}
                aria-haspopup="dialog"
                aria-expanded={mobileSheetOpen}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition sm:hidden ${
                  activeMobileFilterCount > 0
                    ? 'border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-400/50 dark:bg-amber-400/15 dark:text-amber-200'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900/90 dark:text-neutral-300'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>권역</span>
                {activeMobileFilterCount > 0 && (
                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-neutral-950">
                    {activeMobileFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Mobile utility row */}
            <div className="flex items-center gap-2 sm:hidden">
              <select
                value={dateRange}
                onChange={(e) => onSelectDateRange(e.target.value as DateRangeFilter)}
                aria-label="기간 필터"
                className="rounded-xl border border-neutral-200 bg-neutral-100 px-2.5 py-1 text-[11px] font-medium text-neutral-800 outline-none focus:border-amber-500/60 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
              >
                {DATE_RANGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              {renderViewToggle()}
              <span className="ml-auto text-[11px] text-neutral-500 tabular-nums dark:text-neutral-400">
                <strong className="text-neutral-900 dark:text-neutral-200">{resultCount}</strong>건
              </span>
            </div>

            {/* Mobile active chips */}
            {activeMobileFilterCount > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 sm:hidden">
                {selectedRegion !== '전체' && (
                  <button
                    type="button"
                    onClick={() => onSelectRegion('전체')}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200"
                  >
                    <span>{selectedRegion}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {dateRange !== 'all' && (
                  <button
                    type="button"
                    onClick={() => onSelectDateRange('all')}
                    className="inline-flex items-center gap-1 rounded-full border border-neutral-300 bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
                  >
                    <span>{DATE_RANGE_OPTIONS.find((d) => d.value === dateRange)?.label}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
                {activeMobileFilterCount >= 2 && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-medium text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>초기화</span>
                  </button>
                )}
              </div>
            )}

            {/* Desktop controls row */}
            <div className="hidden flex-wrap items-center gap-2 sm:flex">
              <div className="flex items-center rounded-xl border border-neutral-200 bg-neutral-100 p-1 dark:border-neutral-800 dark:bg-neutral-900/80">
                {DATE_RANGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onSelectDateRange(opt.value)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      dateRange === opt.value
                        ? 'bg-amber-400 text-neutral-950 shadow-sm'
                        : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {renderViewToggle()}

              <span className="ml-auto text-xs text-neutral-500 tabular-nums lg:ml-1 dark:text-neutral-400">
                검색 결과 <strong className="text-neutral-900 dark:text-neutral-200">{resultCount}</strong>건
              </span>
            </div>
          </div>

          {/* Desktop Region Bar */}
          <div className="hidden sm:flex sm:items-center sm:gap-2.5">
            <button
              type="button"
              onClick={() => onSelectRegion('전체')}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedRegion === '전체'
                  ? 'border-amber-400 bg-amber-50 text-amber-900 shadow-sm dark:border-amber-400/60 dark:bg-amber-400/15 dark:text-amber-200 dark:shadow-amber-500/10'
                  : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900/90 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-200'
              }`}
            >
              <span>전체</span>
              <span className="text-[11px] opacity-75 tabular-nums">{totalCount}건</span>
            </button>

            <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400/80" />
              <span>권역</span>
            </span>

            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
              {regions.map((region) => {
                const active = selectedRegion === region;
                const count = regionCounts[region] ?? 0;
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => onSelectRegion(active ? '전체' : region)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                      active
                        ? REGION_BADGE_CLASS[region].active
                        : 'border-neutral-200 bg-neutral-100 text-neutral-600 hover:border-neutral-300 hover:text-neutral-900 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400 dark:hover:border-neutral-700 dark:hover:text-neutral-200'
                    }`}
                  >
                    <span>{region}</span>
                    <span className="text-[10px] opacity-70 tabular-nums">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Bottom Sheet Filter */}
      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/60 backdrop-blur-xs sm:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="권역 필터"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="max-h-[82vh] w-full overflow-y-auto rounded-t-2xl border-t border-neutral-200 bg-white p-4 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-neutral-900 dark:text-neutral-100">
                권역 선택
              </h2>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
                aria-label="닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onSelectRegion('전체')}
                className={`rounded-full border px-3 py-1 text-xs font-medium ${
                  selectedRegion === '전체'
                    ? 'border-amber-400 bg-amber-50 text-amber-900 dark:border-amber-400/60 dark:bg-amber-400/20 dark:text-amber-200'
                    : 'border-neutral-200 bg-neutral-100 text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400'
                }`}
              >
                전체 ({totalCount})
              </button>
              {regions.map((region) => (
                <button
                  key={region}
                  type="button"
                  onClick={() => onSelectRegion(selectedRegion === region ? '전체' : region)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    selectedRegion === region
                      ? REGION_BADGE_CLASS[region].active
                      : 'border-neutral-200 bg-neutral-100 text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400'
                  }`}
                >
                  {region} ({regionCounts[region] ?? 0})
                </button>
              ))}
            </div>

            <div className="mt-5 flex gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-800">
              <button
                type="button"
                onClick={resetAllFilters}
                className="flex-1 rounded-xl border border-neutral-200 py-2 text-xs font-semibold text-neutral-700 dark:border-neutral-700 dark:text-neutral-300"
              >
                초기화
              </button>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="flex-1 rounded-xl bg-amber-400 py-2 text-xs font-bold text-neutral-950"
              >
                {resultCount}건 보기
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
