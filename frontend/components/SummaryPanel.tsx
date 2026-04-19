"use client";

import ModuleCard, { Typewriter } from "./ModuleCard";
import type { ModuleName } from "@/lib/api";

type Props = {
  module: any;
  jobId: string;
  onRegenerated: (name: ModuleName, data: any) => void;
  layoutId: string;
};

export default function SummaryPanel({ module, jobId, onRegenerated, layoutId }: Props) {
  return (
    <ModuleCard
      layoutId={layoutId}
      name="summary"
      label="Summary"
      module={module}
      rotation={-1.5}
      accent="acid"
      jobId={jobId}
      onRegenerated={onRegenerated}
      className="h-full flex flex-col"
    >
      {(data) => (
        <div className="text-lg md:text-xl font-medium leading-relaxed font-sans mb-2">
          <Typewriter text={data.text || ""} speed={1.5} />
        </div>
      )}
    </ModuleCard>
  );
}
