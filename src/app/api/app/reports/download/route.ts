import type { NextRequest } from 'next/server';
import { dataDownload } from '@/lib/export/data-download';
import { appRoute } from '@/lib/frameworks/route';

// GET ?dataset=…&from=&to=&f.<filter>=…: one dataset of the school's data as a CSV, for the principal and the school
// admin; audited (C567, src/lib/export/data-download.ts). Under reports/**, so the Reports module's switch applies.
export async function GET(req: NextRequest) {
  return appRoute(req, (ctx) => dataDownload(ctx, req));
}
