import Image from 'next/image';
import Link from 'next/link';
import { ListingCard } from '@/components/listing-card';
import { NaturalLanguageSearch, SearchForm } from '@/components/search-form';
import { LinkButton } from '@/components/ui';
import { brand } from '@/lib/brand';
import { publicApi, type ListingCardData } from '@/lib/server-api';

export const revalidate = 60;

const CARE_STEPS = [
  ['Report an issue', 'Describe it in a few lines and add photos if you have them.'],
  ['Approve an itemised quote', 'See every line of the cost before any work starts.'],
  ['Work is scheduled around stays', 'Visits never clash with a confirmed booking.'],
  ['Follow it with photos', 'Before-and-after photos for every job, in one place.'],
  ['Pay when you accept', 'You pay once you have accepted the finished work.'],
] as const;

/** Homepage photograph, served from public/images. */
const COURTYARD = '/images/courtyard.jpg';

const MODES = [
  ['Maintain my property', 'Report an issue, approve an itemised quote, follow the work with before-and-after photos, and pay when you accept.'],
  ['List my property for stays', 'We verify your listing, take bookings and payments, and pay you out — at a lower commission than the big platforms.'],
  ['Both — list and maintain', 'Maintenance is scheduled around confirmed stays, with optional cleaning after each guest leaves.'],
] as const;

export default async function Home() {
  const featured = await publicApi<{ items: ListingCardData[] }>('/public/listings?sort=rating&limit=6', 60);
  return (
    <div>
      {/* Hero: one photograph, framed like a doorway. The header floats over it on this page. */}
      <section className="relative isolate overflow-hidden bg-deep text-white">
        <Image src={COURTYARD} alt="" priority fill sizes="100vw" className="-z-20 object-cover object-[50%_62%]" />
        <div
          aria-hidden
          className="absolute inset-0 -z-10"
          style={{
            background:
              'linear-gradient(180deg, rgb(12 22 17 / .55) 0%, transparent 22%), linear-gradient(90deg, rgb(12 24 18 / .7) 0%, rgb(12 24 18 / .38) 42%, transparent 68%), radial-gradient(ellipse 85% 85% at 55% 45%, transparent 55%, rgb(12 20 16 / .5) 100%)',
          }}
        />
        <div className="mx-auto grid min-h-[640px] max-w-7xl items-center px-4 pb-32 pt-32 sm:px-6 lg:min-h-[760px] lg:grid-cols-[1fr_auto]">
          <div>
            <h1 className="max-w-[14ch] font-display text-[clamp(3rem,6.2vw,5.75rem)] font-light leading-[1] tracking-[-0.02em]">Well-kept homes for unhurried stays.</h1>
            <p className="mt-6 max-w-md text-base leading-relaxed text-white/85 sm:text-lg">Verified villas and apartments across India, each one looked after by our own care team between guests.</p>
          </div>
          <div aria-hidden className="relative mr-4 hidden h-[340px] w-[250px] rotate-[1.5deg] overflow-hidden rounded-t-full rounded-b-md border-[6px] border-[#fffefa] shadow-float lg:block">
            <div className="vignette h-full w-full [--vignette:0.3]">
              {/* Scaled up to crop the arched alcove, so it needs a larger source than its box. */}
              <Image src={COURTYARD} alt="" fill sizes="640px" className="origin-[50%_46%] scale-[2.4] object-cover" />
            </div>
          </div>
        </div>
      </section>

      <div className="relative z-10 mx-auto -mt-14 max-w-5xl px-4 sm:px-6">
        <SearchForm dark />
      </div>

      <section className="mx-auto max-w-3xl px-4 pt-8 sm:px-6">
        <NaturalLanguageSearch />
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 pt-20 sm:px-6 sm:pt-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-4xl font-light tracking-[-0.015em] sm:text-5xl">Guest favourites</h2>
            <p className="mt-3 max-w-md text-muted">Our highest-rated homes right now, each verified before it goes live.</p>
          </div>
          <Link href="/search" className="text-sm font-medium text-brand underline-offset-4 hover:underline">
            See all stays
          </Link>
        </div>
        {featured?.items.length ? (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {featured.items.map((l) => (
              <ListingCard key={l.id} l={l} />
            ))}
          </div>
        ) : (
          <p className="text-muted">New stays are being reviewed. Check back soon.</p>
        )}
      </section>

      {/* Property care is half the product, so it gets a full section rather than a card. */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:py-28">
          <div className="vignette mx-auto aspect-[4/5] w-full max-w-md rounded-t-full rounded-b-2xl bg-surface-2 [--vignette:0.35]">
            <Image src={COURTYARD} alt="" fill sizes="(min-width: 1024px) 30vw, 90vw" className="object-cover object-[8%_80%]" />
          </div>
          <div>
            <h2 className="max-w-[16ch] font-display text-4xl font-light leading-[1.05] tracking-[-0.015em] sm:text-5xl">We look after the house while you are away.</h2>
            <p className="mt-5 max-w-lg leading-relaxed text-muted">
              Whether you live in another city or another country, {brand.productName} keeps your home in good order: repairs, upkeep and cleaning by local providers our team manages.
            </p>
            <ol className="mt-10 border-t border-line">
              {CARE_STEPS.map(([title, text], i) => (
                <li key={title} className="grid grid-cols-[2.5rem_1fr] gap-x-4 border-b border-line py-4 sm:grid-cols-[2.5rem_14rem_1fr]">
                  <span className="font-display text-xl text-accent tabular-nums">{i + 1}</span>
                  <span className="font-medium">{title}</span>
                  <span className="col-start-2 text-sm text-muted sm:col-start-3 sm:pt-0.5">{text}</span>
                </li>
              ))}
            </ol>
            <LinkButton href="/auth?intent=owner" size="lg" className="mt-10">
              List or care for your property
            </LinkButton>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <h2 className="font-display text-3xl font-light tracking-[-0.01em] sm:text-4xl">Choose how much we handle</h2>
        <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
          {MODES.map(([title, text]) => (
            <div key={title} className="border-t border-ink/20 pt-5">
              <h3 className="font-display text-2xl">{title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{text}</p>
            </div>
          ))}
        </div>
        <Link href="/auth?intent=owner" className="mt-12 inline-flex text-sm font-medium text-brand underline-offset-4 hover:underline">
          Get started as an owner with {brand.productName}
        </Link>
      </section>
    </div>
  );
}
