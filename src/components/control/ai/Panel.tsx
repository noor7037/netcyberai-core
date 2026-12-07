"use client";

import type { ReactNode } from "react";
import { InfoTip } from "@/components/app-ui/InfoTip";
import { Panel as ConsolePanel } from "@/components/control/console/Console";

// A section of a Control → AI tab (W6-C, C397; the console look, C576): one Panel with its title, a "how" tip, and the
// section's data attribute (data-ai-prices, and so on) on the wrapper.
export function Panel({ title, how, marker, children }: { title: string; how?: string; marker: string; children: ReactNode }) {
  return (
    <div {...{ [marker]: "" }} className="min-w-0">
      <ConsolePanel title={title} actions={how ? <InfoTip>{how}</InfoTip> : undefined}>
        <div className="flex flex-col gap-3">{children}</div>
      </ConsolePanel>
    </div>
  );
}
