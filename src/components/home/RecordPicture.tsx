import { Icon } from '@/components/visual/Icons';
import { homeRecord as r } from '@/demo-fixture/home-record';
import { productName, studentAppName, teacherAppName } from '@/lib/site-config';

// The home page's one picture: a child's record in the middle and the four people around it, each with the one line
// they see. Plain HTML and two small line drawings, so it reads the same at 360 px and on a desktop.

function View({ who, app, icon, title, detail }: { who: string; app: string; icon: string; title: string; detail: string }) {
  return (
    <div className="rounded-2xl border border-slate/10 bg-white p-3.5 shadow-[0_10px_30px_-18px_rgba(0,35,87,0.35)] sm:p-5">
      <div className="flex items-center gap-2.5">
        {/* eslint-disable-next-line @next/next/no-img-element -- a fixed vector mark */}
        <img src={icon} alt="" width={28} height={28} className="h-7 w-7 shrink-0 rounded-lg" />
        <p className="leading-tight">
          <span className="block text-sm font-bold text-slate">{who}</span>
          <span className="block text-xs text-slate/70">{app}</span>
        </p>
      </div>
      <p className="mt-3">
        <span className="block text-base font-bold leading-snug text-sapphire sm:text-lg">{title}</span>
        <span className="block text-sm leading-snug text-slate/80">{detail}</span>
      </p>
    </div>
  );
}

// Two quiet lines between a row of cards and the record. `up`: the row below the record.
function Lines({ up = false }: { up?: boolean }) {
  const paths = up ? ['M50 0 C50 24 25 16 25 40', 'M50 0 C50 24 75 16 75 40'] : ['M25 0 C25 24 50 16 50 40', 'M75 0 C75 24 50 16 50 40'];
  return (
    <svg aria-hidden="true" viewBox="0 0 100 40" preserveAspectRatio="none" className="col-span-2 block h-8 w-full text-royal sm:h-10" fill="none" stroke="currentColor">
      {paths.map((d) => (
        <path key={d} d={d} strokeWidth="1.5" strokeOpacity="0.3" vectorEffect="non-scaling-stroke" />
      ))}
      {paths.map((d, i) => (
        <path key={`${d}-glow`} d={d} strokeWidth="2" vectorEffect="non-scaling-stroke" className="nca-record-glow" style={{ animationDelay: `${(up ? 3 : 0) + i * 1.5}s` }} />
      ))}
    </svg>
  );
}

export function RecordPicture() {
  return (
    <figure className="rounded-[2rem] border border-slate/10 bg-off-white p-4 sm:p-7">
      <div className="grid grid-cols-2 gap-x-3 sm:gap-x-5">
        <View who="School office" app={productName} icon="/brand/schoolingroot-icon.svg" {...r.office} />
        <View who="Teacher" app={teacherAppName} icon="/brand/teacherroot-icon.svg" {...r.teacher} />
        <Lines />
        <div className="col-span-2 flex items-center gap-4 rounded-2xl bg-sapphire p-4 text-white sm:mx-10 sm:p-5">
          <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/40 text-base font-extrabold">
            {r.child.initials}
          </span>
          <p className="leading-snug">
            <span className="block text-lg font-extrabold">{r.child.name}</span>
            <span className="block text-sm opacity-90">{r.child.className}, one school record</span>
          </p>
          <Icon name="check" className="ml-auto h-5 w-5 shrink-0" />
        </div>
        <Lines up />
        <View who="Child" app={studentAppName} icon="/brand/topperroot-icon.svg" {...r.student} />
        <View who="Parent" app={studentAppName} icon="/brand/topperroot-icon.svg" {...r.parent} />
      </div>
      <figcaption className="mt-4 text-center text-xs font-semibold text-slate/70">Example. Each person sees only their own part.</figcaption>
    </figure>
  );
}
