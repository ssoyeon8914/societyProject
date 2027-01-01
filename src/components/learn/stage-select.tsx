"use client";

import Link from "next/link";
import { ClipboardCheck, Play, RotateCcw } from "lucide-react";
import { getQuestionsByUnit } from "@/data/questions";
import { masteryOf, stageKey, useProgress } from "@/lib/progress";
import { learnHref } from "@/lib/routes";
import type { Unit } from "@/lib/types";
import { cn } from "@/lib/utils";
import { btnClass, Card, Chip, MasteryRow, Stars, StuHeader } from "./ui";

export function stageHref(unitId: string, stage?: number) {
  return learnHref(unitId, { stage });
}

export function StageSelect({ unit }: { unit: Unit }) {
  const progress = useProgress();
  const pool = getQuestionsByUnit(unit.id);
  const stages = unit.standards.map((standard, index) => ({
    number: index + 1,
    standard,
    count: pool.filter((question) => question.standardCode === standard.code).length,
    stars: progress.best[stageKey(unit.id, standard.code)] ?? 0,
    mastery: masteryOf(progress, standard.code),
  }));
  // 아직 별을 못 받은 첫 스테이지를 "지금 할 곳"으로 보여 준다.
  const next = stages.find((stage) => stage.stars === 0) ?? stages[0];
  const reviewIds = progress.review.filter((id) => pool.some((q) => q.id === id));
  const exam = progress.exams[unit.id];

  return (
    <>
      <StuHeader
        backHref={`/unit/${unit.id}`}
        title={unit.title}
        subtitle={`${unit.grade}학년 ${unit.semester}학기 · ${unit.number}단원`}
      />
      <main className="mx-auto grid w-full max-w-[1200px] gap-4 px-4 py-5 lg:grid-cols-[1fr_320px] lg:gap-5 lg:px-10 lg:py-6">
        <section className="flex flex-col gap-3">
          <div>
            <p className="text-xs text-stu-sub">스테이지로 공부하기</p>
            <h1 className="text-xl font-extrabold lg:text-2xl">
              성취기준마다 5문제씩 풀어요
            </h1>
          </div>
          <ol className="grid gap-3 md:grid-cols-2 lg:grid-cols-1">
            {stages.map((stage) => {
              const isNext = stage.number === next.number;
              return (
                <li key={stage.standard.code}>
                  <Card
                    className={cn(
                      "flex flex-col gap-3 sm:flex-row sm:items-center",
                      isNext && "border-stu-pri ring-4 ring-stu-pri-100",
                    )}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span
                        className={cn(
                          "grid size-12 shrink-0 place-items-center rounded-full text-lg font-black text-white",
                          stage.stars > 0 ? "bg-stu-ok" : isNext ? "bg-stu-pri" : "bg-[#cbd2de]",
                        )}
                      >
                        {stage.number}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-stu-pri">
                            스테이지 {stage.number} · {stage.standard.code}
                          </span>
                          <Stars count={stage.stars} className="text-sm" />
                        </div>
                        <p className="mt-0.5 text-[15px] leading-snug font-semibold">
                          {stage.standard.text}
                        </p>
                        <p className="mt-1 text-xs text-stu-sub">
                          문제 {stage.count}개 중 5문제 · 풀 때마다 다른 문제가 나와요
                        </p>
                      </div>
                    </div>
                    <Link
                      href={stageHref(unit.id, stage.number)}
                      className={cn(btnClass(isNext ? "primary" : "secondary"), "sm:w-40")}
                    >
                      <Play className="size-4" />
                      {stage.stars > 0 ? "다시 도전" : "시작"}
                    </Link>
                  </Card>
                </li>
              );
            })}
          </ol>
          <Card className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-stu-pri-50 text-stu-pri">
                <ClipboardCheck className="size-6" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-stu-pri">단원 평가</span>
                  {exam ? <Chip tone="ok">{`최고 ${exam.best}점`}</Chip> : null}
                </div>
                <p className="mt-0.5 text-[15px] leading-snug font-semibold">
                  단원 전체에서 문제를 골라 실제 평가처럼 풀어요
                </p>
                <p className="mt-1 text-xs text-stu-sub">
                  힌트 없이 한 번에 풀고 채점해요 · 틀린 문제는 다시 볼 문제로
                </p>
              </div>
            </div>
            <Link href={learnHref(unit.id, { exam: true })} className={cn(btnClass("secondary"), "sm:w-40")}>
              {exam ? "다시 평가" : "평가 시작"}
            </Link>
          </Card>
        </section>

        <aside className="flex flex-col gap-3">
          <Card>
            <p className="mb-2 text-sm font-bold">이 단원 숙달도</p>
            <div className="flex flex-col gap-2">
              {stages.map((stage) => (
                <MasteryRow
                  key={stage.standard.code}
                  label={`스테이지 ${stage.number}`}
                  value={stage.mastery}
                />
              ))}
            </div>
            <p className="mt-3 text-xs leading-5 text-stu-sub">
              최근 10번 풀이의 정답률이에요. 70% 이상이면 초록색이 돼요.
            </p>
          </Card>
          <Card>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold">다시 볼 문제</p>
              <Chip tone={reviewIds.length > 0 ? "rev" : "gray"}>{`${reviewIds.length}개`}</Chip>
            </div>
            <p className="mt-1 text-xs leading-5 text-stu-sub">
              틀린 문제가 모여요. 한 번에 맞히면 빠지고, 스테이지에서도 먼저 나와요.
            </p>
            {reviewIds.length > 0 ? (
              <Link
                href={learnHref(unit.id, { retry: reviewIds.slice(0, 10) })}
                className={cn(btnClass("secondary"), "mt-3")}
              >
                <RotateCcw className="size-4" />
                {`다시 볼 문제 ${Math.min(reviewIds.length, 10)}개 풀기`}
              </Link>
            ) : null}
          </Card>
          <p className="px-1 text-xs leading-5 text-stu-sub">
            기록은 이 기기의 브라우저에만 저장돼요. 다른 기기에서는 이어지지 않아요.
          </p>
        </aside>
      </main>
    </>
  );
}
