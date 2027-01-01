import Image from 'next/image';
import Link from 'next/link';
import { Container } from '@/components/ui/Container';
import { Icon } from '@/components/visual/Icons';
import { SectionHeading } from '@/components/visual/Primitives';

// Three free tools with a picture of what each one prints. The pictures are the tools' own drawings of the example
// school (src/lib/certificates/sheet, src/demo-fixture/certificate-examples.ts), saved as small files.
const TOOLS = [
  { slug: 'transfer-certificate-generator', picture: 'transfer-certificate', name: 'Transfer certificate', line: 'Hindi and English, with the usual CBSE lines if you need them.' },
  { slug: 'report-card-generator', picture: 'report-card', name: 'Report card', line: 'Type the marks. Totals, grades and attendance work themselves out.' },
  { slug: 'fee-receipt-generator', picture: 'fee-receipt', name: 'Fee receipt', line: 'Parent and office copies on one page, with the amount in words.' },
];

export function ThreeTools() {
  return (
    <section aria-labelledby="tools-title" className="bg-off-white">
      <Container className="flex flex-col gap-10 py-16 lg:py-24">
        <SectionHeading
          id="tools-title"
          eyebrow="Free tools"
          tone="product"
          title="Start with a document you need today"
          lead="Free for every school, with no login and no watermark. What you type stays in your browser."
        />
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {TOOLS.map((t) => (
            <li key={t.slug}>
              <Link
                href={`/free-tools/${t.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-3xl border border-slate/10 bg-white transition-shadow hover:shadow-[0_24px_50px_-28px_rgba(0,35,87,0.45)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
              >
                <span className="block aspect-[5/4] overflow-hidden border-b border-slate/10 bg-sapphire/5 px-8 pt-8 lg:px-12">
                  <Image
                    src={`/showcase/documents/${t.picture}.webp`}
                    alt={`${t.name} made with the free tool, for an example school`}
                    width={760}
                    height={855}
                    sizes="(min-width: 768px) 28vw, 84vw"
                    className="h-auto w-full rounded-t-md border border-b-0 border-slate/10 bg-white shadow-[0_18px_40px_-20px_rgba(6,18,51,0.5)]"
                  />
                </span>
                <span className="flex flex-1 flex-col p-6">
                  <span className="block text-xl font-extrabold text-slate">{t.name}</span>
                  <span className="mt-1.5 block pb-2 text-slate/80">{t.line}</span>
                  <span className="mt-auto inline-flex min-h-[44px] items-center gap-2 font-bold text-royal">
                    Make one free <Icon name="arrow" className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/free-tools"
          className="inline-flex min-h-[44px] w-fit items-center gap-2 font-bold text-royal underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal"
        >
          All free tools <Icon name="arrow" className="h-4 w-4" />
        </Link>
      </Container>
    </section>
  );
}
