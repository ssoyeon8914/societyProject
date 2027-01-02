"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Printer, Shuffle } from "lucide-react";
import { getUnit } from "@/data/curriculum";
import { getQuestionsByIds } from "@/data/questions";
import { ExamPaper } from "@/components/exam-paper";
import { Field, LinkSegment, PAGE, T_INPUT, tBtn, TEXT_LINK } from "@/components/teacher-ui";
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
      <main className="mx-auto max-w-3xl px-4 py-16 text-sm text-stu-sub">
        평가지를 불러오는 중입니다.
      </main>
    );
  }

  if (!paper || !unit) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-sm text-stu-sub">
        이 기기에 저장된 평가지를 찾지 못했습니다.{" "}
        <Link href="/teacher/saved" className="text-stu-pri underline">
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

  const tabHref = (kind: "paper" | "key") =>
    quick ? quickPaperHref(quickIds, quickSet, kind) : paperHref(paper.id, kind);
  const back = cn(TEXT_LINK, "min-h-9");

  return (
    <main className="w-full">
      <div className="no-print border-b border-stu-line">
        <div className={cn(PAGE, "flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5")}>
          {quick && isMixed ? (
            <Link href={teacherGradeHref(unit.grade)} className={back}>
              <ChevronLeft className="size-4" />
              단원 다시 고르기
            </Link>
          ) : quick ? (
            <button type="button" onClick={saveQuickAndEdit} className={back}>
              <ChevronLeft className="size-4" />
              저장해서 문항 고치기
            </button>
          ) : (
            <Link href={prepareHref(unit.id, paper.id)} className={back}>
              <ChevronLeft className="size-4" />이 평가지 고치기
            </Link>
          )}
          <LinkSegment
            label="평가지 종류"
            className="max-sm:order-last max-sm:w-full"
            items={[
              { href: tabHref("paper"), label: "학생용 평가지", active: !showAnswers },
              { href: tabHref("key"), label: "정답지", active: showAnswers },
            ]}
          />
          <div className="ml-auto flex gap-2">
            {quick ? (
              <button
                type="button"
                className={tBtn("secondary")}
                onClick={() => router.replace(quickPaperHref(quickIds, newQuickSet(), showAnswers ? "key" : "paper"))}
              >
                <Shuffle className="size-4 max-sm:hidden" />
                다른 문항으로
              </button>
            ) : null}
            <button type="button" className={tBtn()} onClick={() => window.print()}>
              <Printer className="size-4" />
              인쇄
            </button>
          </div>
        </div>
      </div>
      <div className="bg-[#eef1f5] print:bg-white">
        <div
          className={cn(
            "mx-auto grid w-full max-w-[1100px] items-start gap-4 px-4 py-6 lg:gap-6 lg:px-7 print:block print:max-w-3xl print:px-4",
            quick ? "lg:grid-cols-[1fr_250px]" : "max-w-[800px]",
          )}
        >
          {quick ? (
            <div className="no-print rounded-(--stu-r) bg-stu-surf p-4 lg:order-last">
              <h2 className="text-base font-extrabold">평가지에 적을 내용</h2>
              <div className="mt-2 grid grid-cols-2 gap-3 lg:grid-cols-1">
                <Field label="학교명">
                  <input
                    className={T_INPUT}
                    placeholder="예: 햇살초등학교"
                    value={defaults.schoolName}
                    onChange={(event) => savePaperDefaults({ ...defaults, schoolName: event.target.value })}
                  />
                </Field>
                <Field label="학년 반">
                  <input
                    className={T_INPUT}
                    placeholder="예: 4학년 2반"
                    value={defaults.gradeClass}
                    onChange={(event) => savePaperDefaults({ ...defaults, gradeClass: event.target.value })}
                  />
                </Field>
              </div>
              <p className="mt-2.5 text-[12.5px] text-stu-sub">
                한 번 적으면 다음 평가지에도 채워져요. 이 주소를 열면 어디서든 같은 문항이 나와요.
              </p>
            </div>
          ) : null}
          <div className="min-w-0">
            {missingCount > 0 ? (
              <p className="no-print mb-4 rounded-(--stu-r) bg-stu-rev-50 p-3 text-[12.5px] text-stu-rev">
                직접 추가한 문항 {missingCount}개를 이 기기에서 찾지 못해 빼고 보여 줍니다. 문항을 만든 기기에서
                열거나, 지운 문항이면 평가지를 고쳐 주세요.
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
          </div>
        </div>
      </div>
    </main>
  );
}
