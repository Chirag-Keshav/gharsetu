import { brand } from '@/lib/brand';

/** The mark: an arched doorway (home) standing on a line (bridge). Fixed colours in every theme. */
export function BrandMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={`shrink-0 ${className}`}>
      <rect width="32" height="32" rx="9" fill="#174F40" />
      <path d="M10.5 23.5V15a5.5 5.5 0 0 1 11 0v8.5" fill="none" stroke="#FFFEFA" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M6.5 23.5h19" stroke="#D6A56C" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** Mark plus product name. The name always comes from brand configuration. */
export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark />
      <span className="font-display text-[15px] uppercase tracking-[0.2em]">{brand.productName}</span>
    </span>
  );
}
