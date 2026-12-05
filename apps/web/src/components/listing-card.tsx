import Link from 'next/link';
import { statusLabel } from '@propcare/shared';
import { inr } from '@/lib/format';
import type { ListingCardData } from '@/lib/server-api';

/** Search result card. Only the first visible card is an LCP candidate; the rest load lazily. */
export function ListingCard({ l, priority = false, query = '' }: { l: ListingCardData; priority?: boolean; query?: string }) {
  return (
    <Link href={`/stays/${l.id}${query}`} className="group block">
      <div className="vignette aspect-[4/3] rounded-2xl bg-surface-2 [--vignette:0.32]">
        {l.coverPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element -- variants are pre-sized WebP served by the API
          <img
            src={l.coverPhoto.sm.url}
            srcSet={`${l.coverPhoto.sm.url} ${l.coverPhoto.sm.width}w, ${l.coverPhoto.lg.url} ${l.coverPhoto.lg.width}w`}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            alt={l.title}
            width={l.coverPhoto.sm.width}
            height={l.coverPhoto.sm.height}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
            {...(priority ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })}
          />
        ) : (
          <div className="grid h-full place-items-center text-sm text-muted">Photos coming soon</div>
        )}
        {l.bookingMode === 'INSTANT' && <span className="absolute left-3 top-3 z-10 rounded-md bg-surface/90 px-2 py-1 text-xs font-medium text-ink">Instant book</span>}
      </div>
      <div className="pt-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-sm text-muted">{l.publicAreaLabel}</p>
          {l.ratingAvg ? (
            <p className="flex shrink-0 items-center gap-1 text-sm tabular-nums">
              <svg aria-hidden viewBox="0 0 20 20" className="h-3.5 w-3.5 text-accent" fill="currentColor">
                <path d="M10 1.8l2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.7l-5.1 2.8L6 11.8l-4.3-4 5.8-.7L10 1.8Z" />
              </svg>
              {l.ratingAvg.toFixed(1)} <span className="text-muted">({l.ratingCount})</span>
            </p>
          ) : (
            <p className="shrink-0 text-xs text-muted">New</p>
          )}
        </div>
        <h3 className="mt-1 line-clamp-2 font-display text-[1.35rem] leading-snug decoration-1 underline-offset-4 group-hover:underline">{l.title}</h3>
        <p className="mt-1 text-sm text-muted">
          {statusLabel(l.propertyType)} · {l.maxGuests} guests · {l.bedrooms} bedroom{l.bedrooms === 1 ? '' : 's'}
        </p>
        <p className="mt-2 text-sm">
          {l.stayTotalPaise ? (
            <>
              <span className="font-semibold tabular-nums">{inr(l.stayTotalPaise)}</span> <span className="text-muted">total</span>
            </>
          ) : (
            <>
              From <span className="font-semibold tabular-nums">{inr(l.priceFromPaise)}</span> <span className="text-muted">/ night</span>
            </>
          )}
        </p>
      </div>
    </Link>
  );
}
