"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { UnitArt } from "@/components/learn/unit-art";
import { PAGE, PaperRow, Segment, TEXT_LINK } from "@/components/teacher-ui";
import { GRADES, getUnitsByGrade } from "@/data/curriculum";
import { usePapers } from "@/lib/papers";
import { teacherGradeHref, teacherUnitHref } from "@/lib/routes";
import type { Grade } from "@/lib/types";
import { cn } from "@/lib/utils";

const GRADE_TABS = GRADES.map((grade) => ({ value: grade, label: `${grade}학년` }));

// 선생님 첫 화면: 모든 단원을 바로 고른다. 휴대폰에서는 학년 탭으로 한 학년씩 보여 준다.
export function TeacherHome() {
  const [grade, setGrade] = useState<Grade>(3);
  const papers = usePapers();
  return (
    <main className={cn(PAGE, "pt-6 pb-10")}>
      <h1 className="text-xl leading-snug font-extrabold md:text-[23px]">어느 단원의 평가지를 만들까요?</h1>
      <Segment label="학년" options={GRADE_TABS} value={grade} onChange={setGrade} className="mt-3 md:hidden" />
      <div className="grid gap-x-7 gap-y-8 md:mt-5 md:grid-cols-2 lg:grid-cols-4">
        {GRADES.map((item) => (
          <section key={item} aria-label={`${item}학년`} className={cn(item !== grade && "max-md:hidden")}>
            <div className="hidden items-center justify-between border-b-2 border-stu-ink pb-2 md:flex">
              <h2 className="text-[17px] font-extrabold">{item}학년</h2>
              <GroupLink grade={item} />
            </div>
            <ul>
              {getUnitsByGrade(item).map((unit) => (
                <li key={unit.id} className="border-b border-stu-line">
                  <Link href={teacherUnitHref(unit.id)} className="flex min-h-15 items-center gap-3 py-2 hover:bg-stu-bg">
                    <UnitArt unitId={unit.id} className="size-10 shrink-0 rounded-lg" />
                    <span className="min-w-0 flex-1 text-sm leading-snug font-bold">
                      {unit.number}. {unit.title}
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-stu-sub md:hidden" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-3 md:hidden">
              <GroupLink grade={item} />
            </div>
          </section>
        ))}
      </div>
      {papers.length > 0 ? (
        <section className="mt-8">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold">최근 저장한 평가지</h2>
            <Link href="/teacher/saved" className={TEXT_LINK}>
              모두 보기
              <ChevronRight className="size-3.5" />
            </Link>
          </div>
          <ul>
            {papers.slice(0, 2).map((paper) => (
              <PaperRow key={paper.id} paper={paper} compact />
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}

function GroupLink({ grade }: { grade: Grade }) {
  return (
    <Link href={teacherGradeHref(grade)} aria-label={`${grade}학년 여러 단원 묶기`} className={TEXT_LINK}>
      여러 단원 묶기
      <ChevronRight className="size-3.5" />
    </Link>
  );
}
