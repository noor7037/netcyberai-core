'use client';

import { useEffect, useRef } from 'react';

// C720: a row that scrolls sideways opens with its chosen item in sight, in the middle when there is room: on a phone a
// state's language is often the fifth subject, past the edge. It moves the row only, never the page, and without motion.
export function ShowChosen({ chosen }: { chosen: string }) {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const row = mark.current?.parentElement;
    const item = row?.querySelector('[aria-current="page"]')?.parentElement;
    if (row && item) row.scrollLeft = item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2;
  }, [chosen]);
  return <span ref={mark} hidden />;
}
