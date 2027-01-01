"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, LockKeyhole } from "lucide-react";
import { GRADES } from "@/data/curriculum";
import { levelInfo } from "@/lib/growth";
import { resolveLevel, setStudentGrade, useProgress } from "@/lib/progress";
import { TEACHER_HOME } from "@/lib/routes";
import { useActiveRun } from "@/lib/stage-run";
import { GUEST_ID, NAME_MAX, nameProblem, renameProfile, useProfiles } from "@/lib/profiles";
import type { Grade } from "@/lib/types";
import { cn } from "@/lib/utils";
import { StudentShell } from "./student-shell";
import { INPUT } from "./ui";
import { ArtStrip, HomeUnits } from "./unit-card";

// 학생 홈: 학년을 기억하고, 지금 할 단원 하나를 가장 크게 보여 준다.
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
      className="inline-flex shrink-0 items-center gap-1 text-[12.5px] text-stu-sub hover:text-stu-ink"
    >
      <LockKeyhole className="size-3.5" />
      선생님
    </Link>
  );
  const picker = (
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
  );

  return (
    <StudentShell right={teacherLink}>
      {grade ? (
        <main className="mx-auto w-full max-w-[1100px] px-4 pt-1 pb-5 lg:px-7">
          <div className="flex items-center justify-between gap-2 pb-2">
            <button
              type="button"
              onClick={() => setPicking((value) => !value)}
              aria-expanded={picking}
              aria-label={`${grade}학년, 학년 바꾸기`}
              className="inline-flex min-h-9 items-center gap-1 text-[17px] font-bold"
            >
              {grade}학년
              <ChevronDown className={cn("size-4 transition-transform", picking && "rotate-180")} />
            </button>
            <Link href="/me" className="text-[12.5px] text-stu-sub hover:text-stu-ink">
              {theme === "el" ? `탐험가 Lv.${level.level}` : `학습 레벨 ${level.level}`}
            </Link>
          </div>
          {picking ? <div className="pb-4">{picker}</div> : null}
          <HomeUnits progress={progress} grade={grade} run={active} />
        </main>
      ) : (
        <main className="w-full flex-1">
          <ArtStrip />
          <div className="mx-auto w-full max-w-[480px] px-4 py-5">{picker}</div>
        </main>
      )}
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
    <div>
      {first ? (
        <>
          <h1 className="text-[23px] leading-snug font-extrabold">반가워요! 몇 학년인가요?</h1>
          <p className="mt-1 mb-4 text-sm text-stu-sub">고른 학년은 이 기기에 기억해 둘게요. 언제든 바꿀 수 있어요.</p>
        </>
      ) : null}
      {askName ? (
        <label className="mb-4 block text-[12.5px] text-stu-sub">
          <b className="text-[13px] text-stu-ink">별명</b> 안 써도 돼요. 실제 이름 대신 별명을 써 주세요.
          <input
            value={name}
            maxLength={NAME_MAX}
            onChange={(event) => setName(event.target.value)}
            placeholder="예: 별빛탐험가"
            className={cn(INPUT, "mt-1.5")}
          />
        </label>
      ) : null}
      <div className={cn("grid gap-2.5", first ? "grid-cols-2" : "grid-cols-4")}>
        {GRADES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onPick(item, name)}
            aria-pressed={item === current}
            className={cn(
              "rounded-(--stu-rb) border-[1.5px] font-extrabold",
              first ? "min-h-16 text-[21px]" : "min-h-11 text-[15px]",
              item === current
                ? "border-stu-ink bg-stu-bg"
                : "border-stu-pri bg-stu-surf text-stu-pri hover:bg-stu-pri-50",
            )}
          >
            {item}학년
          </button>
        ))}
      </div>
    </div>
  );
}
