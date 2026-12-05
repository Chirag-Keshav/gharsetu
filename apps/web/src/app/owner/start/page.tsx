'use client';
import { useRouter } from 'next/navigation';
import { mutate } from 'swr';
import { cx, ErrorAlert, PageHeader } from '@/components/ui';
import { patch } from '@/lib/api';
import { brand } from '@/lib/brand';
import { useAction } from '@/lib/use-action';

// Line icons drawn on a 24px grid: wrench (care), key (stays), arched doorway (both).
const ICONS = {
  CARE: <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9l-3.8 3.8Z" />,
  LIST: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="M10.8 12.2 20 3M16 7l2.5 2.5M18.5 4.5 21 7" />
    </>
  ),
  LIST_AND_CARE: (
    <>
      <path d="M7 20v-8a5 5 0 0 1 10 0v8" />
      <path d="M3.5 20h17" />
    </>
  ),
};

const MODES = [
  { mode: 'CARE', title: 'Care for my property', body: 'Repairs, cleaning, inspections and upkeep, with quotes you approve before any work starts.' },
  { mode: 'LIST', title: 'List it for stays', body: 'Earn from short stays. We review your listing, take bookings and pay you out after each stay.' },
  { mode: 'LIST_AND_CARE', title: 'Both', body: 'List for stays and let us handle turnover cleaning and maintenance between guests.' },
] as const;

export default function OwnerStart() {
  const router = useRouter();
  const { busy, error, run } = useAction();
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={`What would you like ${brand.productName} to do?`} subtitle="You can change this per property later." />
      <div className="grid gap-4 md:grid-cols-3">
        {MODES.map((m) => (
          <button
            key={m.mode}
            type="button"
            disabled={!!busy}
            onClick={() =>
              run(m.mode, async () => {
                await patch('/owner/profile', { defaultServiceMode: m.mode });
                await mutate('/me');
                router.push(`/owner/properties/new?mode=${m.mode}`);
              })
            }
            className={cx('cursor-pointer rounded-2xl border border-line bg-surface p-6 text-left transition-colors hover:border-brand focus-visible:border-brand', busy === m.mode && 'opacity-60')}
          >
            <span aria-hidden className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                {ICONS[m.mode]}
              </svg>
            </span>
            <p className="mt-5 font-display text-2xl">{m.title}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted">{m.body}</p>
          </button>
        ))}
      </div>
      <div className="mt-4">
        <ErrorAlert error={error} />
      </div>
    </div>
  );
}
