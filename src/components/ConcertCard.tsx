import type { Concert } from '../types.ts';

interface ConcertCardProps {
  concert: Concert;
  todayIso: string;
}

const SOURCE_LABELS: Record<Concert['source'], string> = {
  KOPIS: 'KOPIS',
  CRAWL: '공식 크롤링',
  MANUAL: '직접 등록',
};

function getDDayLabel(startDate: string, endDate: string, todayIso: string): string | null {
  if (todayIso >= startDate && todayIso <= endDate) return '오늘 공연';
  if (startDate < todayIso) return null;

  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const diffDays = Math.round((startMs - todayMs) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return '오늘';
  return `D-${diffDays}`;
}

function formatDateRange(startDate: string, endDate: string): string {
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  const d = new Date(`${startDate}T00:00:00`);
  const weekday = days[d.getDay()];
  if (startDate === endDate) {
    return `${startDate} (${weekday})`;
  }
  return `${startDate} ~ ${endDate}`;
}

export function ConcertCard({ concert, todayIso }: ConcertCardProps) {
  const dday = getDDayLabel(concert.startDate, concert.endDate, todayIso);

  return (
    <article className="concert-card">
      <div className="card-top">
        <div className="badges">
          <span className={`region-badge region-${concert.region}`}>{concert.region}</span>
          {dday && <span className="dday-badge">{dday}</span>}
        </div>
        <span className="source-tag">{SOURCE_LABELS[concert.source]}</span>
      </div>

      <div className="concert-date">
        {formatDateRange(concert.startDate, concert.endDate)}
        {concert.timeInfo ? ` · ${concert.timeInfo}` : ''}
      </div>

      <h2 className="concert-title">{concert.title}</h2>
      <div className="concert-orch">{concert.orchestraName}</div>

      <div className="concert-details">
        <div>공연장: {concert.venue}</div>
        {concert.cast && <div>출연: {concert.cast}</div>}
        {concert.program && <div>프로그램: {concert.program}</div>}
      </div>

      <div className="card-footer">
        <span className="concert-details">출처 ID: {concert.sourceId}</span>
        {concert.ticketUrl && (
          <a
            className="ticket-link"
            href={concert.ticketUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            예매 / 안내 ↗
          </a>
        )}
      </div>
    </article>
  );
}
