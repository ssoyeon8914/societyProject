"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, Printer } from "lucide-react";
import { UnitArt } from "@/components/learn/unit-art";
import { CheckMark, PAGE, PLAIN_BTN, tBtn, TEXT_LINK } from "@/components/teacher-ui";
import { MIXED_PAPER_COUNT } from "@/lib/builder";
import { quickPaperHref, teacherUnitHref } from "@/lib/routes";
import type { Unit } from "@/lib/types";
import { cn } from "@/lib/utils";

// 학년의 단원 목록. 왼쪽 칸으로 두 단원 이상 고르면 아래 막대에서 통합 평가지를 만든다.
export function GradeUnits({ units, counts }: { units: Unit[]; counts: Record<string, number> }) {
  const [selected, setSelected] = useState<string[]>([]);
  const picked = units.filter((unit) => selected.includes(unit.id));

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  return (
    <>
      <div className={cn(PAGE, "pb-10")}>
        {([1, 2] as const).map((semester) => {
          const list = units.filter((unit) => unit.semester === semester);
          if (list.length === 0) return null;
          return (
            <section key={semester} className="mt-6">
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <h2 className="text-base font-extrabold">{semester}학기</h2>
                <button
                  type="button"
                  onClick={() => setSelected((prev) => [...new Set([...prev, ...list.map((unit) => unit.id)])])}
                  className={TEXT_LINK}
                >
                  {semester}학기 모두 선택
                </button>
              </div>
              <ul className="-mx-3">
                {list.map((unit) => {
                  const on = selected.includes(unit.id);
                  return (
                    <li
                      key={unit.id}
                      className={cn(
                        "relative flex items-center gap-2.5 border-t border-stu-line px-3 py-2.5 md:gap-3.5",
                        on ? "bg-stu-bg" : "hover:bg-stu-bg/60",
                      )}
                    >
                      <label className="relative z-1 -m-3 cursor-pointer rounded-lg p-3 has-focus-visible:outline-2 has-focus-visible:outline-stu-pri">
                        <input
                          type="checkbox"
                          checked={on}
                          onChange={() => toggle(unit.id)}
                          aria-label={`${unit.number}. ${unit.title} 선택`}
                          className="sr-only"
                        />
                        <CheckMark on={on} />
                      </label>
                      <UnitArt unitId={unit.id} className="size-12 shrink-0 rounded-lg md:w-19" />
                      <div className="min-w-0 flex-1">
                        {/* 줄 어디를 눌러도 단원으로 들어간다(선택 칸과 단추는 제외). */}
                        <Link
                          href={teacherUnitHref(unit.id)}
                          className="text-sm leading-snug font-bold after:absolute after:inset-0 md:text-[15px]"
                        >
                          {unit.number}. {unit.title}
                        </Link>
                        <p className="text-[12.5px] text-stu-sub md:hidden">
                          {unit.domain} · {counts[unit.id]}문항
                        </p>
                        <p className="text-[12.5px] text-stu-sub max-md:hidden">{unit.summary}</p>
                      </div>
                      <p className="w-18 text-right text-[12.5px] leading-snug text-stu-sub max-md:hidden">
                        {unit.domain}
                        <br />
                        {counts[unit.id]}문항
                      </p>
                      <Link
                        href={quickPaperHref(unit.id, "1")}
                        aria-label={`${unit.title} 바로 평가지`}
                        className={tBtn("secondary", "relative z-1 max-md:hidden")}
                      >
                        바로 평가지
                      </Link>
                      <ChevronRight className="size-4 shrink-0 text-stu-sub md:hidden" />
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      {picked.length > 0 ? (
        <div className="sticky bottom-0 z-10 border-t border-stu-line-2 bg-stu-surf shadow-[0_-4px_14px_#1c253614]">
          <div className={cn(PAGE, "flex items-center gap-2 py-3")}>
            <p className="min-w-0 flex-1" aria-live="polite">
              <b className="text-[15px]">{picked.length}개 단원 선택</b>{" "}
              <span className="text-[12.5px] text-stu-sub max-sm:block">
                {picked.length < 2
                  ? "한 단원 더 고르세요"
                  : `${picked.map((unit) => unit.number).join("·")}단원에서 고르게 ${MIXED_PAPER_COUNT}문항`}
              </span>
            </p>
            <button type="button" onClick={() => setSelected([])} className={PLAIN_BTN}>
              선택 해제
            </button>
            {picked.length < 2 ? (
              <button type="button" disabled className={tBtn()}>
                통합 평가지
              </button>
            ) : (
              <Link href={quickPaperHref(picked.map((unit) => unit.id), "1")} className={tBtn()}>
                <Printer className="size-4" />
                통합 평가지
              </Link>
            )}
          </div>
        </div>
      ) : null}
    </>
  );
}
