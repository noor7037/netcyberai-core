import { netcyberaiOrganizationJsonLd, serializeJsonLd } from '@/lib/seo';

export default function CompanyLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(netcyberaiOrganizationJsonLd()) }}
      />
    </>
  );
}
