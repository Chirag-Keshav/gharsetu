'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { mutate } from 'swr';
import { post, useApi } from '@/lib/api';
import { homeFor, switchRole, useMe, type Role } from '@/lib/session';
import { Wordmark } from './brand-mark';
import { cx } from './ui';

const NAV: Record<Role, Array<{ href: string; label: string }>> = {
  CUSTOMER: [
    { href: '/search', label: 'Explore stays' },
    { href: '/trips', label: 'My trips' },
  ],
  OWNER: [
    { href: '/owner', label: 'Dashboard' },
    { href: '/owner/bookings', label: 'Bookings' },
    { href: '/owner/earnings', label: 'Earnings' },
  ],
  ADMIN: [{ href: '/admin', label: 'Console' }],
};

export function Header() {
  const { me } = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const { data: notes } = useApi<{ unread: number }>(me?.activeRole ? '/notifications?limit=1' : null, { refreshInterval: 30_000 });
  const role = me?.activeRole ?? null;
  const links = role ? NAV[role] : [{ href: '/search', label: 'Explore stays' }];
  const otherRole: Role | null = role === 'OWNER' ? 'CUSTOMER' : role === 'CUSTOMER' ? 'OWNER' : null;
  // On the homepage the header floats over the hero photograph.
  const overlay = pathname === '/';
  const item = overlay ? 'text-white/85 hover:bg-white/10 hover:text-white' : 'text-ink/80 hover:bg-surface-2 hover:text-ink';

  const signOut = async () => {
    await post('/auth/logout');
    await mutate(() => true, undefined, { revalidate: false });
    router.push('/');
    router.refresh();
  };

  return (
    <header className={cx('z-30', overlay ? 'absolute inset-x-0 top-0 text-white' : 'sticky top-0 border-b border-line bg-canvas/90 text-ink backdrop-blur')}>
      <div className="mx-auto flex h-[72px] max-w-7xl items-center gap-6 px-4 sm:px-6">
        <Link href={role ? homeFor(role) : '/'} className="flex items-center gap-2">
          <Wordmark />
          {role === 'ADMIN' && <span className="rounded-md bg-brand-soft px-1.5 py-0.5 text-[11px] font-medium text-brand">Admin</span>}
        </Link>
        <nav aria-label="Main" className="hidden flex-1 items-center gap-1 md:flex">
          {links.map((l) => {
            const active = pathname === l.href || (l.href !== '/' && pathname.startsWith(`${l.href}/`));
            return (
              <Link key={l.href} href={l.href} aria-current={active ? 'page' : undefined} className={cx('rounded-lg px-3 py-2 text-sm font-medium transition-colors', item, active && (overlay ? 'text-white' : 'bg-surface-2 text-ink'))}>
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {me && otherRole && me.roles.includes(otherRole) && (
            <button
              type="button"
              onClick={async () => {
                await switchRole(otherRole);
                router.push(homeFor(otherRole));
              }}
              className={cx('hidden cursor-pointer rounded-lg border px-3 py-1.5 text-sm transition-colors sm:inline-flex', overlay ? 'border-white/40' : 'border-line', item)}
            >
              Switch to {otherRole === 'OWNER' ? 'owner' : 'guest'}
            </button>
          )}
          {me?.activeRole && (
            <Link href="/notifications" className={cx('relative grid h-10 w-10 place-items-center rounded-lg transition-colors', item)} aria-label={`Notifications${notes?.unread ? `, ${notes.unread} unread` : ''}`}>
              <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" />
                <path d="M10 20.5a2 2 0 0 0 4 0" />
              </svg>
              {!!notes?.unread && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-ink">{notes.unread}</span>}
            </Link>
          )}
          {me ? (
            <div className="relative">
              <button type="button" onClick={() => setMenu((m) => !m)} aria-expanded={menu} className={cx('flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors', item)}>
                <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                  {(me.user.fullName ?? '?').charAt(0).toUpperCase()}
                </span>
                <span className="hidden max-w-32 truncate sm:inline">{me.user.fullName ?? me.user.phoneMasked}</span>
              </button>
              {menu && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl border border-line bg-surface p-1.5 text-ink shadow-float" onMouseLeave={() => setMenu(false)}>
                  {links.map((l) => (
                    <Link key={l.href} href={l.href} onClick={() => setMenu(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-surface-2 md:hidden">
                      {l.label}
                    </Link>
                  ))}
                  {me.activeRole !== 'ADMIN' && (
                    <Link href="/account" onClick={() => setMenu(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-surface-2">
                      Account and preferences
                    </Link>
                  )}
                  {me && otherRole && me.roles.includes(otherRole) && (
                    <button
                      type="button"
                      onClick={async () => {
                        setMenu(false);
                        await switchRole(otherRole);
                        router.push(homeFor(otherRole));
                      }}
                      className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-2 sm:hidden"
                    >
                      Switch to {otherRole === 'OWNER' ? 'owner' : 'guest'}
                    </button>
                  )}
                  {me.activeRole === 'CUSTOMER' && !me.roles.includes('OWNER') && (
                    <Link href="/account#roles" onClick={() => setMenu(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-surface-2">
                      Also list or maintain a property
                    </Link>
                  )}
                  {me.activeRole === 'OWNER' && !me.roles.includes('CUSTOMER') && (
                    <Link href="/account#roles" onClick={() => setMenu(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-surface-2">
                      Also look for a stay
                    </Link>
                  )}
                  <button type="button" onClick={signOut} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-danger hover:bg-surface-2">
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/auth?intent=owner" className={cx('hidden rounded-lg px-3 py-2 text-sm font-medium transition-colors sm:inline-flex', item)}>
                List or care for your property
              </Link>
              <Link
                href={`/auth?returnTo=${encodeURIComponent(pathname)}`}
                className={cx('rounded-lg px-4 py-2 text-sm font-medium transition-colors', overlay ? 'bg-white text-deep hover:bg-white/90' : 'bg-brand text-brand-ink hover:bg-brand/90')}
              >
                Sign in
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
