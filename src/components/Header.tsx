import { CalendarClock, Moon, RefreshCw, Sun } from 'lucide-react';
import type { ThemeMode } from '../types.ts';

interface HeaderProps {
  updatedAt: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenUpdate: () => void;
  isUpdating?: boolean;
}

function formatUpdatedAt(iso: string): string {
  return iso.replace('T', ' ').replace('+09:00', ' KST');
}

export function Header({
  updatedAt,
  theme,
  onToggleTheme,
  onOpenUpdate,
  isUpdating = false,
}: HeaderProps) {
  const compactBtnClass =
    'inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-1.5 py-1 text-[10px] font-medium text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-200/70 hover:text-neutral-950 sm:px-2 sm:py-1 sm:text-[11px] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-white';

  return (
    <header className="border-b border-neutral-200 bg-white/90 backdrop-blur-md dark:border-neutral-800/80 dark:bg-neutral-950/90">
      <div className="mx-auto flex max-w-7xl flex-col gap-1.5 px-3 py-2.5 sm:gap-2 sm:px-6 sm:py-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              alt=""
              className="h-8 w-8 shrink-0 sm:h-9 sm:w-9"
            />
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="truncate text-base font-bold tracking-tight text-neutral-900 sm:text-xl dark:text-neutral-50">
                AhnOrch
              </h1>
              <span className="hidden rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 sm:inline-flex dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                대구·경북·부산·경남 교향악단
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <span
              className="hidden items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-2 py-1 text-[11px] font-medium text-neutral-600 md:inline-flex dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400"
              title="마지막 데이터 갱신 시각"
            >
              <CalendarClock className="h-3 w-3 text-amber-600 dark:text-amber-400" />
              <span>{formatUpdatedAt(updatedAt)}</span>
            </span>

            <button
              type="button"
              onClick={onToggleTheme}
              className={compactBtnClass}
              title={theme === 'dark' ? '라이트 테마로 전환' : '다크 테마로 전환'}
              aria-label={theme === 'dark' ? '라이트 테마로 전환' : '다크 테마로 전환'}
            >
              {theme === 'dark' ? (
                <Sun className="h-3 w-3 text-amber-400" />
              ) : (
                <Moon className="h-3 w-3 text-neutral-700" />
              )}
              <span className="hidden sm:inline">{theme === 'dark' ? '라이트' : '다크'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenUpdate}
              className="inline-flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800 transition hover:bg-amber-100 sm:px-2.5 sm:text-[11px] dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25"
              title="공연 일정 업데이트 및 수집 상태 확인"
            >
              <RefreshCw className={`h-3 w-3 ${isUpdating ? 'animate-spin' : ''}`} />
              <span>업데이트</span>
            </button>
          </div>
        </div>

        <p className="truncate text-[11px] text-neutral-500 sm:text-xs dark:text-neutral-400">
          KOPIS · 악단 공식 일정 통합 공연 아카이브 (매일 오전 8시 업데이트)
        </p>
      </div>
    </header>
  );
}
