import { useEffect, useMemo, useState } from 'react';
import { Music } from 'lucide-react';
import snapshotRaw from '../data/concerts.json';
import { CalendarView } from './components/CalendarView.tsx';
import { ConcertCard } from './components/ConcertCard.tsx';
import { ConcertModal } from './components/ConcertModal.tsx';
import { FilterBar } from './components/FilterBar.tsx';
import { Header } from './components/Header.tsx';
import { UpdateModal } from './components/UpdateModal.tsx';
import type {
  Concert,
  ConcertsSnapshot,
  DateRangeFilter,
  Region,
  ThemeMode,
  ViewMode,
} from './types.ts';

const initialSnapshot = snapshotRaw as ConcertsSnapshot;
const REGIONS: Region[] = ['대구', '경북', '부산', '경남'];
const THEME_STORAGE_KEY = 'ahnorch:theme:v1';

function getInitialTheme(): ThemeMode {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function getKstTodayIso(): string {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().slice(0, 10);
}

function matchesDateRange(startDate: string, range: DateRangeFilter, todayIso: string): boolean {
  if (range === 'all') return true;
  if (range === 'month') {
    return startDate.slice(0, 7) === todayIso.slice(0, 7);
  }
  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const diffDays = (startMs - todayMs) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= 7;
}

export default function App() {
  const todayIso = useMemo(() => getKstTodayIso(), []);
  const [snapshot, setSnapshot] = useState<ConcertsSnapshot>(initialSnapshot);
  const [selectedRegion, setSelectedRegion] = useState<'전체' | Region>('전체');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedConcert, setSelectedConcert] = useState<Concert | null>(null);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const upcomingConcerts = useMemo(
    () => snapshot.concerts.filter((c) => c.endDate >= todayIso),
    [snapshot, todayIso],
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

  const filteredConcerts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return upcomingConcerts.filter((c) => {
      if (selectedRegion !== '전체' && c.region !== selectedRegion) return false;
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
  }, [upcomingConcerts, selectedRegion, dateRange, searchQuery, todayIso]);

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-100">
      <Header
        updatedAt={snapshot.updatedAt}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenUpdate={() => setUpdateModalOpen(true)}
        isUpdating={isUpdating}
      />

      <FilterBar
        regions={REGIONS}
        selectedRegion={selectedRegion}
        onSelectRegion={setSelectedRegion}
        regionCounts={regionCounts}
        dateRange={dateRange}
        onSelectDateRange={setDateRange}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        resultCount={filteredConcerts.length}
        totalCount={upcomingConcerts.length}
      />

      <main className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-8">
        {filteredConcerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-300 py-20 text-center dark:border-neutral-800">
            <Music className="h-10 w-10 text-neutral-400 dark:text-neutral-600" />
            <p className="mt-3 text-base font-medium text-neutral-700 dark:text-neutral-300">
              조건에 맞는 예정 공연이 없습니다
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              검색어나 필터 조건을 변경해 보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedRegion('전체');
                setDateRange('all');
              }}
              className="mt-4 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-800 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              필터 초기화
            </button>
          </div>
        ) : viewMode === 'list' ? (
          <section
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
            aria-label="공연 목록"
          >
            {filteredConcerts.map((concert) => (
              <ConcertCard
                key={concert.id}
                concert={concert}
                todayIso={todayIso}
                onSelect={setSelectedConcert}
              />
            ))}
          </section>
        ) : (
          <CalendarView
            concerts={filteredConcerts}
            todayIso={todayIso}
            onSelect={setSelectedConcert}
          />
        )}
      </main>

      <footer className="border-t border-neutral-200 py-8 text-center text-xs text-neutral-500 dark:border-neutral-900">
        <p>AhnOrch · 대구·경북·부산·경남 교향악단 공연일정 통합 아카이브</p>
        <p className="mt-1">
          Schedule data powered by{' '}
          <a
            href="https://www.kopis.or.kr/"
            target="_blank"
            rel="noreferrer"
            className="text-neutral-600 underline hover:text-amber-600 dark:text-neutral-400 dark:hover:text-amber-300"
          >
            KOPIS
          </a>{' '}
          &amp; orchestra official schedules · Updated daily at 08:00 KST.
        </p>
      </footer>

      <ConcertModal
        concert={selectedConcert}
        todayIso={todayIso}
        onClose={() => setSelectedConcert(null)}
      />

      <UpdateModal
        open={updateModalOpen}
        onClose={() => setUpdateModalOpen(false)}
        snapshot={snapshot}
        onSnapshotUpdated={setSnapshot}
        onUpdatingChange={setIsUpdating}
      />
    </div>
  );
}
