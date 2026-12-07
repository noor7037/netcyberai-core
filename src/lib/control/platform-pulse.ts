import type { Sql } from '@/lib/jobs/types';

// The platform and infrastructure pulse for the Control dashboard (C577): every service the schools depend on, read
// from the records the platform already keeps. Totals only; no person is named. Filled in by the C577 platform slice.

export type PlatformPulse = Record<string, never>;

export async function loadPlatformPulse(_db: Sql): Promise<PlatformPulse> {
  return {};
}
