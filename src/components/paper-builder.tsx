"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Plus, X } from "lucide-react";
import { toast } from "sonner";
import type { Question, SavedPaper, Unit } from "@/lib/types";
import { Toggle } from "@/components/learn/ui";
import { CustomQuestionForm } from "@/components/custom-question-form";
import { QuestionMeta, QuestionPreview } from "@/components/question-preview";
import { CheckMark, Field, PAGE, Segment, T_INPUT, tBtn, TEXT_LINK } from "@/components/teacher-ui";
import {
  AUTO_PAPER_COUNT,
  clampMinutes,
  distributePoints,
  generateBalancedPaper,
  seededRandom,
  sortQuestionsForPaper,
  TYPE_TABS,
  type TypeFilter,
} from "@/lib/builder";
import {
  createPaperId,
  defaultMeta,
  loadPaperDefaults,
  savePaperDefaults,
  upsertPaper,
  usePaper,
} from "@/lib/papers";
import {
  deleteCustomQuestion,
  isCustomQuestion,
  upsertCustomQuestion,
  useCustomQuestions,
} from "@/lib/custom-questions";
import { paperHref } from "@/lib/routes";
import { cn } from "@/lib/utils";

export function PaperBuilder({
  unit,
  questions,
}: {
  unit: Unit;
  questions: Question[];
}) {
  const editId = useSearchParams().get("edit") ?? "";
  const saved = usePaper(editId);
  const editing = saved && saved.unitId === unit.id ? saved : null;
  // 저장본을 읽어 오면 key가 바뀌어 그 내용으로 다시 시작한다.
  return (
    <BuilderForm
      key={editing?.id ?? "new"}
      unit={unit}
      questions={questions}
      editing={editing}
    />
  );
}

