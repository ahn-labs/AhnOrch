import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Concert } from '../types.ts';
import { REGION_BADGE_CLASS } from '../utils/regionStyle.ts';

interface CalendarViewProps {
  concerts: Concert[];
  todayIso: string;
  onSelect: (concert: Concert) => void;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function CalendarView({ concerts, todayIso, onSelect }: CalendarViewProps) {
  const initialDate = useMemo(() => {
    const first = concerts[0]?.startDate ?? todayIso;
    const [y, m] = first.split('-').map(Number);
    return { year: y, month: m - 1 };
  }, [concerts, todayIso]);

  const [cursor, setCursor] = useState(initialDate);

  const cells = useMemo(() => {
    const firstDayOfMonth = new Date(cursor.year, cursor.month, 1);
    const startOffset = firstDayOfMonth.getDay();
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    return Array.from({ length: totalCells }, (_, i) => {
      const date = new Date(cursor.year, cursor.month, 1 - startOffset + i);
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const dd = String(date.getDate()).padStart(2, '0');
      const iso = `${yyyy}-${mm}-${dd}`;
      return {
        iso,
        day: date.getDate(),
        inCurrentMonth: date.getMonth() === cursor.month,
      };
    });
  }, [cursor]);

  const concertsByDay = useMemo(() => {
    const map = new Map<string, Concert[]>();
    for (const c of concerts) {
      const list = map.get(c.startDate) ?? [];
      list.push(c);
      map.set(c.startDate, list);
    }
    return map;
  }, [concerts]);

  const moveMonth = (delta: number) => {
    setCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  return (
    <section
      className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900/70"
      aria-label="월간 공연 캘린더"
    >
      <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-3 dark:border-neutral-800">
        <h2 className="text-base font-bold text-neutral-900 tabular-nums dark:text-neutral-100">
          {cursor.year}년 {cursor.month + 1}월
        </h2>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => moveMonth(-1)}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-700 transition hover:bg-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>이전 달</span>
          </button>
          <button
            type="button"
            onClick={() => moveMonth(1)}
            className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-100 px-2.5 py-1 text-xs font-medium text-neutral-700 transition hover:bg-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-200 dark:hover:bg-neutral-700"
          >
            <span>다음 달</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="grid min-w-[640px] grid-cols-7 sm:min-w-0">
          {WEEKDAYS.map((day, idx) => (
            <div
              key={day}
              className={`border-r border-b border-neutral-200 bg-neutral-100/80 py-2 text-center text-[11px] font-bold last:border-r-0 dark:border-neutral-800 dark:bg-neutral-950/70 ${
                idx === 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : idx === 6
                    ? 'text-sky-600 dark:text-sky-400'
                    : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {day}
            </div>
          ))}

          {cells.map((cell) => {
            const dayConcerts = concertsByDay.get(cell.iso) ?? [];
            const isToday = cell.iso === todayIso;
            return (
              <div
                key={cell.iso}
                className={`min-h-[96px] border-r border-b border-neutral-200 p-1.5 sm:min-h-[112px] sm:p-2 dark:border-neutral-800 ${
                  cell.inCurrentMonth
                    ? 'bg-white dark:bg-neutral-900/40'
                    : 'bg-neutral-50 text-neutral-400 dark:bg-neutral-950/60 dark:text-neutral-600'
                }`}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums ${
                      isToday
                        ? 'bg-amber-400 font-bold text-neutral-950'
                        : cell.inCurrentMonth
                          ? 'text-neutral-700 dark:text-neutral-300'
                          : 'text-neutral-400 dark:text-neutral-600'
                    }`}
                  >
                    {cell.day}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  {dayConcerts.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onSelect(c)}
                      title={`${c.orchestraName}: ${c.title}`}
                      className={`truncate rounded-md border px-1.5 py-0.5 text-left text-[10px] font-semibold shadow-xs transition hover:opacity-90 ${REGION_BADGE_CLASS[c.region].dot}`}
                    >
                      {c.title}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
