"use client";

import Link from "next/link";
import { ArrowRight, RotateCcw, Sprout } from "lucide-react";
import { getUnit } from "@/data/curriculum";
import { QUESTIONS } from "@/data/questions";
import { badgesOf, levelInfo } from "@/lib/growth";
import { resolveLevel, useProgress } from "@/lib/progress";
import { learnHref } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { UnitGrid } from "./growth-page";
import { LevelContext } from "./level";
import { btnClass, Buddy, Card, Chip, StuHeader } from "./ui";

const unitOfQuestion = new Map(QUESTIONS.map((question) => [question.id, question.unitId]));

// 학생 공부방: 교사 화면을 거치지 않고 단원을 골라 바로 학습을 시작한다.
export function StudyHome() {
  const progress = useProgress();
  const theme = resolveLevel(progress);
  const level = levelInfo(progress);
  const last = progress.attempts[progress.attempts.length - 1];
  const lastUnit = last ? getUnit(unitOfQuestion.get(last.q) ?? "") : undefined;
  const earned = badgesOf(progress).filter((badge) => badge.earned).length;

  return (
    <LevelContext value={theme}>
      <div className="stu flex min-h-dvh flex-col" data-level={theme}>
        <StuHeader
          backHref="/"
          title="사회 탐험"
          subtitle="학생 공부방 · 기록은 이 기기에 저장돼요"
          right={
            <Link
              href="/me"
              className="inline-flex items-center gap-1 rounded-full bg-stu-pri px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-white hover:bg-stu-pri-d"
            >
              <Sprout className="size-3.5" />
              {`Lv.${level.level}`}
            </Link>
          }
        />
        <main className="mx-auto flex w-full max-w-[1000px] flex-col gap-5 px-4 py-6 lg:px-10">
          <Card className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-3">
              {theme === "el" ? <Buddy size="lg" /> : null}
              <div>
                <p className="text-lg font-extrabold">
                  {theme === "el" ? "안녕하세요! 오늘은 어떤 단원을 공부할까요?" : "오늘 학습할 단원을 고르세요."}
                </p>
                <p className="text-xs text-stu-sub">
                  단원을 고르면 스테이지 5문제씩 풀고, 마지막에 단원 평가에 도전해요.
                </p>
              </div>
            </div>
            {lastUnit ? (
              <Link href={learnHref(lastUnit.id)} className={cn(btnClass(), "sm:w-auto sm:px-5")}>
                이어서 하기 · {lastUnit.grade}학년 {lastUnit.number}단원
                <ArrowRight className="size-4" />
              </Link>
            ) : null}
          </Card>

          <UnitGrid title="단원 고르기" />

          <div className="grid gap-3 sm:grid-cols-2">
            <Link href="/me" className="group">
              <Card className="flex h-full items-center justify-between gap-3 group-hover:border-stu-pri">
                <div>
                  <p className="text-sm font-bold">나의 성장</p>
                  <p className="text-xs text-stu-sub">
                    {theme === "el" ? `탐험가 Lv.${level.level}` : `학습 레벨 ${level.level}`} · 배지 {earned}개
                  </p>
                </div>
                <Sprout className="size-5 text-stu-pri" />
              </Card>
            </Link>
            <Link href="/me" className="group">
              <Card className="flex h-full items-center justify-between gap-3 group-hover:border-stu-pri">
                <div>
                  <p className="text-sm font-bold">오답 노트</p>
                  <p className="text-xs text-stu-sub">틀린 문제를 다시 풀어 빼 보세요</p>
                </div>
                <span className="flex items-center gap-2">
                  <Chip tone={progress.review.length > 0 ? "rev" : "gray"}>{`${progress.review.length}개`}</Chip>
                  <RotateCcw className="size-5 text-stu-pri" />
                </span>
              </Card>
            </Link>
          </div>
        </main>
      </div>
    </LevelContext>
  );
}
