"use client";

import Link from "next/link";
import { ChevronRight, Play } from "lucide-react";
import { getUnit, getUnitsByGrade } from "@/data/curriculum";
import { standardName } from "@/data/standard-names";
import { unitStyle } from "@/data/unit-theme";
import { nextMission, unitStars } from "@/lib/growth";
import { masteryOf, type ProgressData } from "@/lib/progress";
import { unitAverage } from "@/lib/report";
import { learnHref } from "@/lib/routes";
import { runProgress, type SavedRun } from "@/lib/stage-run";
import type { Grade, Unit } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useLevel } from "./level";
import { btnClass, Percent } from "./ui";
import { UnitArt } from "./unit-art";

const CLIP = "[clip-path:polygon(22%_0,100%_0,100%_100%,0_100%)]";

export function isStarted(progress: ProgressData, unit: Unit) {
  return unit.standards.some((standard) => masteryOf(progress, standard.code) !== null);
}

// 단원 이름 옆의 짧은 상태: 밝은 화면은 별, 차분한 화면은 평균 숙달도, 안 푼 단원은 "시작 전".
export function UnitStatus({ progress, unit }: { progress: ProgressData; unit: Unit }) {
  const level = useLevel();
  if (!isStarted(progress, unit)) {
    return <span className="text-[12.5px] whitespace-nowrap text-stu-sub">시작 전</span>;
  }
  return level === "el" ? (
    <span className="text-[13px] font-bold whitespace-nowrap text-stu-star-ink">
      <span className="sr-only">별 </span>★ {unitStars(progress, unit)}/{unit.standards.length * 3}
    </span>
  ) : (
    <b className="text-[13px] whitespace-nowrap">숙달 {unitAverage(progress, unit)}%</b>
  );
}

// 스테이지별 숙달도. 아직 안 푼 스테이지는 이름만 보인다.
export function StandardLines({
  progress,
  unit,
  spread,
}: {
  progress: ProgressData;
  unit: Unit;
  spread?: boolean;
}) {
  return (
    <ul className="text-[12.5px] leading-[1.5]">
      {unit.standards.map((standard) => {
        const value = masteryOf(progress, standard.code);
        return (
          <li key={standard.code} className={cn(spread && "flex justify-between gap-2 text-stu-sub")}>
            <span>{standardName(standard.code)}</span>{" "}
            {value === null ? <span className="sr-only">시작 전</span> : <Percent value={value} />}
          </li>
        );
      })}
    </ul>
  );
}

// 학생 홈의 단원 칸. wide="top"이면 넓은 화면에서 그림을 위에 크게 둔다.
function UnitCard({ progress, unit, wide }: { progress: ProgressData; unit: Unit; wide: "side" | "top" }) {
  const level = useLevel();
  const started = isStarted(progress, unit);
  const top = wide === "top";
  return (
    <Link
      href={learnHref(unit.id)}
      style={unitStyle(unit)}
      className={cn(
        "unit-tint unit-band group relative block overflow-hidden rounded-(--stu-r) px-3.5 py-3 outline-offset-2 hover:brightness-[0.97]",
        level === "el" && "min-h-20 pr-27",
        level === "el" && (top ? "lg:p-0" : "lg:flex lg:flex-col lg:justify-center lg:pr-44"),
      )}
    >
      {level === "el" ? (
        <UnitArt
          unitId={unit.id}
          className={cn(
            "absolute inset-y-0 right-0 w-26",
            CLIP,
            top ? "lg:static lg:h-30 lg:w-auto lg:[clip-path:none]" : "lg:w-42",
          )}
        />
      ) : null}
      <div className={cn(level === "el" && top && "lg:px-4 lg:py-3")}>
        <p className={cn("leading-snug font-bold", level === "hs" && "flex items-start justify-between gap-2")}>
          <span>
            {unit.number}. {unit.title}
          </span>
          {level === "hs" ? <UnitStatus progress={progress} unit={unit} /> : null}
        </p>
        {started ? <StandardLines progress={progress} unit={unit} spread={level === "hs"} /> : null}
        {level === "el" ? <UnitStatus progress={progress} unit={unit} /> : null}
      </div>
    </Link>
  );
}

type Now = { unit: Unit; lead: string; title: string; action: string; href: string };

