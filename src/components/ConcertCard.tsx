import { Calendar, ExternalLink, MapPin, Ticket } from 'lucide-react';
import type { Concert } from '../types.ts';
import {
  formatDateRange,
  getDDayLabel,
  REGION_BADGE_CLASS,
  SOURCE_LABELS,
} from '../utils/regionStyle.ts';
import { PosterImage } from './PosterImage.tsx';

interface ConcertCardProps {
  concert: Concert;
  todayIso: string;
  onSelect: (concert: Concert) => void;
}

function getGoogleMapsUrl(venue: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(venue)}`;
}

export function ConcertCard({ concert, todayIso, onSelect }: ConcertCardProps) {
  const dday = getDDayLabel(concert.startDate, concert.endDate, todayIso);
  const regionStyle = REGION_BADGE_CLASS[concert.region];

  return (
    <article
      onClick={() => onSelect(concert)}
      className="group flex cursor-pointer flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-3.5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-lg sm:p-4 dark:border-neutral-800/90 dark:bg-neutral-900/75 dark:hover:border-amber-500/50 dark:hover:bg-neutral-900"
    >
      <div className="flex items-start gap-3.5">
        <div className="aspect-[2/3] w-24 shrink-0 overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100 sm:w-28 dark:border-neutral-800 dark:bg-neutral-950">
          <PosterImage
            posterUrl={concert.posterUrl}
            title={concert.title}
            className="transition duration-300 group-hover:scale-[1.03]"
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1">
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

            <span className="shrink-0 rounded-md border border-neutral-200 bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400">
              {SOURCE_LABELS[concert.source]}
            </span>
          </div>

          <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-700 tabular-nums sm:text-xs dark:text-amber-300">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {formatDateRange(concert.startDate, concert.endDate)}
              {concert.timeInfo ? ` · ${concert.timeInfo}` : ''}
            </span>
          </div>

          <div>
            <h2 className="line-clamp-2 text-sm font-bold leading-snug text-neutral-900 transition group-hover:text-amber-700 sm:text-base dark:text-neutral-100 dark:group-hover:text-amber-300">
              {concert.title}
            </h2>
            <p className="mt-0.5 truncate text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              {concert.orchestraName}
            </p>
          </div>

          <div className="space-y-1 text-xs text-neutral-600 dark:text-neutral-400">
            <a
              href={getGoogleMapsUrl(concert.venue)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              title={`${concert.venue} 구글 지도에서 보기`}
              className="inline-flex max-w-full items-start gap-1.5 underline decoration-neutral-300 underline-offset-2 transition hover:text-amber-700 hover:decoration-amber-500 dark:decoration-neutral-700 dark:hover:text-amber-300"
            >
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-neutral-400 dark:text-neutral-500" />
              <span className="line-clamp-1">{concert.venue}</span>
            </a>
            {concert.ticketOpenInfo && (
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-cyan-700 tabular-nums dark:text-cyan-300">
                <Ticket className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">예매 오픈: {concert.ticketOpenInfo}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {concert.ticketUrl && (
        <div className="mt-auto flex items-center justify-end border-t border-neutral-100 pt-2.5 dark:border-neutral-800">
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
        </div>
      )}
    </article>
  );
}
