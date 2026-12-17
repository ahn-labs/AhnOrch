import { useEffect } from 'react';
import { Banknote, Calendar, ExternalLink, MapPin, Music2, Ticket, Users, X } from 'lucide-react';
import type { Concert } from '../types.ts';
import {
  formatDateRange,
  getDDayLabel,
  REGION_BADGE_CLASS,
  SOURCE_LABELS,
} from '../utils/regionStyle.ts';
import { PosterImage } from './PosterImage.tsx';

interface ConcertModalProps {
  concert: Concert | null;
  todayIso: string;
  onClose: () => void;
}

export function ConcertModal({ concert, todayIso, onClose }: ConcertModalProps) {
  useEffect(() => {
    if (!concert) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [concert, onClose]);

  if (!concert) return null;

  const dday = getDDayLabel(concert.startDate, concert.endDate, todayIso);
  const regionStyle = REGION_BADGE_CLASS[concert.region];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={concert.title}
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl sm:p-6 dark:border-neutral-800 dark:bg-neutral-900"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="absolute top-4 right-4 rounded-lg border border-neutral-200 bg-neutral-100 p-1.5 text-neutral-600 transition hover:bg-neutral-200 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="mx-auto aspect-[2/3] w-36 shrink-0 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 shadow-sm sm:mx-0 sm:w-40 dark:border-neutral-800 dark:bg-neutral-950">
            <PosterImage posterUrl={concert.posterUrl} title={concert.title} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-2.5 flex flex-wrap items-center gap-1.5 pr-8">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${regionStyle.tag}`}
              >
                {concert.region}
              </span>
              {dday && (
                <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 tabular-nums dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-300">
                  {dday}
                </span>
              )}
              <span className="rounded-md border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-400">
                {SOURCE_LABELS[concert.source]}
              </span>
            </div>

            <h2 className="text-lg font-bold leading-snug text-neutral-900 sm:text-xl dark:text-neutral-50">
              {concert.title}
            </h2>
            <p className="mt-1 text-sm font-semibold text-amber-700 dark:text-amber-300">
              {concert.orchestraName}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2.5 rounded-xl border border-neutral-200 bg-neutral-50 p-3.5 text-xs text-neutral-700 sm:text-sm dark:border-neutral-800 dark:bg-neutral-950/60 dark:text-neutral-300">
          <div className="flex items-start gap-2">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              {formatDateRange(concert.startDate, concert.endDate)}
              {concert.timeInfo ? ` · ${concert.timeInfo}` : ''}
            </span>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400 dark:text-neutral-500" />
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(concert.venue)}`}
              target="_blank"
              rel="noopener noreferrer"
              title="구글 지도에서 보기"
              className="underline decoration-neutral-300 underline-offset-2 transition hover:text-amber-700 hover:decoration-amber-500 dark:decoration-neutral-700 dark:hover:text-amber-300"
            >
              {concert.venue}
            </a>
          </div>
          {concert.ticketOpenInfo && (
            <div className="flex items-start gap-2 font-medium text-cyan-700 dark:text-cyan-300">
              <Ticket className="mt-0.5 h-4 w-4 shrink-0" />
              <span>예매 오픈: {concert.ticketOpenInfo}</span>
            </div>
          )}
          {concert.price && (
            <div className="flex items-start gap-2">
              <Banknote className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400 dark:text-neutral-500" />
              <span>티켓 가격: {concert.price}</span>
            </div>
          )}
          {concert.cast && (
            <div className="flex items-start gap-2">
              <Users className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400 dark:text-neutral-500" />
              <span>{concert.cast}</span>
            </div>
          )}
          {concert.program && (
            <div className="flex items-start gap-2">
              <Music2 className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400 dark:text-neutral-500" />
              <span className="whitespace-pre-line">{concert.program}</span>
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <span className="text-[11px] text-neutral-400 tabular-nums dark:text-neutral-500">
            출처 ID: {concert.sourceId}
          </span>
          {concert.ticketUrl && (
            <a
              href={concert.ticketUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-neutral-950 transition hover:bg-amber-300"
            >
              <span>예매 / 공식 안내</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
