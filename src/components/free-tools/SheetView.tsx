import { FONT_CSS } from '@/lib/certificates/sheet/svg';

// A finished page on screen: the same drawing the PDF is made from, with its own fonts.
export function SheetFonts() {
  return <style dangerouslySetInnerHTML={{ __html: FONT_CSS }} />;
}

export function SheetView({ svg, w, h, large }: { svg: string; w: number; h: number; large: boolean }) {
  return (
    <div
      className="w-full overflow-hidden rounded-sm border border-slate/15 bg-white shadow-[0_18px_50px_-18px_rgba(6,18,51,0.35)] [&_svg]:block [&_svg]:h-auto [&_svg]:w-full"
      // Fits the whole page on the screen; "Look closer" gives it the full width.
      style={large ? undefined : { maxWidth: `max(20rem, calc((100vh - 13rem) * ${(w / h).toFixed(4)}))` }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

export function SheetThumb({ svg }: { svg: string }) {
  return <span aria-hidden="true" className="block w-7 overflow-hidden rounded-[2px] border border-slate/25 bg-white [&_svg]:block [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />;
}
