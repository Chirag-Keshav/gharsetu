'use client';
import Link from 'next/link';
import { modeIncludesCare, modeIncludesList, statusLabel, type ServiceMode } from '@propcare/shared';
import { Card, Chevron, cx, Empty, ErrorAlert, Figure, Figures, LinkButton, Loading, PageHeader, StatusBadge } from '@/components/ui';
import { useApi } from '@/lib/api';
import { ago, dateLabel, inr } from '@/lib/format';
import { useMe } from '@/lib/session';
import type { OwnerBooking } from './bookings/page';

export interface PropertySummary {
  id: string;
  nickname: string;
  propertyType: string;
  locality: string;
  city: string;
  serviceMode: ServiceMode;
  status: string;
  verificationStatus: string;
  listing: { id: string; status: string; reference: string } | null;
  openRequests: number;
  upcomingStays: number;
  coverPhotoUrl: string | null;
}

interface RequestSummary {
  id: string;
  reference: string;
  title: string;
  status: string;
  urgency: string;
  property: { nickname: string } | null;
  category: string | null;
  submittedAt: string;
}

interface Attention {
  key: string;
  href: string;
  title: string;
  detail: string;
}

const MODE_LABEL: Record<ServiceMode, string> = { CARE: 'Care', LIST: 'Listed for stays', LIST_AND_CARE: 'Listed and cared for' };

