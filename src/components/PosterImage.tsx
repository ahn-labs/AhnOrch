import { useState } from 'react';
import { Music2 } from 'lucide-react';

interface PosterImageProps {
  posterUrl?: string;
  title: string;
  className?: string;
}

function toSafePosterUrl(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('./')) {
    return `${import.meta.env.BASE_URL}${trimmed.slice(2)}`;
  }
  return trimmed.replace(/^http:\/\/(?:www\.)?kopis\.or\.kr\//i, 'https://kopis.or.kr/');
}

export function PosterImage({ posterUrl, title, className = '' }: PosterImageProps) {
  const [failed, setFailed] = useState(false);
  const src = toSafePosterUrl(posterUrl);

  if (!src || failed) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-neutral-100 to-neutral-200 p-2 text-center dark:from-neutral-900 dark:to-neutral-950 ${className}`}
      >
        <Music2 className="h-6 w-6 text-amber-500/70 dark:text-amber-400/60" />
        <span className="line-clamp-3 text-[10px] font-medium leading-tight text-neutral-500 dark:text-neutral-400">
          {title}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${title} 포스터`}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
