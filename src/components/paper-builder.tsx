"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import type { Question, SavedPaper, Unit } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { CustomQuestionForm } from "@/components/custom-question-form";
import { QuestionPreview } from "@/components/question-preview";
import {
  AUTO_PAPER_COUNT,
  clampMinutes,
  distributePoints,
  generateBalancedPaper,
  seededRandom,
  sortQuestionsForPaper,
  typeLabel,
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
  const [typeFilter, setTypeFilter] = useState<"all" | Question["type"]>("all");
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
    <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">문항 선택</h2>
          <div className="flex flex-wrap gap-1">
            {(["all", "choice", "ox", "short"] as const).map((type) => (
              <Button
                key={type}
                size="sm"
                variant={typeFilter === type ? "default" : "outline"}
                onClick={() => setTypeFilter(type)}
              >
                {type === "all" ? "전체" : typeLabel(type)}
              </Button>
            ))}
          </div>
        </div>
        <div className="mb-3 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={() =>
              setSelectedIds(
                generateBalancedPaper(unit.id).map((question) => question.id),
              )
            }
          >
            성취기준 균형으로 자동 구성({AUTO_PAPER_COUNT}문항)
          </Button>
          <Button variant="outline" onClick={() => setSelectedIds(questions.map((q) => q.id))}>
            모두 선택
          </Button>
          <Button variant="outline" onClick={() => setSelectedIds([])}>
            선택 해제
          </Button>
          <Button variant="outline" onClick={() => setFormTarget("new")}>
            ＋ 문항 직접 추가
          </Button>
        </div>
        {formTarget ? (
          <div className="mb-3">
            <CustomQuestionForm
              key={formTarget === "new" ? "new" : formTarget.id}
              unit={unit}
              initial={formTarget === "new" ? undefined : formTarget}
              onSave={saveCustom}
              onCancel={() => setFormTarget(null)}
            />
          </div>
        ) : null}
        <div className="grid gap-3">
          {filtered.map((question) => {
            const checked = selectedIds.includes(question.id);
            return (
              <div
                key={question.id}
                role="button"
                tabIndex={0}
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
                  "flex cursor-pointer gap-3 rounded-2xl border bg-card p-4 text-left shadow-sm",
                  checked ? "border-primary/40 ring-2 ring-primary/15" : "border-border",
                )}
              >
                <Checkbox
                  checked={checked}
                  className="pointer-events-none mt-1"
                />
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    <Badge variant="outline">{typeLabel(question.type)}</Badge>
                    <Badge variant="outline">{question.difficulty}</Badge>
                    <Badge variant="secondary">{question.standardCode}</Badge>
                    {isCustomQuestion(question.id) ? (
                      <>
                        <Badge>직접 추가</Badge>
                        <span className="ml-auto flex gap-1">
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={(event) => {
                              event.stopPropagation();
                              setFormTarget(question);
                            }}
                          >
                            고치기
                          </Button>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={(event) => {
                              event.stopPropagation();
                              removeCustom(question);
                            }}
                          >
                            지우기
                          </Button>
                        </span>
                      </>
                    ) : null}
                  </div>
                  <QuestionPreview question={question} />
                </div>
              </div>
            );
          })}
          {filtered.length === 0 ? (
            <p className="rounded-xl border border-dashed p-8 text-sm text-muted-foreground">
              이 유형의 문항이 없습니다.
            </p>
          ) : null}
        </div>
      </section>

      <aside className="h-fit rounded-2xl border border-border bg-card p-5 shadow-sm lg:sticky lg:top-6">
        <h2 className="text-lg font-semibold">평가지 정보</h2>
        {paperId ? (
          <p className="mt-1 text-xs text-muted-foreground">
            저장한 평가지를 고치는 중입니다. 저장하면 같은 평가지에 덮어씁니다.
          </p>
        ) : null}
        <div className="mt-4 grid gap-3">
          <Field id="paper-title" label="제목">
            <Input
              id="paper-title"
              value={meta.title}
              onChange={(event) =>
                setMeta((current) => ({ ...current, title: event.target.value }))
              }
            />
          </Field>
          <Field id="paper-school" label="학교명">
            <Input
              id="paper-school"
              placeholder="예: 햇살초등학교"
              value={meta.schoolName}
              onChange={(event) =>
                setMeta((current) => ({
                  ...current,
                  schoolName: event.target.value,
                }))
              }
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="paper-grade-class" label="학년 반">
              <Input
                id="paper-grade-class"
                placeholder="예: 4학년 2반"
                value={meta.gradeClass}
                onChange={(event) =>
                  setMeta((current) => ({
                    ...current,
                    gradeClass: event.target.value,
                  }))
                }
              />
            </Field>
            <Field id="paper-minutes" label="제한 시간(분)">
              <Input
                id="paper-minutes"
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
          <label className="flex items-center justify-between gap-3 rounded-lg bg-muted/60 px-3 py-2 text-sm">
            이름란 넣기
            <Switch
              checked={includeNameField}
              onCheckedChange={setIncludeNameField}
            />
          </label>
          <label className="flex items-center justify-between gap-3 rounded-lg bg-muted/60 px-3 py-2 text-sm">
            보기 순서 섞기
            <Switch checked={shuffleChoices} onCheckedChange={setShuffleChoices} />
          </label>
        </div>

        <div className="mt-5">
          <p className="mb-2 text-sm font-medium">성취기준 점검</p>
          <ul className="space-y-2">
            {unit.standards.map((standard) => (
              <li key={standard.code} className="text-xs leading-5">
                <span
                  className={
                    covered.has(standard.code)
                      ? "font-medium text-emerald-700"
                      : "text-muted-foreground"
                  }
                >
                  {covered.has(standard.code) ? "포함" : "미포함"} · {standard.code}
                </span>
                <span className="mt-0.5 block text-muted-foreground">
                  {standard.text}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5 rounded-xl bg-muted/70 p-3 text-sm">
          <p>선택 {scored.length}문항 · 만점 100점</p>
          {scored.length === 0 ? (
            <p className="mt-2 text-muted-foreground">
              왼쪽에서 문항을 고르거나 자동 구성을 눌러 주세요.
            </p>
          ) : (
            <ol className="mt-2 space-y-1 text-xs text-muted-foreground">
              {scored.map((question, index) => (
                <li key={question.id}>
                  {index + 1}번 {typeLabel(question.type)} {question.points}점
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="mt-4 grid gap-2">
          <Button size="lg" onClick={() => saveAndOpen("paper")}>
            저장하고 평가지 보기
          </Button>
          <Button size="lg" variant="outline" onClick={() => saveAndOpen("key")}>
            저장하고 정답지 보기
          </Button>
        </div>
      </aside>
    </div>
  );
}

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      {children}
    </div>
  );
}