function greeting() {
  const hour = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

function PropertyCard({ p }: { p: PropertySummary }) {
  const lists = modeIncludesList(p.serviceMode);
  return (
    <Link href={`/owner/properties/${p.id}`} className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-ink/25">
      <div className="vignette aspect-[16/10] bg-surface-2 [--vignette:0.3]">
        {p.coverPhotoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- pre-sized public variant
          <img src={p.coverPhotoUrl} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none" />
        ) : (
          <svg viewBox="0 0 40 40" aria-hidden className="absolute inset-0 m-auto h-14 w-14 text-sand">
            <path d="M12 33V19a8 8 0 0 1 16 0v14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            <path d="M7 33h26" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        )}
        <span className="absolute left-3 top-3 z-10 rounded-md bg-surface/90 px-2 py-1 text-xs font-medium text-ink">{MODE_LABEL[p.serviceMode]}</span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-[1.4rem] leading-snug">{p.nickname}</h3>
        <p className="text-sm text-muted">
          {p.locality}, {p.city}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {p.verificationStatus !== 'APPROVED' && <StatusBadge status={p.verificationStatus} label={`Verification: ${statusLabel(p.verificationStatus).toLowerCase()}`} />}
          {p.listing && p.listing.status !== 'PUBLISHED' && <StatusBadge status={p.listing.status} label={`Listing: ${statusLabel(p.listing.status).toLowerCase()}`} />}
        </div>
        <dl className="mt-auto grid grid-cols-2 gap-4 border-t border-line pt-4 text-sm">
          <div>
            <dt className="text-muted">Open requests</dt>
            <dd className="font-display text-xl tabular-nums">{modeIncludesCare(p.serviceMode) ? p.openRequests : '—'}</dd>
          </div>
          <div>
            <dt className="text-muted">Upcoming stays</dt>
            <dd className="font-display text-xl tabular-nums">{lists ? p.upcomingStays : '—'}</dd>
          </div>
        </dl>
      </div>
    </Link>
  );
}

export default function OwnerDashboard() {
  const { me } = useMe();
  const props = useApi<{ items: PropertySummary[] }>('/properties');
  const requests = useApi<{ items: RequestSummary[] }>('/service-requests?limit=25');
  const bookings = useApi<{ items: OwnerBooking[] }>('/bookings?scope=upcoming&limit=5');
  const payouts = useApi<{ items: Array<{ amountPaise: number; status: string }> }>('/owner/payouts?limit=100');
  const pendingPayout = payouts.data?.items.filter((p) => ['PENDING', 'ELIGIBLE', 'ON_HOLD'].includes(p.status)).reduce((s, p) => s + p.amountPaise, 0) ?? 0;
  const anyCare = props.data?.items.some((p) => modeIncludesCare(p.serviceMode));
  const anyList = props.data?.items.some((p) => modeIncludesList(p.serviceMode));
  const requestsWaiting = bookings.data?.items.filter((b) => b.status === 'REQUESTED') ?? [];

  // Things only the owner can move forward, most time-sensitive first.
  const attention: Attention[] = [
    ...requestsWaiting.map((b) => ({
      key: `b-${b.id}`,
      href: `/owner/bookings/${b.id}`,
      title: `Reply to ${b.guest.firstName}'s booking request`,
      detail: `${dateLabel(b.checkIn, { year: undefined })} → ${dateLabel(b.checkOut, { year: undefined })} · ${b.listing.title}`,
    })),
    ...(requests.data?.items ?? [])
      .filter((r) => r.status === 'QUOTATION_SENT' || r.status === 'NEEDS_INFORMATION')
      .map((r) => ({
        key: `r-${r.id}`,
        href: `/owner/requests/${r.id}`,
        title: r.status === 'QUOTATION_SENT' ? `Review the quote for “${r.title}”` : `Answer a question about “${r.title}”`,
        detail: `${r.reference} · ${r.property?.nickname ?? ''}`,
      })),
    ...(props.data?.items ?? [])
      .filter((p) => p.verificationStatus === 'NOT_SUBMITTED' || p.verificationStatus === 'REJECTED' || p.verificationStatus === 'EXPIRED')
      .map((p) => ({
        key: `p-${p.id}`,
        href: `/owner/properties/${p.id}?tab=verification`,
        title: `Verify ${p.nickname}`,
        detail: p.verificationStatus === 'REJECTED' ? 'Your documents need another look' : 'Upload ownership documents to start',
      })),
  ];

  const firstName = me?.user.fullName?.split(' ')[0];
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' });

  return (
    <>
      <PageHeader
        title={`${greeting()}${firstName ? `, ${firstName}` : ''}`}
        subtitle={today}
        actions={
          <>
            {anyCare && <LinkButton href="/owner/requests/new">New service request</LinkButton>}
            <LinkButton href="/owner/properties/new" variant="secondary">
              Add property
            </LinkButton>
          </>
        }
      />
      {props.isLoading && <Loading />}
      <ErrorAlert error={props.error} />

      {props.data && props.data.items.length > 0 && (
        <section aria-labelledby="attention" className="mb-10">
          <h2 id="attention" className="mb-3 font-display text-2xl">
            Needs your attention
          </h2>
          {attention.length ? (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {attention.map((a) => (
                <li key={a.key}>
                  <Link href={a.href} className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-2">
                    <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-accent" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{a.title}</span>
                      <span className="block truncate text-sm text-muted">{a.detail}</span>
                    </span>
                    <Chevron />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-3 rounded-xl border border-line bg-surface px-5 py-4 text-sm text-muted">
              <svg aria-hidden viewBox="0 0 20 20" className="h-5 w-5 text-ok" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4.5 10.5l3.5 3.5 7.5-8" />
              </svg>
              Nothing needs you right now. We will let you know when something does.
            </p>
          )}
        </section>
      )}

      <Figures className="mb-12">
        <Figure label="Properties" value={props.data?.items.length ?? '—'} />
        <Figure label="Open requests" value={props.data?.items.reduce((s, p) => s + p.openRequests, 0) ?? '—'} />
        <Figure label="Booking requests" value={requestsWaiting.length} href="/owner/bookings" note={requestsWaiting.length ? 'Respond before they expire' : undefined} />
        <Figure label="Upcoming payouts" value={inr(pendingPayout)} href="/owner/earnings" />
      </Figures>

      {props.data?.items.length === 0 && (
        <Empty title="Add your first property" action={<LinkButton href="/owner/properties/new">Add property</LinkButton>}>
          Tell us about the home you want cared for or listed.
        </Empty>
      )}

      {!!props.data?.items.length && (
        <section aria-labelledby="homes" className="mb-12">
          <h2 id="homes" className="mb-4 font-display text-2xl">
            Your homes
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {props.data.items.map((p) => (
              <PropertyCard key={p.id} p={p} />
            ))}
          </div>
        </section>
      )}

      <div className={cx('grid gap-6', anyCare && anyList && 'lg:grid-cols-2')}>
        {anyCare && (
          <Card className="min-w-0" title="Recent service requests" actions={<LinkButton href="/owner/requests/new" size="sm" variant="secondary">New request</LinkButton>} padded={false}>
            {requests.data?.items.length === 0 && <p className="p-5 text-sm text-muted">No requests yet.</p>}
            <ul className="divide-y divide-line">
              {requests.data?.items.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <Link href={`/owner/requests/${r.id}`} className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-surface-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{r.title}</p>
                      <p className="text-sm text-muted">
                        {r.reference} · {r.property?.nickname} · {ago(r.submittedAt)}
                      </p>
                    </div>
                    <StatusBadge status={r.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
        {anyList && (
          <Card className="min-w-0" title="Upcoming stays" actions={<Link href="/owner/bookings" className="text-sm font-medium text-brand underline-offset-4 hover:underline">All bookings</Link>} padded={false}>
            {bookings.data?.items.length === 0 && <p className="p-5 text-sm text-muted">No upcoming bookings.</p>}
            <ul className="divide-y divide-line">
              {bookings.data?.items.map((b) => (
                <li key={b.id}>
                  <Link href={`/owner/bookings/${b.id}`} className="block px-5 py-3.5 transition-colors hover:bg-surface-2">
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate font-medium">{b.guest.firstName}</p>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="text-sm text-muted">
                      {dateLabel(b.checkIn, { year: undefined })} → {dateLabel(b.checkOut, { year: undefined })} · {b.listing.title}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </>
  );
}
