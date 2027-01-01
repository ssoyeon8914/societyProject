"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Printer, Shuffle } from "lucide-react";
import { getUnit } from "@/data/curriculum";
import { getQuestionsByIds } from "@/data/questions";
import { ExamPaper } from "@/components/exam-paper";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCustomQuestions } from "@/lib/custom-questions";
import {
  distributePoints,
  quickPaperQuestionIds,
  withShuffledChoices,
} from "@/lib/builder";
import {
  createPaperId,
  defaultMeta,
  savePaperDefaults,
  upsertPaper,
  usePaper,
  usePaperDefaults,
} from "@/lib/papers";
import {
  newQuickSet,
  paperHref,
  prepareHref,
  quickPaperHref,
  teacherGradeHref,
} from "@/lib/routes";
import type { SavedPaper, Unit } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PaperView({ showAnswers }: { showAnswers: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paperId = searchParams.get("id") ?? "";
  const quickUnitParam = searchParams.get("units") ?? searchParams.get("unit") ?? "";
  const quickSet = searchParams.get("set") || "1";
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const saved = usePaper(paperId);
  const defaults = usePaperDefaults();
  const customQuestions = useCustomQuestions();
  // 바로 평가지는 저장하지 않고 주소(단원+묶음 번호)만으로 매번 같은 문항을 만든다.
  const quickUnits = useMemo(
    () =>
      [...new Set(quickUnitParam.split(",").filter(Boolean))]
        .map((id) => getUnit(id))
        .filter((unit): unit is Unit => Boolean(unit)),
    [quickUnitParam],
  );
  const quickIds = quickUnits.map((unit) => unit.id);
  const isMixed = quickUnits.length > 1;
  const quick = useMemo<SavedPaper | null>(() => {
    if (quickUnits.length === 0) return null;
    const [first] = quickUnits;
    const meta = isMixed
      ? {
          ...defaultMeta("", defaults),
          title: `${quickUnits.map((unit) => unit.number).join("·")}단원 통합 평가`,
          minutes: 40,
        }
      : defaultMeta(first.title, defaults);
    return {
      id: `quick:${quickUnits.map((unit) => unit.id).join(",")}:${quickSet}`,
      unitId: first.id,
      createdAt: "",
      updatedAt: "",
      questionIds: quickPaperQuestionIds(
        quickUnits.map((unit) => unit.id),
        quickSet,
      ),
      shuffleChoices: false,
      includeNameField: true,
      meta,
    };
  }, [quickUnits, isMixed, quickSet, defaults]);
  const paper = quick ?? saved;
  const unit = paper ? getUnit(paper.unitId) : undefined;
  const questions = useMemo(() => {
    if (!paper) return [];
    return distributePoints(
      withShuffledChoices(
        getQuestionsByIds(paper.questionIds, customQuestions),
        paper.shuffleChoices,
        paper.id,
      ),
    );
  }, [paper, customQuestions]);
  // 직접 추가한 문항은 만든 기기에만 있어 다른 기기에서는 빠질 수 있다.
  const missingCount = paper ? paper.questionIds.length - questions.length : 0;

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
        <Link href="/teacher/saved" className="text-primary underline">
          저장한 평가지
        </Link>
        에서 다시 열어 주세요.
      </main>
    );
  }

  function saveQuickAndEdit() {
    if (!paper || !unit) return;
    const now = new Date().toISOString();
    const id = createPaperId();
    upsertPaper({ ...paper, id, createdAt: now, updatedAt: now });
    router.push(prepareHref(unit.id, id));
  }

  const otherKind = showAnswers ? "paper" : "key";

  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        {quick && isMixed ? (
          <Link
            href={teacherGradeHref(unit.grade)}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← 단원 다시 고르기
          </Link>
        ) : quick ? (
          <button
            type="button"
            onClick={saveQuickAndEdit}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← 저장해서 문항 고치기
          </button>
        ) : (
          <Link
            href={prepareHref(unit.id, paper.id)}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            ← 이 평가지 고치기
          </Link>
        )}
        <div className="flex flex-wrap gap-2">
          {quick ? (
            <button
              type="button"
              className={buttonVariants({ variant: "outline" })}
              onClick={() =>
                router.replace(
                  quickPaperHref(quickIds, newQuickSet(), showAnswers ? "key" : "paper"),
                )
              }
            >
              <Shuffle data-icon="inline-start" />
              다른 문항으로
            </button>
          ) : null}
          <Link
            href={
              quick
                ? quickPaperHref(quickIds, quickSet, otherKind)
                : paperHref(paper.id, otherKind)
            }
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
      {quick ? (
        <div className="no-print mb-4 grid gap-2 rounded-xl bg-muted/60 p-3 text-xs sm:grid-cols-[1fr_1fr]">
          <label className="grid gap-1">
            학교명
            <Input
              placeholder="예: 햇살초등학교"
              value={defaults.schoolName}
              onChange={(event) =>
                savePaperDefaults({ ...defaults, schoolName: event.target.value })
              }
            />
          </label>
          <label className="grid gap-1">
            학년 반
            <Input
              placeholder="예: 4학년 2반"
              value={defaults.gradeClass}
              onChange={(event) =>
                savePaperDefaults({ ...defaults, gradeClass: event.target.value })
              }
            />
          </label>
          <p className="text-muted-foreground sm:col-span-2">
            적은 내용은 이 기기에 기억되어 다음 평가지에도 채워집니다. 이 주소를
            열면 어디서든 같은 문항의 평가지와 정답지가 나옵니다.
          </p>
        </div>
      ) : null}
      {missingCount > 0 ? (
        <p className="no-print mb-4 rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
          직접 추가한 문항 {missingCount}개를 이 기기에서 찾지 못해 빼고
          보여 줍니다. 문항을 만든 기기에서 열거나, 지운 문항이면 평가지를 고쳐
          주세요.
        </p>
      ) : null}
      <ExamPaper
        units={quick ? quickUnits : [unit]}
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
