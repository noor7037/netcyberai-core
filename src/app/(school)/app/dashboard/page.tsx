import { redirect } from 'next/navigation';

// The office has one home page (C688): My Day, with the school's numbers under the day's work. This address is kept for
// links and bookmarks made before: it opens the numbers there, for the same days and the same tab.
export const dynamic = 'force-dynamic';

export default function DashboardPage({ searchParams }: { searchParams: { range?: string; from?: string; to?: string; tab?: string } }) {
  const keep = new URLSearchParams(Object.entries(searchParams).filter(([k, v]) => ['range', 'from', 'to', 'tab'].includes(k) && typeof v === 'string') as [string, string][]).toString();
  redirect(`/app/my-day${keep ? `?${keep}` : ''}#numbers`);
}
