"use client";

import { useSearchParams } from "next/navigation";
import type { Unit } from "@/lib/types";
import { StagePlay } from "./stage-play";
import { StageSelect } from "./stage-select";

// ?stage 가 없으면 스테이지 목록, 있으면 그 스테이지를 푼다.
export function LearnApp({ unit }: { unit: Unit }) {
  const stage = Number(useSearchParams().get("stage") ?? "");
  return (
    <div className="stu flex min-h-dvh flex-col">
      {stage > 0 ? <StagePlay unit={unit} stage={stage} /> : <StageSelect unit={unit} />}
    </div>
  );
}
