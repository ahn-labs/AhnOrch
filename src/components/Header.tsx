import { useEffect, useState, type RefObject } from 'react';
import { CalendarClock, Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../types.ts';

interface HeaderProps {
  updatedAt: string;
  theme: ThemeMode;
  onToggleTheme: () => void;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
}

function formatUpdatedAt(iso: string): string {
  return iso.replace('T', ' ').replace('+09:00', ' KST');
}

function formatCompactUpdatedAt(iso: string): string {
  // "2026-12-20T15:00:00+09:00" -> "12.20 15:00"
  const m = iso.match(/^\d{4}-(\d{2})-(\d{2})T(\d{2}:\d{2})/);
  return m ? `${m[1]}.${m[2]} ${m[3]}` : formatUpdatedAt(iso);
}

export function Header({
  updatedAt,
  theme,
  onToggleTheme,
  scrollContainerRef,
}: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const onScroll = () => {
      const y = el.scrollTop;
      const maxScroll = el.scrollHeight - el.clientHeight;
      setIsScrolled((prev) => {
        if (!prev && y > 60 && maxScroll > 180) return true;
        if (prev && y < 16) return false;
        return prev;
      });
    };
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [scrollContainerRef]);

  const compactBtnClass =
    'inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-1.5 py-1 text-[10px] font-medium text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-200/70 hover:text-neutral-950 sm:px-2 sm:py-1 sm:text-[11px] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-white';

  return (
    <header className="z-30 shrink-0 border-b border-neutral-200 bg-white/95 backdrop-blur-md transition-[padding] duration-200 dark:border-neutral-800/80 dark:bg-neutral-950/95">
      <div
        className={`mx-auto flex max-w-7xl flex-col px-3 transition-all duration-200 sm:gap-2 sm:px-6 sm:py-3.5 ${
          isScrolled ? 'gap-1 py-1.5' : 'gap-2 py-2.5'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}favicon.svg`}
              alt=""
              className={`shrink-0 transition-all duration-200 sm:h-9 sm:w-9 ${
                isScrolled ? 'h-6 w-6' : 'h-8 w-8'
              }`}
            />
            <div className="flex min-w-0 items-center gap-2">
              <h1
                className={`truncate font-bold tracking-tight text-neutral-900 transition-all duration-200 sm:text-xl dark:text-neutral-50 ${
                  isScrolled ? 'text-sm' : 'text-base'
                }`}
              >
                AhnOrch
              </h1>
              <span className="hidden rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 sm:inline-flex dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                대구·경북·부산·경남 교향악단
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <span
              className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-1.5 py-1 text-[10px] font-medium text-neutral-600 tabular-nums sm:px-2 sm:text-[11px] dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400"
              title={`마지막 데이터 갱신: ${formatUpdatedAt(updatedAt)}`}
            >
              <CalendarClock className="h-3 w-3 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="sm:hidden">{formatCompactUpdatedAt(updatedAt)}</span>
              <span className="hidden sm:inline">{formatUpdatedAt(updatedAt)}</span>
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
          </div>
        </div>

        <p
          className={`truncate text-[11px] text-neutral-500 transition-all duration-200 sm:block sm:text-xs dark:text-neutral-400 ${
            isScrolled ? 'hidden' : 'block'
          }`}
        >
          KOPIS · 악단 공식 일정 통합 공연 아카이브 (매일 오전 8시 업데이트)
        </p>
      </div>
    </header>
  );
}
