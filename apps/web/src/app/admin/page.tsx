'use client';
import Link from 'next/link';
import { AI_LABEL, statusLabel } from '@propcare/shared';
import { AiMark, Badge, Button, Card, Chevron, ErrorAlert, Figure, Figures, Loading, PageHeader } from '@/components/ui';
import { post, useApi } from '@/lib/api';
import { ago, type Tone } from '@/lib/format';
import { entityHref } from '@/lib/admin';
import { useAction } from '@/lib/use-action';

interface Dashboard {
  queues: Record<string, number>;
  attention: {
    safetyRequests: Array<{ id: string; reference: string; ageHours: number; unassigned: boolean }>;
    unclaimedRequests: Array<{ id: string; reference: string; ageHours: number; urgency: string }>;
    expiringBookingRequests: Array<{ id: string; reference: string; hoursLeft: number | null }>;
    oldestListings: Array<{ id: string; reference: string; waitingHours: number; propertyVerified: boolean }>;
    blockedWorkOrders: Array<{ id: string; reference: string; reason: string | null }>;
    openIssues: Array<{ id: string; reference: string; ageHours: number; subjectType: string }>;
  };
  labels: Record<string, { title: string; place: string | null }>;
  alerts: Array<{ id: string; type: string; entityType: string; entityId: string; createdAt: string }>;
}

interface Briefing {
  aiEnabled: boolean;
  briefing: {
    id: string;
    status: string;
    createdAt: string;
    isToday: boolean;
    output: {
      summary: string;
      highlights: Array<{ label: string; severity: string }>;
      risks: Array<{ label: string; severity: string }>;
      suggestedActions: Array<{ label: string; entityType: string; entityId: string; rationale: string; priority: number }>;
    } | null;
  } | null;
}

interface QueueItem {
  id: string;
  href: string;
  kind: string;
  tone: Tone;
  title: string;
  place: string | null;
  reference: string;
  meta: string;
}

const age = (hours: number) => (hours < 48 ? `${hours}h waiting` : `${Math.round(hours / 24)} days waiting`);

/** One ranked list: safety first, then anything with a deadline, then the oldest waiting work. */
function workQueue(d: Dashboard): QueueItem[] {
  const a = d.attention;
  const label = (id: string, fallback: string) => d.labels[id] ?? { title: fallback, place: null };
  const items: QueueItem[] = [
    ...a.safetyRequests.map((r) => ({ id: r.id, href: `/admin/requests/${r.id}`, kind: 'Safety', tone: 'danger' as const, ...label(r.id, r.reference), reference: r.reference, meta: `${age(r.ageHours)}${r.unassigned ? ', unassigned' : ''}` })),
    ...a.expiringBookingRequests.map((b) => ({ id: b.id, href: `/admin/bookings/${b.id}`, kind: 'Booking request', tone: 'warn' as const, ...label(b.id, b.reference), reference: b.reference, meta: b.hoursLeft === null ? '' : `${b.hoursLeft}h left` })),
    ...a.blockedWorkOrders.map((w) => ({ id: w.id, href: `/admin/work-orders/${w.id}`, kind: 'Blocked work', tone: 'warn' as const, ...label(w.id, w.reference), reference: w.reference, meta: w.reason ? statusLabel(w.reason) : '' })),
    ...a.unclaimedRequests.map((r) => ({ id: r.id, href: `/admin/requests/${r.id}`, kind: 'New request', tone: 'info' as const, ...label(r.id, r.reference), reference: r.reference, meta: `${age(r.ageHours)}, ${statusLabel(r.urgency).toLowerCase()}` })),
    ...a.oldestListings.map((l) => ({ id: l.id, href: `/admin/listings/${l.id}`, kind: 'Listing review', tone: 'neutral' as const, ...label(l.id, l.reference), reference: l.reference, meta: `${age(l.waitingHours)}${l.propertyVerified ? '' : ', property unverified'}` })),
    ...a.openIssues.map((i) => ({ id: i.id, href: `/issues/${i.id}`, kind: 'Issue', tone: 'neutral' as const, title: `Issue about a ${statusLabel(i.subjectType).toLowerCase()}`, place: null, reference: i.reference, meta: age(i.ageHours) })),
  ];
  // A safety request can also be among the oldest new ones; keep its first (highest) position.
  return items.filter((item, i) => items.findIndex((x) => x.id === item.id) === i);
}

function BriefingPanel() {
  const { data, mutate } = useApi<Briefing>('/admin/ai/briefing', { refreshInterval: (d) => (d?.briefing?.status === 'PENDING' ? 2000 : 0) });
  const { busy, error, run } = useAction();
  if (!data?.aiEnabled) return null;
  const b = data.briefing;
  return (
    <section aria-labelledby="briefing" className="rounded-xl border border-ai/25 bg-ai-soft/50">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-ai/15 px-5 py-3.5">
        <div>
          <h2 id="briefing" className="flex items-center gap-2 text-[15px] font-semibold text-ai">
            <AiMark /> Daily briefing
          </h2>
          <p className="mt-0.5 text-xs text-ai/80">{AI_LABEL}</p>
        </div>
        <Button size="sm" variant="ai" busy={busy === 'refresh'} onClick={() => run('refresh', async () => { await post('/admin/ai/briefing/refresh'); await mutate(); })}>
          Refresh
        </Button>
      </header>
      <div className="px-5 py-4 text-sm">
        {!b && <p className="text-muted">No briefing yet today.</p>}
        {b?.status === 'PENDING' && (
          <p className="text-muted" role="status">
            Preparing…
          </p>
        )}
        {b?.output && (
          <div className="space-y-4">
            <p className="leading-relaxed">{b.output.summary}</p>
            {b.output.risks.length > 0 && (
              <ul className="space-y-1.5">
                {b.output.risks.map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Badge tone={r.severity === 'HIGH' ? 'danger' : r.severity === 'MEDIUM' ? 'warn' : 'neutral'}>{statusLabel(r.severity)}</Badge> <span>{r.label}</span>
                  </li>
                ))}
              </ul>
            )}
            {b.output.suggestedActions.length > 0 && (
              <div>
                <p className="mb-1.5 font-medium">Suggested next steps</p>
                <ol className="space-y-2">
                  {[...b.output.suggestedActions]
                    .sort((x, y) => x.priority - y.priority)
                    .map((a, i) => (
                      <li key={i}>
                        <Link href={entityHref(a.entityType, a.entityId)} className="font-medium text-ink underline decoration-ai/40 underline-offset-4 hover:decoration-ai">
                          {a.label}
                        </Link>
                        <span className="block text-muted">{a.rationale}</span>
                      </li>
                    ))}
                </ol>
              </div>
            )}
            <p className="text-xs text-muted">Generated {ago(b.createdAt)}. Suggestions only: nothing changes until you act.</p>
          </div>
        )}
        <ErrorAlert error={error} />
      </div>
    </section>
  );
}

