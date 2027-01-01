import type { ReactNode } from 'react';

// A closed part of a long Control screen (C692): one line to tap, with its number where it has one, and the rest under
// it. A native <details>, so it needs no script and stays open while the list inside is read again.
export function Fold({ title, children, ...rest }: { title: ReactNode; children: ReactNode } & Record<`data-${string}`, string>) {
  return (
    <details className="rounded-xl border border-slate/15 bg-white" {...rest}>
      <summary className="flex min-h-[44px] cursor-pointer items-center px-4 py-2 text-sm font-semibold text-sapphire">{title}</summary>
      <div className="flex flex-col gap-3 border-t border-slate/10 p-3">{children}</div>
    </details>
  );
}
