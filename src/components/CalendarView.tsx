import { useMemo, useState } from 'react';
import { ConcertCard } from './ConcertCard.tsx';
import type { Concert } from '../types.ts';

interface CalendarViewProps {
  concerts: Concert[];
  todayIso: string;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function CalendarView({ concerts, todayIso }: CalendarViewProps) {
  const initialDate = useMemo(() => {
    const first = concerts[0]?.startDate ?? todayIso;
    const [y, m] = first.split('-').map(Number);
    return { year: y, month: m - 1 };
  }, [concerts, todayIso]);

  const [cursor, setCursor] = useState(initialDate);
  const [selectedConcert, setSelectedConcert] = useState<Concert | null>(null);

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
    <section className="calendar-wrap" aria-label="월간 공연 캘린더">
      <div className="calendar-header">
        <h2>
          {cursor.year}년 {cursor.month + 1}월
        </h2>
        <div className="calendar-nav">
          <button type="button" onClick={() => moveMonth(-1)}>
            이전 달
          </button>
          <button type="button" onClick={() => moveMonth(1)}>
            다음 달
          </button>
        </div>
      </div>

      <div className="calendar-grid">
        {WEEKDAYS.map((day) => (
          <div key={day} className="calendar-weekday">
            {day}
          </div>
        ))}

        {cells.map((cell) => {
          const dayConcerts = concertsByDay.get(cell.iso) ?? [];
          return (
            <div
              key={cell.iso}
              className={`calendar-cell ${cell.inCurrentMonth ? '' : 'muted'}`}
            >
              <span className="day-num">{cell.day}</span>
              {dayConcerts.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`day-event region-${c.region}`}
                  title={`${c.orchestraName}: ${c.title}`}
                  onClick={() => setSelectedConcert(c)}
                >
                  {c.orchestraName}
                </button>
              ))}
            </div>
          );
        })}
      </div>

      {selectedConcert && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedConcert(null)}
        >
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modal-close"
              onClick={() => setSelectedConcert(null)}
            >
              닫기
            </button>
            <ConcertCard concert={selectedConcert} todayIso={todayIso} />
          </div>
        </div>
      )}
    </section>
  );
}
