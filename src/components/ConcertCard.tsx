import { Calendar, ExternalLink, MapPin, Music2, Users } from 'lucide-react';
import type { Concert } from '../types.ts';
import {
  formatDateRange,
  getDDayLabel,
  REGION_BADGE_CLASS,
  SOURCE_LABELS,
} from '../utils/regionStyle.ts';

interface ConcertCardProps {
  concert: Concert;
  todayIso: string;
  onSelect: (concert: Concert) => void;
}

export function ConcertCard({ concert, todayIso, onSelect }: ConcertCardProps) {
  const dday = getDDayLabel(concert.startDate, concert.endDate, todayIso);
  const regionStyle = REGION_BADGE_CLASS[concert.region];

  return (
    <article
      onClick={() => onSelect(concert)}
      className="group flex cursor-pointer flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-lg dark:border-neutral-800/90 dark:bg-neutral-900/75 dark:hover:border-amber-500/50 dark:hover:bg-neutral-900"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${regionStyle.tag}`}
          >
            {concert.region}
          </span>
          {dday && (
            <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 tabular-nums dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300">
              {dday}
            </span>
          )}
        </div>

        <span className="rounded-md border border-neutral-200 bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400">
          {SOURCE_LABELS[concert.source]}
        </span>
      </div>

      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 tabular-nums dark:text-amber-300">
        <Calendar className="h-3.5 w-3.5 shrink-0" />
        <span>
          {formatDateRange(concert.startDate, concert.endDate)}
          {concert.timeInfo ? ` · ${concert.timeInfo}` : ''}
        </span>
      </div>

      <div>
        <h2 className="line-clamp-2 text-base font-bold leading-snug text-neutral-900 transition group-hover:text-amber-700 dark:text-neutral-100 dark:group-hover:text-amber-300">
          {concert.title}
        </h2>
        <p className="mt-1 text-xs font-semibold text-neutral-700 dark:text-neutral-300">
          {concert.orchestraName}
        </p>
      </div>

      <div className="space-y-1 text-xs text-neutral-600 dark:text-neutral-400">
        <div className="flex items-start gap-1.5">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-400 dark:text-neutral-500" />
          <span>{concert.venue}</span>
        </div>
        {concert.cast && (
          <div className="flex items-start gap-1.5">
            <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-400 dark:text-neutral-500" />
            <span className="line-clamp-1">{concert.cast}</span>
          </div>
        )}
        {concert.program && (
          <div className="flex items-start gap-1.5">
            <Music2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-400 dark:text-neutral-500" />
            <span className="line-clamp-2">{concert.program}</span>
          </div>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-neutral-100 pt-2.5 dark:border-neutral-800">
        <span className="truncate text-[11px] text-neutral-400 tabular-nums dark:text-neutral-500">
          {concert.sourceId}
        </span>
        {concert.ticketUrl && (
          <a
            href={concert.ticketUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-400/50 bg-amber-400 px-2.5 py-1 text-[11px] font-bold text-neutral-950 transition hover:bg-amber-300"
          >
            <span>예매 / 안내</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </article>
  );
}