export default function AdminDashboard() {
  const { data, error, isLoading, mutate } = useApi<Dashboard>('/admin/dashboard', { refreshInterval: 60_000 });
  const { run } = useAction();
  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorAlert error={error} />;
  const q = data.queues;
  const queue = workQueue(data);
  // Smaller queues that still need someone, shown only when non-zero.
  const alsoWaiting = [
    [q.workOrdersAwaitingApproval, 'work order', 'to approve', '/admin/work-orders?status=SUBMITTED_FOR_REVIEW'],
    [q.blockedWorkOrders, 'blocked work order', '', '/admin/work-orders?status=BLOCKED'],
    [q.verificationsPending, 'verification', 'pending', '/admin/verifications'],
    [q.openIssues, 'open issue', '', '/admin/issues'],
    [q.payoutsEligible, 'payout', 'ready to pay', '/admin/payouts?status=ELIGIBLE'],
    [q.payoutsOnHold, 'payout', 'on hold', '/admin/payouts?status=ON_HOLD'],
    [q.bookingsAwaitingPayment, 'booking', 'awaiting payment', '/admin/bookings?status=AWAITING_PAYMENT'],
  ].filter(([n]) => Number(n) > 0) as Array<[number, string, string, string]>;

  return (
    <>
      <PageHeader
        title="Operations"
        subtitle={new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })}
      />
      <Figures className="mb-4">
        <Figure label="Safety requests" value={q.safetyRequests} href="/admin/requests?safety=true" note={q.safetyRequests ? 'Handle these first' : undefined} noteTone="danger" />
        <Figure label="Open requests" value={q.openRequests} href="/admin/requests" />
        <Figure label="Booking requests" value={q.bookingsRequested} href="/admin/bookings?status=REQUESTED" note={q.bookingRequestsNearExpiry ? `${q.bookingRequestsNearExpiry} expiring within 4 hours` : undefined} />
        <Figure label="Listings to review" value={q.listingsAwaitingReview} href="/admin/listings" note={q.editedListings ? `${q.editedListings} edited since review` : undefined} />
      </Figures>
      {alsoWaiting.length > 0 && (
        <p className="mb-10 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          <span>Also waiting:</span>
          {alsoWaiting.map(([n, noun, rest, href]) => (
            <Link key={href} href={href} className="text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
              {n} {noun}
              {n === 1 ? '' : 's'}
              {rest && ` ${rest}`}
            </Link>
          ))}
        </p>
      )}

      <div className="grid gap-8 xl:grid-cols-[1fr_400px]">
        <section aria-labelledby="queue" className="min-w-0">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 id="queue" className="font-display text-2xl">
              Work queue
            </h2>
            <p className="text-sm text-muted">Highest priority first</p>
          </div>
          {queue.length === 0 ? (
            <p className="rounded-xl border border-line bg-surface px-5 py-4 text-sm text-muted">The queue is clear.</p>
          ) : (
            <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
              {queue.map((item) => (
                <li key={item.id}>
                  <Link href={item.href} className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-5 py-3.5 transition-colors hover:bg-surface-2 sm:grid-cols-[8.5rem_1fr_auto_auto]">
                    <span className="col-span-2 sm:col-span-1">
                      <Badge tone={item.tone}>
                        <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
                        {item.kind}
                      </Badge>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{item.title}</span>
                      <span className="block truncate text-sm text-muted">
                        {item.reference}
                        {item.place && `, ${item.place}`}
                      </span>
                    </span>
                    <span className="hidden text-right text-sm tabular-nums text-muted sm:block">{item.meta}</span>
                    <Chevron />
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>

        <div className="space-y-6">
          <BriefingPanel />
          <Card title="Alerts" padded={false}>
            {data.alerts.length === 0 && <p className="p-5 text-sm text-muted">No open alerts.</p>}
            <ul className="divide-y divide-line text-sm">
              {data.alerts.map((al) => (
                <li key={al.id} className="flex items-center justify-between gap-2 px-5 py-2.5">
                  <Link href={entityHref(al.entityType, al.entityId)} className="font-medium underline-offset-4 hover:underline">
                    {statusLabel(al.type)}
                  </Link>
                  <span className="flex items-center gap-2 text-muted">
                    {ago(al.createdAt)}
                    <Button size="sm" variant="ghost" onClick={() => run(al.id, async () => { await post(`/admin/alerts/${al.id}/resolve`); await mutate(); })}>
                      Resolve
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
