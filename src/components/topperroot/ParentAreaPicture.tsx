import { parentAreaExample as p } from '@/demo-fixture/home-record';

// The parent area as a still picture, in the app's own words and order: the week in counts, then the switches.
export function ParentAreaPicture() {
  return (
    <figure className="mx-auto w-full max-w-md rounded-[2rem] border border-slate/10 bg-paper p-5 sm:p-7">
      <div className="flex flex-col gap-4">
        <p className="text-lg font-extrabold text-ink">
          {p.child}, {p.className}
        </p>
        <div className="flex flex-col gap-2 rounded-2xl bg-white p-5">
          <p className="font-bold text-ink">This week</p>
          <p className="text-2xl font-extrabold leading-snug text-emerald">{p.week.answers} answers checked</p>
          <p className="text-ink">
            {p.week.right} right, in {p.week.topics} topics
          </p>
          <p className="text-sm text-ink">Recently: {p.recent.join(', ')}</p>
        </div>
        <ul className="flex flex-col divide-y divide-slate/10 rounded-2xl bg-white px-5 py-2">
          {p.consents.map((c) => (
            <li key={c.name} className="flex items-center justify-between py-3 text-ink">
              <span className="font-semibold">{c.name}</span>
              <span className="flex items-center gap-2 text-sm font-semibold">
                {c.on ? 'On' : 'Off'}
                <span aria-hidden="true" className={`flex h-6 w-11 items-center rounded-full p-0.5 ${c.on ? 'justify-end bg-emerald' : 'justify-start bg-slate/30'}`}>
                  <span className="h-5 w-5 rounded-full bg-white" />
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption className="mt-4 text-center text-xs font-semibold text-slate">Example of the parent area</figcaption>
    </figure>
  );
}
