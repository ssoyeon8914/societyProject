"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { isExamOpen, isStageOpen, resolveLevel, useProgress } from "@/lib/progress";
import { learnHref } from "@/lib/routes";
import { unitStyle } from "@/data/unit-theme";
import type { Unit } from "@/lib/types";
import { ReviewPlay, StagePlay } from "./stage-play";
import { UnitExam } from "./unit-exam";
import { LevelContext } from "./level";
import { UnitMap } from "./unit-map";
import { btnClass, StuHeader } from "./ui";

// ?stage=N 스테이지, ?exam=1 단원 평가, ?retry=id,id 틀린 문제 다시 풀기, 없으면 단원 지도.
export function LearnApp({ unit }: { unit: Unit }) {
  const params = useSearchParams();
  const progress = useProgress();
  const stage = Number(params.get("stage") ?? "");
  const retry = (params.get("retry") ?? "").split(",").filter(Boolean);
  let screen = <UnitMap unit={unit} />;
  if (stage > 0) {
    screen = isStageOpen(progress, unit, stage - 1) ? (
      <StagePlay unit={unit} stage={stage} />
    ) : (
      <LockedNotice unit={unit} reason="앞 스테이지를 마치면 열려요." />
    );
  } else if (params.get("exam")) {
    screen = isExamOpen(progress, unit) ? (
      <UnitExam unit={unit} />
    ) : (
      <LockedNotice unit={unit} reason="스테이지를 모두 마치면 단원 평가가 열려요." />
    );
  } else if (retry.length > 0) {
    screen = <ReviewPlay unit={unit} ids={retry} />;
  }
  const level = resolveLevel(progress, unit.grade);
  return (
    <LevelContext value={level}>
      <div className="stu flex min-h-dvh flex-col" data-level={level} style={unitStyle(unit)}>
        {screen}
      </div>
    </LevelContext>
  );
}

// 잠긴 스테이지·평가를 주소로 바로 열었을 때
function LockedNotice({ unit, reason }: { unit: Unit; reason: string }) {
  return (
    <>
      <StuHeader backHref={learnHref(unit.id)} title={unit.title} subtitle="아직 잠겨 있어요" />
      <main className="mx-auto flex w-full max-w-[480px] flex-1 flex-col items-center justify-center gap-4 px-4 py-10 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-stu-bg text-stu-sub">
          <Lock className="size-7" />
        </span>
        <p className="text-lg font-extrabold">{reason}</p>
        <Link href={learnHref(unit.id)} className={btnClass()}>
          단원 지도로
        </Link>
      </main>
    </>
  );
}
