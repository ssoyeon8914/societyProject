"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { Printer } from "lucide-react";
import { getUnit } from "@/data/curriculum";
import { getQuestionsByIds } from "@/data/questions";
import { ExamPaper } from "@/components/exam-paper";
import { buttonVariants } from "@/components/ui/button";
import { distributePoints, withShuffledChoices } from "@/lib/builder";
import { usePaper } from "@/lib/papers";
import { paperHref, prepareHref } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function PaperView({ showAnswers }: { showAnswers: boolean }) {
  const searchParams = useSearchParams();
  const paperId = searchParams.get("id") ?? "";
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const paper = usePaper(paperId);
  const unit = paper ? getUnit(paper.unitId) : undefined;
  const questions = useMemo(() => {
    if (!paper) return [];
    return distributePoints(
      withShuffledChoices(
        getQuestionsByIds(paper.questionIds),
        paper.shuffleChoices,
        paper.id,
      ),
    );
  }, [paper]);

  if (!hydrated) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-sm text-muted-foreground">
        평가지를 불러오는 중입니다.
      </main>
    );
  }

  if (!paper || !unit) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-sm text-muted-foreground">
        이 기기에 저장된 평가지를 찾지 못했습니다.{" "}
        <Link href="/saved" className="text-primary underline">
          저장한 평가지
        </Link>
        에서 다시 열어 주세요.
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          href={prepareHref(unit.id, paper.id)}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          ← 이 평가지 고치기
        </Link>
        <div className="flex flex-wrap gap-2">
          <Link
            href={paperHref(paper.id, showAnswers ? "paper" : "key")}
            className={buttonVariants({ variant: "outline" })}
          >
            {showAnswers ? "학생용 평가지" : "정답지"}
          </Link>
          <button
            type="button"
            className={cn(buttonVariants())}
            onClick={() => window.print()}
          >
            <Printer data-icon="inline-start" />
            인쇄
          </button>
        </div>
      </div>
      <ExamPaper
        unit={unit}
        questions={questions}
        schoolName={paper.meta.schoolName}
        gradeClass={paper.meta.gradeClass}
        title={paper.meta.title}
        minutes={paper.meta.minutes}
        includeNameField={paper.includeNameField}
        showAnswers={showAnswers}
      />
    </main>
  );
}
