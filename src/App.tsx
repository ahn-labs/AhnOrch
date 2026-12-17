import { useMemo, useState } from 'react';
import snapshotRaw from '../data/concerts.json';
import { CalendarView } from './components/CalendarView.tsx';
import { ConcertCard } from './components/ConcertCard.tsx';
import { FilterBar } from './components/FilterBar.tsx';
import type { ConcertsSnapshot, DateRangeFilter, Region, ViewMode } from './types.ts';

const snapshot = snapshotRaw as ConcertsSnapshot;
const REGIONS: Array<'전체' | Region> = ['전체', '대구', '경북', '부산', '경남'];

function getKstTodayIso(): string {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

function formatUpdatedAt(iso: string): string {
  return iso.replace('T', ' ').replace('+09:00', ' KST');
}

function matchesDateRange(startDate: string, range: DateRangeFilter, todayIso: string): boolean {
  if (range === 'all') return true;
  if (range === 'month') {
    return startDate.slice(0, 7) === todayIso.slice(0, 7);
  }
  // 'week': today ~ today + 7 days
  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const diffDays = (startMs - todayMs) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= 7;
}

export default function App() {
  const todayIso = useMemo(() => getKstTodayIso(), []);
  const [selectedRegion, setSelectedRegion] = useState<'전체' | Region>('전체');
  const [selectedOrchestra, setSelectedOrchestra] = useState<string>('전체');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  const upcomingConcerts = useMemo(
    () => snapshot.concerts.filter((c) => c.endDate >= todayIso),
    [todayIso],
  );

  const regionCounts = useMemo(() => {
    const counts: Record<'전체' | Region, number> = {
      전체: upcomingConcerts.length,
      대구: 0,
      경북: 0,
      부산: 0,
      경남: 0,
    };
    for (const c of upcomingConcerts) {
      counts[c.region] += 1;
    }
    return counts;
  }, [upcomingConcerts]);

  const availableOrchestras = useMemo(() => {
    const set = new Set<string>();
    for (const c of upcomingConcerts) {
      if (selectedRegion === '전체' || c.region === selectedRegion) {
        set.add(c.orchestraName);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ko'));
  }, [upcomingConcerts, selectedRegion]);

  const filteredConcerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return upcomingConcerts.filter((c) => {
      if (selectedRegion !== '전체' && c.region !== selectedRegion) return false;
      if (selectedOrchestra !== '전체' && c.orchestraName !== selectedOrchestra) return false;
      if (!matchesDateRange(c.startDate, dateRange, todayIso)) return false;
      if (q) {
        const haystack = [c.title, c.orchestraName, c.venue, c.cast, c.program]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [upcomingConcerts, selectedRegion, selectedOrchestra, dateRange, searchQuery, todayIso]);

  const handleRegionChange = (region: '전체' | Region) => {
    setSelectedRegion(region);
    setSelectedOrchestra('전체');
  };

  return (
    <main className="page-shell">
      <header className="hero">
        <div className="hero-brand">
          <div className="brand-mark" aria-hidden="true">
            AO
          </div>
          <div>
            <h1>AhnOrch</h1>
            <p className="hero-subtitle">대구 · 경북 · 부산 · 경남 교향악단 공연일정</p>
          </div>
        </div>

        <div className="hero-meta">
          <span className="meta-pill">예정 공연 {filteredConcerts.length}건</span>
          <span>업데이트: {formatUpdatedAt(snapshot.updatedAt)}</span>
        </div>
      </header>

      <FilterBar
        regions={REGIONS}
        selectedRegion={selectedRegion}
        onSelectRegion={handleRegionChange}
        regionCounts={regionCounts}
        orchestras={availableOrchestras}
        selectedOrchestra={selectedOrchestra}
        onSelectOrchestra={setSelectedOrchestra}
        dateRange={dateRange}
        onSelectDateRange={setDateRange}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {filteredConcerts.length === 0 ? (
        <div className="empty-state">
          조건에 맞는 예정 공연이 없습니다. 필터를 변경하거나 검색어를 초기화해 보세요.
        </div>
      ) : viewMode === 'list' ? (
        <section className="concert-grid" aria-label="공연 목록">
          {filteredConcerts.map((concert) => (
            <ConcertCard key={concert.id} concert={concert} todayIso={todayIso} />
          ))}
        </section>
      ) : (
        <CalendarView concerts={filteredConcerts} todayIso={todayIso} />
      )}
    </main>
  );
}
