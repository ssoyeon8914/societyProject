"use client";

import { useSearchParams } from "next/navigation";
import type { Unit } from "@/lib/types";
import { ReviewPlay, StagePlay } from "./stage-play";
import { StageSelect } from "./stage-select";
import { UnitExam } from "./unit-exam";

// ?stage=N 스테이지, ?exam=1 단원 평가, ?retry=id,id 틀린 문제 다시 풀기, 없으면 스테이지 목록.
export function LearnApp({ unit }: { unit: Unit }) {
  const params = useSearchParams();
  const stage = Number(params.get("stage") ?? "");
  const retry = (params.get("retry") ?? "").split(",").filter(Boolean);
  let screen = <StageSelect unit={unit} />;
  if (stage > 0) screen = <StagePlay unit={unit} stage={stage} />;
  else if (params.get("exam")) screen = <UnitExam unit={unit} />;
  else if (retry.length > 0) screen = <ReviewPlay unit={unit} ids={retry} />;
  return <div className="stu flex min-h-dvh flex-col">{screen}</div>;
}
