import Link from 'next/link';
import { Icon } from '@/components/visual/Icons';
import { brandSlogan, studentAppName } from '@/lib/site-config';
import { RecordPicture } from './RecordPicture';

// The home page's first screen (Noor, 1 Jan 2027): what it is in plain words, two doors of the same size, one picture.

const DOORS = [
  {
    href: '/book-demo',
    icon: '/brand/schoolingroot-icon.svg',
    title: 'For schools',
    text: 'Book a free demo with your own classes.',
    look: 'bg-sapphire text-white hover:bg-sapphire/90',
  },
  {
    href: '/topperroot',
    icon: '/brand/topperroot-icon.svg',
    title: `For families: ${studentAppName}`,
    text: 'An AI tutor and chapters for your child.',
    look: 'border-2 border-sapphire bg-white text-sapphire hover:bg-off-white',
  },
];

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="bg-white">
      <div className="nca-shell grid grid-cols-1 items-center gap-10 py-10 sm:py-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14 lg:py-20">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-1 text-sm font-semibold sm:flex-row sm:flex-wrap sm:gap-x-3 sm:text-base">
            <span className="text-royal">A truly AI-powered schooling ecosystem</span>
            <span className="text-slate/70">{brandSlogan}</span>
          </div>
          <h1 id="hero-title" className="text-[2.6rem] font-extrabold leading-[1.06] tracking-tight text-sapphire sm:text-6xl xl:text-7xl">
            <span className="block">One school record.</span> <span className="block">Everyone on the same page.</span>
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-slate sm:text-xl">
            SchoolingRoot keeps each child’s attendance, fees, homework and marks in one record, shows the office, teachers and parents their own part of it, and
            gives the child an AI tutor at home.
          </p>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {DOORS.map((d) => (
              <li key={d.href}>
                <Link
                  href={d.href}
                  className={`group flex h-full min-h-[104px] items-center gap-4 rounded-2xl p-5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal ${d.look}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector mark */}
                  <img src={d.icon} alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl" />
                  <span className="block flex-1">
                    <span className="block text-lg font-extrabold leading-tight">{d.title}</span>
                    <span className="mt-1 block text-sm leading-snug">{d.text}</span>
                  </span>
                  <Icon name="arrow" className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" />
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href="/product-tour"
            className="inline-flex min-h-[44px] w-fit items-center gap-2 font-semibold text-royal underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
          >
            Or look around the school app first <Icon name="arrow" className="h-4 w-4" />
          </Link>
        </div>
        <RecordPicture />
      </div>
    </section>
  );
}