// 지금 할 일 하나: 풀던 스테이지가 있으면 그것, 없으면 다음에 할 스테이지나 단원 평가.
function nowOf(progress: ProgressData, grade: Grade, run: SavedRun | null): Now | null {
  const resumed = run ? getUnit(run.unitId) : undefined;
  if (run && resumed) {
    const { done, total } = runProgress(run as SavedRun<{ result?: unknown }>);
    const place = `${resumed.grade === grade ? "" : `${resumed.grade}학년 `}${resumed.number}단원`;
    return {
      unit: resumed,
      lead: `이어 풀기 · ${place}${run.stage ? ` 스테이지 ${run.stage}` : ""} · ${done}/${total}`,
      title: run.stage ? standardName(resumed.standards[run.stage - 1]?.code ?? "") : "틀린 문제 다시 풀기",
      action: "이어서 풀기",
      href: learnHref(resumed.id, run.stage ? { stage: run.stage } : { retry: run.retry }),
    };
  }
  const mission = nextMission(progress, grade);
  if (!mission) return null;
  const { unit } = mission;
  const exam = mission.kind === "exam";
  return {
    unit,
    lead: `지금 할 차례 · ${unit.number}단원${exam ? "" : ` 스테이지 ${mission.stage}`}`,
    title: exam ? "단원 평가" : standardName(unit.standards[(mission.stage ?? 1) - 1]?.code ?? ""),
    action: exam ? "평가 시작하기" : "시작하기",
    href: learnHref(unit.id, exam ? { exam: true } : { stage: mission.stage }),
  };
}

function NowCard({ progress, now }: { progress: ProgressData; now: Now }) {
  const level = useLevel();
  const { unit } = now;
  return (
    <section
      aria-label="지금 할 일"
      style={unitStyle(unit)}
      className={cn(
        "unit-tint unit-band relative overflow-hidden rounded-(--stu-r)",
        level === "el" && "lg:flex lg:min-h-[262px] lg:flex-col lg:justify-center lg:pr-[46%]",
      )}
    >
      {level === "el" ? (
        <UnitArt
          unitId={unit.id}
          className="h-26 sm:h-40 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[47%] lg:[clip-path:polygon(22%_0,100%_0,100%_100%,0_100%)]"
        />
      ) : null}
      <div className="px-3.5 pt-3 pb-3.5 lg:py-5 lg:pl-6">
        <p className="text-[12.5px]">{now.lead}</p>
        <h2 className="mb-2.5 text-[21px] leading-tight font-extrabold lg:mt-1 lg:mb-3.5 lg:text-[26px]">{now.title}</h2>
        <Link href={now.href} className={cn(btnClass(), "lg:w-auto lg:max-w-56")}>
          <Play className="size-3.5 fill-current" />
          {now.action}
        </Link>
        <Link href={learnHref(unit.id)} className="mt-2.5 flex items-end justify-between gap-2 hover:underline">
          <span>
            <StandardLines progress={progress} unit={unit} />
            <UnitStatus progress={progress} unit={unit} />
          </span>
          <span className="inline-flex shrink-0 items-center text-[12.5px] font-bold text-stu-pri-d">
            단원 지도
            <ChevronRight className="size-4" />
          </span>
        </Link>
      </div>
    </section>
  );
}

// 학생 홈의 단원들: 지금 할 단원을 가장 크게, 나머지는 교육과정 순서대로.
export function HomeUnits({ progress, grade, run }: { progress: ProgressData; grade: Grade; run: SavedRun | null }) {
  const level = useLevel();
  const now = nowOf(progress, grade, run);
  const rest = getUnitsByGrade(grade).filter((unit) => unit.id !== now?.unit.id);
  // 넓은 화면: 지금 할 단원 옆에 2개(남는 단원이 3개뿐이면 3개)를 세우고, 나머지는 아래 한 줄에 둔다.
  const beside = level === "hs" ? [] : rest.slice(0, rest.length === 3 ? 3 : 2);
  const below = level === "hs" ? rest : rest.slice(beside.length);
  return (
    <div className="flex flex-col gap-2 lg:gap-3">
      <div className={cn("grid gap-2 lg:gap-3", beside.length > 0 && "lg:grid-cols-[7fr_5fr]")}>
        {now ? <NowCard progress={progress} now={now} /> : null}
        {beside.length > 0 ? (
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-1 lg:gap-3">
            {beside.map((unit) => (
              <UnitCard key={unit.id} progress={progress} unit={unit} wide="side" />
            ))}
          </div>
        ) : null}
      </div>
      {below.length > 0 ? (
        <div
          className={cn(
            "grid gap-2 md:grid-cols-2 lg:gap-3",
            level === "el" && below.length === 3 && "lg:grid-cols-3",
            level === "el" && below.length === 4 && "lg:grid-cols-4",
          )}
        >
          {below.map((unit) => (
            <UnitCard key={unit.id} progress={progress} unit={unit} wide="top" />
          ))}
        </div>
      ) : null}
    </div>
  );
}

// 단원 그림 여섯 장을 이어 붙인 띠: 로그인·처음 방문·빈 오답 노트에서 쓴다.
export function ArtStrip({ grade = 4, gap }: { grade?: Grade; gap?: boolean }) {
  const units = getUnitsByGrade(grade);
  const shown = units.length >= 6 ? units : getUnitsByGrade(4);
  return (
    <div className={cn("grid grid-cols-3", gap ? "gap-2" : "md:grid-cols-6")}>
      {shown.map((unit) => (
        <UnitArt key={unit.id} unitId={unit.id} className={gap ? "h-19 rounded-(--stu-r) sm:h-28" : "h-23 lg:h-28"} />
      ))}
    </div>
  );
}
