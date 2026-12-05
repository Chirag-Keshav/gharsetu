'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Empty, ErrorAlert, LinkButton, Loading, PageHeader, StatusBadge, Tabs } from '@/components/ui';
import { useApi } from '@/lib/api';
import { dateLabel, inr } from '@/lib/format';
import { RoleGate } from '@/lib/session';

export interface BookingSummary {
  id: string;
  reference: string;
  status: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  totalPaise: number;
  listing: { id: string; title: string; publicAreaLabel: string; coverPhoto: { sm: { url: string } } | null };
}

function Trips() {
  const [scope, setScope] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const { data, error, isLoading } = useApi<{ items: BookingSummary[] }>(`/bookings?scope=${scope}&limit=50`);
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <PageHeader title="My trips" actions={<LinkButton href="/search">Find a stay</LinkButton>} />
      <Tabs
        tabs={[
          { id: 'upcoming', label: 'Upcoming and requested' },
          { id: 'past', label: 'Past and cancelled' },
          { id: 'all', label: 'All' },
        ]}
        value={scope}
        onChange={setScope}
      />
      {isLoading && <Loading />}
      <ErrorAlert error={error} />
      {data && data.items.length === 0 && <Empty title="No trips here yet" action={<LinkButton href="/search">Explore stays</LinkButton>} />}
      <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {data?.items.map((b) => (
          <li key={b.id}>
            <Link href={`/trips/${b.id}`} className="group block">
              <div className="vignette aspect-[4/3] rounded-2xl bg-surface-2 [--vignette:0.32]">
                {b.listing.coverPhoto && (
                  // eslint-disable-next-line @next/next/no-img-element -- public variant
                  <img src={b.listing.coverPhoto.sm.url} alt="" width={480} height={320} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none" />
                )}
                <span className="absolute left-3 top-3 z-10 rounded-md bg-surface/90">
                  <StatusBadge status={b.status} />
                </span>
              </div>
              <p className="mt-4 text-sm text-muted">{b.listing.publicAreaLabel}</p>
              <p className="mt-1 font-display text-[1.35rem] leading-snug decoration-1 underline-offset-4 group-hover:underline">{b.listing.title}</p>
              <p className="mt-1 text-sm">
                {dateLabel(b.checkIn, { year: undefined })} → {dateLabel(b.checkOut)} <span className="text-muted">·</span> <span className="font-semibold tabular-nums">{inr(b.totalPaise)}</span>
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function TripsPage() {
  return <RoleGate role="CUSTOMER">{() => <Trips />}</RoleGate>;
}
