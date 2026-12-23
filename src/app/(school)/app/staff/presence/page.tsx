import { redirect } from 'next/navigation';
import { isMonth } from '@/lib/staff/presence-rules';

// Staff presence used to be its own page (C572). Since C578 it is the "Today" tab of the Staff hub, with the month and
// the presence settings; this address stays for the dashboard's number, a person's profile and anything saved, and
// lands on that tab. ?show=today comes from the dashboard; ?show=month and ?month=YYYY-MM from a person's profile.
// (The page takes its props as every page does, with no default for the whole object.)
export default function StaffPresencePage({ searchParams = {} }: { searchParams?: { show?: string; month?: string } }) {
  const month = isMonth(searchParams.month) ? searchParams.month : null;
  const view = searchParams.show === 'month' || month ? `&view=month${month ? `&month=${month}` : ''}` : '';
  redirect(`/app/staff?tab=today${view}`);
}
