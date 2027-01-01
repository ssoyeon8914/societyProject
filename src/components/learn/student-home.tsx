"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, LockKeyhole, Play } from "lucide-react";
import { GRADES, getUnit } from "@/data/curriculum";
import { standardName } from "@/data/standard-names";
import { levelInfo, nextMission, type Mission } from "@/lib/growth";
import { resolveLevel, setStudentGrade, useProgress } from "@/lib/progress";
import { learnHref, TEACHER_HOME } from "@/lib/routes";
import { runProgress, useActiveRun, type SavedRun } from "@/lib/stage-run";
import { GUEST_ID, NAME_MAX, nameProblem, renameProfile, useProfiles } from "@/lib/profiles";
import type { Grade } from "@/lib/types";
import { cn } from "@/lib/utils";
import { UnitGrid } from "./growth-page";
import { Buddy, Card } from "./ui";
import { StudentShell } from "./student-shell";

// 학생 홈: 학년을 기억하고, "오늘의 탐험" 한 번으로 지금 할 스테이지를 바로 시작한다.
export function StudentHome() {
  const progress = useProgress();
  const grade = progress.settings.grade as Grade | undefined;
  const theme = resolveLevel(progress, grade);
  const [picking, setPicking] = useState(false);
  const level = levelInfo(progress);
  const active = useActiveRun();
  const { activeProfile } = useProfiles();

  const teacherLink = (
    <Link
      href={TEACHER_HOME}
      className="inline-flex items-center gap-1 rounded-full border border-stu-line px-2.5 py-1 text-xs font-bold text-stu-sub hover:text-stu-ink"
    >
      <LockKeyhole className="size-3.5" />
      선생님
    </Link>
  );

  return (
    <StudentShell right={teacherLink}>
      <main className="mx-auto flex w-full max-w-[1000px] flex-col gap-4 px-4 py-5 lg:px-10">
        {!grade || picking ? (
          <GradePicker
            first={!grade}
            current={grade}
            askName={!grade && activeProfile.id === GUEST_ID && activeProfile.name === "게스트"}
            onPick={(value, name) => {
              // 처음 방문 때 적은 별명은 게스트 프로필 이름이 된다.
              if (name && !nameProblem(name, activeProfile.id)) renameProfile(activeProfile.id, name);
              setStudentGrade(value);
              setPicking(false);
            }}
          />
        ) : null}

        {grade ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setPicking((value) => !value)}
                aria-expanded={picking}
                className="inline-flex items-center gap-2 rounded-full border border-stu-line bg-stu-surf py-1 pr-3 pl-1 text-sm font-bold"
              >
                <span className="rounded-full bg-stu-pri px-2.5 py-0.5 text-white">{grade}학년</span>
                학년 바꾸기
                <ChevronDown className="size-4 text-stu-sub" />
              </button>
              <Link href="/me" className="rounded-full bg-stu-pri-50 px-3 py-1 text-xs font-bold text-stu-pri">
                {theme === "el" ? `탐험가 Lv.${level.level}` : `학습 레벨 ${level.level}`}
              </Link>
            </div>
            {active ? (
              <ResumeCard run={active} />
            ) : (
              <MissionCard mission={nextMission(progress, grade)} theme={theme} />
            )}
            <UnitGrid title={`${grade}학년 단원`} grade={grade} />
          </>
        ) : null}
      </main>
    </StudentShell>
  );
}

function GradePicker({
  first,
  current,
  askName,
  onPick,
}: {
  first: boolean;
  current?: Grade;
  askName: boolean;
  onPick: (grade: Grade, name: string) => void;
}) {
  const [name, setName] = useState("");
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        {first ? <Buddy size="lg" /> : null}
        <div>
          <p className="text-lg font-extrabold">{first ? "반가워요! 몇 학년인가요?" : "학년을 골라 주세요"}</p>
          <p className="text-xs text-stu-sub">고른 학년은 이 기기에 기억해 둘게요. 언제든 바꿀 수 있어요.</p>
        </div>
      </div>
      {askName ? (
        <label className="flex flex-col gap-1 text-xs text-stu-sub">
          별명 (선택 · 실제 이름 대신 별명을 써 주세요)
          <input
            value={name}
            maxLength={NAME_MAX}
            onChange={(event) => setName(event.target.value)}
            placeholder="예: 별빛탐험가"
            className="min-h-11 rounded-(--stu-r) border-2 border-stu-line bg-stu-surf px-3 text-base text-stu-ink outline-none focus:border-stu-pri"
          />
        </label>
      ) : null}
      <div className="grid grid-cols-4 gap-2">
        {GRADES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onPick(item, name)}
            aria-pressed={item === current}
            className={cn(
              "min-h-14 rounded-(--stu-r) border-2 text-lg font-black",
              item === current
                ? "border-stu-pri bg-stu-pri-50 text-stu-pri"
                : "border-stu-line bg-stu-surf hover:border-stu-pri",
            )}
          >
            {item}학년
          </button>
        ))}
      </div>
    </Card>
  );
}

function MissionCard({ mission, theme }: { mission: Mission | null; theme: "el" | "hs" }) {
  if (!mission) return null;
  const { unit } = mission;
  const what = mission.kind === "exam" ? "단원 평가" : `스테이지 ${mission.stage}`;
  const href =
    mission.kind === "exam"
      ? learnHref(unit.id, { exam: true })
      : learnHref(unit.id, { stage: mission.stage });
  return (
    <div className="flex items-center gap-3 rounded-(--stu-r) bg-stu-pri p-5 text-white shadow-(--stu-lift)">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-white/80">{theme === "el" ? "오늘의 탐험" : "다음 학습"}</p>
        <p className="mt-0.5 text-xl font-black">
          {unit.number}단원 · {what}
        </p>
        <p className="truncate text-sm text-white/85">
          {mission.kind === "stage" && mission.stage
            ? `${standardName(unit.standards[mission.stage - 1]?.code ?? "")} · ${unit.title}`
            : unit.title}
        </p>
      </div>
      <Link
        href={href}
        className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-(--stu-r) bg-white px-5 text-base font-black text-stu-pri hover:bg-stu-pri-50"
      >
        {theme === "el" ? "출발" : "시작"}
        <Play className="size-4 fill-current" />
      </Link>
    </div>
  );
}

// 풀던 스테이지가 있으면 "오늘의 탐험" 대신 이어 풀기를 먼저 보여 준다.
function ResumeCard({ run }: { run: SavedRun }) {
  const unit = getUnit(run.unitId);
  if (!unit) return null;
  const { done, total } = runProgress(run as SavedRun<{ result?: unknown }>);
  const what = run.stage ? `${unit.number}단원 · 스테이지 ${run.stage}` : "틀린 문제 다시 풀기";
  const name = run.stage ? standardName(unit.standards[run.stage - 1]?.code ?? "") : unit.title;
  const href = run.stage
    ? learnHref(unit.id, { stage: run.stage })
    : learnHref(unit.id, { retry: run.retry });
  return (
    <div className="flex items-center gap-3 rounded-(--stu-r) bg-stu-pri p-5 text-white shadow-(--stu-lift)">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-bold text-white/80">이어 풀기 · {done}/{total} 풀었어요</p>
        <p className="mt-0.5 text-xl font-black">{what}</p>
        <p className="truncate text-sm text-white/85">{name}</p>
      </div>
      <Link
        href={href}
        className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-(--stu-r) bg-white px-5 text-base font-black text-stu-pri hover:bg-stu-pri-50"
      >
        이어서
        <Play className="size-4 fill-current" />
      </Link>
    </div>
  );
}
