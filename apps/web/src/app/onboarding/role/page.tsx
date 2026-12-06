'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { mutate } from 'swr';
import { ErrorAlert, Loading } from '@/components/ui';
import { post } from '@/lib/api';
import { brand } from '@/lib/brand';
import { homeFor, useMe, type Me } from '@/lib/session';

/** Role selection after first sign-in (SPEC §3.1, ROLE-01). Admins never see this page. */
function RoleInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const returnTo = sp.get('returnTo');
  const { me, isLoading } = useMe();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    if (!me) return;
    if (me.activeRole === 'ADMIN') router.replace('/admin');
    else if (!me.onboarding.needsRole) router.replace(returnTo && returnTo.startsWith('/') ? returnTo : homeFor(me.activeRole));
  }, [me, router, returnTo]);

  const choose = async (role: 'OWNER' | 'CUSTOMER') => {
    setBusy(role);
    setError(null);
    try {
      const m = await post<Me>('/me/roles', { role });
      await mutate('/me', m, { revalidate: false });
      router.replace(role === 'OWNER' ? '/owner/start' : returnTo && returnTo.startsWith('/') ? returnTo : '/search');
    } catch (e) {
      setError(e);
      setBusy(null);
    }
  };

  if (isLoading || !me || !me.onboarding.needsRole) return <Loading />;
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-display text-3xl leading-tight sm:text-[2.5rem]">Welcome{me.user.fullName ? `, ${me.user.fullName.split(' ')[0]}` : ''}! How will you use {brand.productName}?</h1>
      <p className="mt-2 text-sm text-muted">You can add the other option later from your account menu.</p>
      <div className="mt-4">
        <ErrorAlert error={error} />
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {[
          { role: 'OWNER' as const, icon: <><path d="M7 20v-8a5 5 0 0 1 10 0v8" /><path d="M3.5 20h17" /></>, title: 'I own a property', text: 'Maintain it remotely, list it for short stays, or both.' },
          { role: 'CUSTOMER' as const, icon: <><rect x="4" y="7" width="16" height="12" rx="2" /><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 12h16" /></>, title: "I'm looking for a property", text: 'Find and book a verified home for your next stay.' },
        ].map((c) => (
          <button
            key={c.role}
            type="button"
            onClick={() => choose(c.role)}
            disabled={!!busy}
            className="cursor-pointer rounded-2xl border border-line bg-surface p-6 text-left transition-colors hover:border-brand focus-visible:border-brand disabled:opacity-60"
          >
            <span aria-hidden className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                {c.icon}
              </svg>
            </span>
            <span className="mt-5 block font-display text-2xl">{c.title}</span>
            <span className="mt-2 block text-sm leading-relaxed text-muted">{c.text}</span>
            {busy === c.role && <span className="mt-3 block text-sm text-brand">Setting up…</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function RolePage() {
  return (
    <Suspense fallback={<Loading />}>
      <RoleInner />
    </Suspense>
  );
}
