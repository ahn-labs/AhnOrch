import type { DateRangeFilter, Region, ViewMode } from '../types.ts';

interface FilterBarProps {
  regions: Array<'전체' | Region>;
  selectedRegion: '전체' | Region;
  onSelectRegion: (region: '전체' | Region) => void;
  regionCounts: Record<'전체' | Region, number>;
  orchestras: string[];
  selectedOrchestra: string;
  onSelectOrchestra: (name: string) => void;
  dateRange: DateRangeFilter;
  onSelectDateRange: (range: DateRangeFilter) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
}

export function FilterBar({
  regions,
  selectedRegion,
  onSelectRegion,
  regionCounts,
  orchestras,
  selectedOrchestra,
  onSelectOrchestra,
  dateRange,
  onSelectDateRange,
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
}: FilterBarProps) {
  return (
    <section className="filter-panel" aria-label="공연 필터">
      <div className="filter-row">
        <div className="chip-group" role="tablist" aria-label="권역 선택">
          {regions.map((region) => (
            <button
              key={region}
              type="button"
              role="tab"
              aria-selected={selectedRegion === region}
              className={`chip ${selectedRegion === region ? 'active' : ''}`}
              onClick={() => onSelectRegion(region)}
            >
              {region} ({regionCounts[region] ?? 0})
            </button>
          ))}
        </div>

        <div className="view-toggle" role="group" aria-label="보기 방식">
          <button
            type="button"
            className={viewMode === 'list' ? 'active' : ''}
            onClick={() => onViewModeChange('list')}
          >
            리스트
          </button>
          <button
            type="button"
            className={viewMode === 'calendar' ? 'active' : ''}
            onClick={() => onViewModeChange('calendar')}
          >
            캘린더
          </button>
        </div>
      </div>

      <div className="filter-row">
        <div className="controls-group">
          <select
            className="select-input"
            aria-label="악단 선택"
            value={selectedOrchestra}
            onChange={(e) => onSelectOrchestra(e.target.value)}
          >
            <option value="전체">전체 악단</option>
            {orchestras.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <div className="chip-group" role="group" aria-label="기간 필터">
            {(
              [
                ['all', '전체 예정'],
                ['week', '이번 주'],
                ['month', '이번 달'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`chip ${dateRange === key ? 'active' : ''}`}
                onClick={() => onSelectDateRange(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <input
            type="search"
            className="search-input"
            placeholder="공연명, 공연장, 지휘자·곡목 검색..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>
    </section>
  );
}