function BuilderForm({
  unit,
  questions: bankQuestions,
  editing,
}: {
  unit: Unit;
  questions: Question[];
  editing: SavedPaper | null;
}) {
  const router = useRouter();
  const customQuestions = useCustomQuestions(unit.id);
  // 직접 추가한 문항을 문항 은행 앞에 보여 준다.
  const questions = useMemo(
    () => [...customQuestions, ...bankQuestions],
    [customQuestions, bankQuestions],
  );
  // "new"면 새 문항 입력, Question이면 그 문항 고치기.
  const [formTarget, setFormTarget] = useState<"new" | Question | null>(null);
  // 첫 화면은 서버 렌더와 같아야 하므로 단원 id로 고정된 구성을 쓴다.
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    editing
      ? editing.questionIds
      : generateBalancedPaper(unit.id, AUTO_PAPER_COUNT, seededRandom(unit.id)).map(
          (question) => question.id,
        ),
  );
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  // 이 화면은 Suspense 안에서 브라우저에서만 그려지므로 저장된 기본값을 바로 읽어도 된다.
  const [meta, setMeta] = useState(
    () => editing?.meta ?? defaultMeta(unit.title, loadPaperDefaults()),
  );
  // 입력 중에는 빈 칸도 허용하고, 칸을 벗어나거나 저장할 때 5~80분으로 맞춘다.
  const [minutesText, setMinutesText] = useState(() => String(meta.minutes));
  const [shuffleChoices, setShuffleChoices] = useState(editing?.shuffleChoices ?? false);
  const [includeNameField, setIncludeNameField] = useState(
    editing?.includeNameField ?? true,
  );
  // 한 번 저장하면 같은 id로 덮어쓴다.
  const [paperId, setPaperId] = useState(editing?.id ?? null);
  const [createdAt, setCreatedAt] = useState(editing?.createdAt ?? null);

  const filtered = questions.filter(
    (question) => typeFilter === "all" || question.type === typeFilter,
  );
  const selected = useMemo(() => {
    const map = new Map(questions.map((question) => [question.id, question]));
    return sortQuestionsForPaper(
      selectedIds
        .map((id) => map.get(id))
        .filter((question): question is Question => Boolean(question)),
    );
  }, [questions, selectedIds]);
  const scored = distributePoints(selected);
  const covered = new Set(selected.map((question) => question.standardCode));

  function toggle(id: string) {
    setSelectedIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function saveCustom(question: Question) {
    upsertCustomQuestion(question);
    if (formTarget === "new") {
      setSelectedIds((current) => [...current, question.id]);
      toast.success("문항을 추가하고 평가지에 넣었습니다.");
    } else {
      toast.success("문항을 고쳤습니다.");
    }
    setFormTarget(null);
  }

  function removeCustom(question: Question) {
    if (
      !window.confirm(
        "이 문항을 지울까요? 이 문항을 넣어 저장한 평가지에서도 빠집니다.",
      )
    ) {
      return;
    }
    deleteCustomQuestion(question.id);
    setSelectedIds((current) => current.filter((id) => id !== question.id));
  }

  function saveAndOpen(kind: "paper" | "key") {
    if (selected.length === 0) {
      toast.error("문항을 한 개 이상 선택해 주세요.");
      return;
    }
    const now = new Date().toISOString();
    const id = paperId ?? createPaperId();
    const minutes = clampMinutes(minutesText, meta.minutes);
    savePaperDefaults({
      schoolName: meta.schoolName,
      gradeClass: meta.gradeClass,
      minutes,
    });
    const paper = upsertPaper({
      id,
      unitId: unit.id,
      createdAt: createdAt ?? now,
      updatedAt: now,
      questionIds: selected.map((question) => question.id),
      shuffleChoices,
      includeNameField,
      meta: { ...meta, minutes },
    });
    toast.success(paperId ? "평가지를 고쳐 저장했습니다." : "평가지를 저장했습니다.");
    setPaperId(id);
    setCreatedAt(paper.createdAt);
    router.push(paperHref(paper.id, kind));
  }

  return (
    <>
      <div className={cn(PAGE, "grid gap-x-9 gap-y-8 pt-4 pb-10 lg:grid-cols-[1fr_296px]")}>
        <section className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <button
              type="button"
              className={tBtn("secondary")}
              onClick={() => setSelectedIds(generateBalancedPaper(unit.id).map((question) => question.id))}
            >
              자동으로 {AUTO_PAPER_COUNT}문항 고르기
            </button>
            <button type="button" className={tBtn("secondary")} onClick={() => setFormTarget("new")}>
              <Plus className="size-4" />
              문항 직접 추가
            </button>
            <button type="button" className={cn(TEXT_LINK, "min-h-9")} onClick={() => setSelectedIds(questions.map((q) => q.id))}>
              모두 선택
            </button>
            <button type="button" className={cn(TEXT_LINK, "min-h-9")} onClick={() => setSelectedIds([])}>
              선택 해제
            </button>
            <Segment
              label="문항 유형"
              options={TYPE_TABS}
              value={typeFilter}
              onChange={setTypeFilter}
              className="max-sm:w-full sm:ml-auto"
            />
          </div>
          {formTarget ? (
            <CustomQuestionForm
              key={formTarget === "new" ? "new" : formTarget.id}
              unit={unit}
              initial={formTarget === "new" ? undefined : formTarget}
              onSave={saveCustom}
              onCancel={() => setFormTarget(null)}
            />
          ) : null}
          <div className="-mx-3">
            {filtered.map((question) => {
              const checked = selectedIds.includes(question.id);
              return (
                <div
                  key={question.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={checked}
                  onClick={() => toggle(question.id)}
                  onKeyDown={(event) => {
                    // 안쪽 고치기·지우기 버튼의 키 입력은 그 버튼이 처리한다.
                    if (event.target !== event.currentTarget) return;
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      toggle(question.id);
                    }
                  }}
                  className={cn(
                    "flex cursor-pointer gap-3 border-t border-stu-line px-3 py-3.5 text-left",
                    checked ? "bg-stu-bg [&_pre]:bg-stu-surf" : "hover:bg-stu-bg/60",
                  )}
                >
                  <CheckMark on={checked} className="mt-px" />
                  <div className="min-w-0 flex-1">
                    <QuestionMeta question={question}>
                      {isCustomQuestion(question.id) ? (
                        <>
                          <b className="text-stu-ink">직접 추가</b>
                          <span className="ml-auto flex gap-3">
                            <button
                              type="button"
                              className={TEXT_LINK}
                              onClick={(event) => {
                                event.stopPropagation();
                                setFormTarget(question);
                              }}
                            >
                              고치기
                            </button>
                            <button
                              type="button"
                              className={cn(TEXT_LINK, "text-stu-rev")}
                              onClick={(event) => {
                                event.stopPropagation();
                                removeCustom(question);
                              }}
                            >
                              지우기
                            </button>
                          </span>
                        </>
                      ) : null}
                    </QuestionMeta>
                    <QuestionPreview question={question} />
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 ? (
              <p className="border-t border-stu-line py-8 text-center text-sm text-stu-sub">이 유형의 문항이 없습니다.</p>
            ) : null}
          </div>
        </section>

        <aside id="paper-info" className="h-fit scroll-mt-4 lg:sticky lg:top-5">
          <p className="text-[19px]">
            <b className="font-extrabold">{scored.length}문항</b>
            {scored.length > 0 ? " · 100점" : null}
          </p>
          <p className="text-[12.5px] text-stu-sub">
            {scored.length === 0
              ? "문항을 고르거나 자동으로 고르기를 눌러 주세요."
              : TYPE_TABS.map(({ value, label }) => {
                  const items = scored.filter((question) => question.type === value);
                  const points = items.reduce((sum, question) => sum + question.points, 0);
                  return items.length > 0 ? `${label} ${items.length}개(${points}점)` : "";
                })
                  .filter(Boolean)
                  .join(" · ")}
          </p>
          <ul aria-label="성취기준 점검" className="mt-2 grid gap-1.5 text-[13px]">
            {unit.standards.map((standard) => {
              const count = selected.filter((question) => question.standardCode === standard.code).length;
              return (
                <li
                  key={standard.code}
                  title={standard.text}
                  className={cn("flex items-center gap-1.5", count > 0 ? "text-stu-ok" : "text-stu-rev")}
                >
                  {count > 0 ? <Check className="size-4" /> : <X className="size-4" />}
                  <b>{standard.code}</b> {count > 0 ? `${count}문항 포함` : "미포함"}
                </li>
              );
            })}
          </ul>
          <div className="mt-3.5 grid gap-2">
            <button type="button" className={tBtn("primary", "w-full")} onClick={() => saveAndOpen("paper")}>
              저장하고 평가지 보기
            </button>
            <button type="button" className={tBtn("secondary", "w-full")} onClick={() => saveAndOpen("key")}>
              저장하고 정답지 보기
            </button>
          </div>

          <h2 className="mt-5 border-t border-stu-line pt-4 text-base font-extrabold">평가지 정보</h2>
          {paperId ? (
            <p className="mt-0.5 text-[12.5px] text-stu-sub">
              저장한 평가지를 고치는 중입니다. 저장하면 같은 평가지에 덮어씁니다.
            </p>
          ) : null}
          <div className="mt-2.5 grid gap-3">
            <Field label="제목">
              <input
                className={T_INPUT}
                value={meta.title}
                onChange={(event) => setMeta((current) => ({ ...current, title: event.target.value }))}
              />
            </Field>
            <Field label="학교명">
              <input
                className={T_INPUT}
                placeholder="예: 햇살초등학교"
                value={meta.schoolName}
                onChange={(event) => setMeta((current) => ({ ...current, schoolName: event.target.value }))}
              />
            </Field>
            <div className="grid grid-cols-2 gap-2.5">
              <Field label="학년 반">
                <input
                  className={T_INPUT}
                  placeholder="예: 4학년 2반"
                  value={meta.gradeClass}
                  onChange={(event) => setMeta((current) => ({ ...current, gradeClass: event.target.value }))}
                />
              </Field>
              <Field label="제한 시간(분)">
                <input
                  className={T_INPUT}
                  type="number"
                  min={5}
                  max={80}
                  value={minutesText}
                  onChange={(event) => setMinutesText(event.target.value)}
                  onBlur={() => {
                    const minutes = clampMinutes(minutesText, meta.minutes);
                    setMinutesText(String(minutes));
                    setMeta((current) => ({ ...current, minutes }));
                  }}
                />
              </Field>
            </div>
            <div className="flex items-center justify-between text-sm">
              이름란 넣기
              <Toggle on={includeNameField} label="이름란 넣기" onChange={setIncludeNameField} />
            </div>
            <div className="flex items-center justify-between text-sm">
              보기 순서 섞기
              <Toggle on={shuffleChoices} label="보기 순서 섞기" onChange={setShuffleChoices} />
            </div>
          </div>
        </aside>
      </div>
      {/* 휴대폰·태블릿에서는 저장 칸이 긴 문항 목록 아래에 있어 바로 가는 막대를 둔다. */}
      <div className="sticky bottom-0 z-10 border-t border-stu-line-2 bg-stu-surf shadow-[0_-4px_14px_#1c253614] lg:hidden">
        <div className={cn(PAGE, "flex items-center gap-3 py-2.5")}>
          <p className="min-w-0 flex-1 leading-snug">
            <b className="block text-[15px]">{scored.length}문항 선택</b>
            <span className="text-[12.5px] text-stu-sub">
              {covered.size === unit.standards.length
                ? `성취기준 ${covered.size}개 모두 포함`
                : `성취기준 ${unit.standards.length}개 중 ${covered.size}개 포함`}
            </span>
          </p>
          <a href="#paper-info" className={tBtn()}>
            다음: 평가지 정보
          </a>
        </div>
      </div>
    </>
  );
}
