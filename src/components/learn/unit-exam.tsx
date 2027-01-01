"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getQuestionsByUnit } from "@/data/questions";
import {
  choiceLabel,
  distributePoints,
  generateBalancedPaper,
  quickPaperCount,
  typeLabel,
} from "@/lib/builder";
import { gradeAnswer } from "@/lib/grading";
import {
  forStudent,
  loadProgress,
  MASTERED_PERCENT,
  recordExam,
  recordHistory,
  useProgress,
} from "@/lib/progress";
import { earnedBadgeIds } from "@/lib/growth";
import { learnHref } from "@/lib/routes";
import { holdSync } from "@/lib/sync";
import { clearExamRun, loadExamRun, saveExamRun } from "@/lib/stage-run";
import type { Question, Unit } from "@/lib/types";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import { NewBadgesCard } from "./growth-page";
import { SpeakButton, stopSpeaking } from "./speak-button";
import { questionSpeech } from "@/lib/speech";
import { btnClass, Card, Chip, StuHeader } from "./ui";
import { standardName } from "@/data/standard-names";
import { QuestionFigure } from "@/components/question-figure";

type Graded = { question: Question; answer: string; correct: boolean };

// 단원 평가(시험 모드): 바로 평가지와 같은 방식으로 문항을 뽑고, 힌트와 캐릭터 없이 푼다.
export function UnitExam({ unit }: { unit: Unit }) {
  const [round, setRound] = useState(0);
  return (
    <ExamRun
      key={round}
      unit={unit}
      onRetry={() => {
        clearExamRun(unit.id);
        setRound((value) => value + 1);
      }}
    />
  );
}

function ExamRun({ unit, onRetry }: { unit: Unit; onRetry: () => void }) {
  // 풀던 평가가 있고 문항이 모두 그대로 있으면 그 문항과 답으로 이어 간다.
  const [saved] = useState(() => {
    const previous = loadExamRun(unit.id);
    if (!previous) return null;
    const pool = getQuestionsByUnit(unit.id);
    const restored = previous.qids.map((id) => pool.find((question) => question.id === id));
    return restored.every(Boolean) ? { exam: previous, questions: restored as Question[] } : null;
  });
  const [questions] = useState(() => {
    const data = loadProgress();
    const base =
      saved?.questions ??
      generateBalancedPaper(unit.id, quickPaperCount(getQuestionsByUnit(unit.id).length), Math.random);
    return distributePoints(base.map((question) => forStudent(question, data)));
  });
  const [answers, setAnswers] = useState<Record<string, string>>(() => saved?.exam.answers ?? {});
  const [resumed, setResumed] = useState(Boolean(saved));
  const [current, setCurrent] = useState(0);
  const [graded, setGraded] = useState<{
    results: Graded[];
    score: number;
    beforeIds: string[];
  } | null>(null);
  // 휴대폰은 한 문제씩, 태블릿·PC는 종이 평가지처럼 이어서. 1024px부터 옆 패널.
  const wide = useMediaQuery("(min-width: 768px)");
  const side = useMediaQuery("(min-width: 1024px)");
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  // 휴대폰에서 다음 문제로 넘어가거나 화면을 나가면 읽기를 멈춘다.
  const speakingScope = wide ? -1 : current;
  useEffect(() => stopSpeaking, [speakingScope]);

  // 제한 시간: 설정에서 정한 분. 이 화면을 보고 있는 동안만 시간이 간다(나갔다 오면 이어서 잰다).
  const [limitMs] = useState(() => loadProgress().settings.examMinutes * 60_000);
  const [elapsedMs, setElapsedMs] = useState(() => Math.max(0, Number(saved?.exam.elapsedMs) || 0));
  const remainingMs = Math.max(0, limitMs - elapsedMs);
  const savedElapsed = Math.floor(elapsedMs / 5000) * 5000;
  const gradeRef = useRef<(force?: boolean) => void>(() => {});
  const elapsedRef = useRef(elapsedMs);
  useEffect(() => {
    if (limitMs <= 0 || graded) return;
    let last: number | null = null;
    let fired = false;
    const timer = setInterval(() => {
      const t = Date.now();
      // 화면이 잠들었다 깨어난 긴 틈은 세지 않는다.
      if (last !== null) elapsedRef.current += Math.min(t - last, 2000);
      last = t;
      setElapsedMs(elapsedRef.current);
      // 시간이 다 되면 안 푼 문제는 틀린 것으로 보고 채점한다.
      if (!fired && elapsedRef.current >= limitMs) {
        fired = true;
        gradeRef.current(true);
      }
    }, 500);
    return () => clearInterval(timer);
  }, [limitMs, graded]);

  // 푸는 동안에는 다른 기기에서 받은 기록을 적용하지 않고, 채점하거나 나가면 맞춘다.
  const done = graded !== null;
  useEffect(() => (done ? undefined : holdSync()), [done]);

  // 답을 하나라도 고르면 저장한다(채점하면 지운다).
  useEffect(() => {
    if (graded || Object.keys(answers).length === 0) return;
    saveExamRun({
      unitId: unit.id,
      qids: questions.map((question) => question.id),
      answers,
      savedAt: Date.now(),
      ...(limitMs > 0 ? { elapsedMs: savedElapsed } : {}),
    });
  }, [answers, graded, questions, unit.id, limitMs, savedElapsed]);

  const unanswered = questions
    .map((question, index) => ((answers[question.id] ?? "").trim() ? 0 : index + 1))
    .filter(Boolean);
  const answeredCount = questions.length - unanswered.length;

  function setAnswer(id: string, value: string) {
    setAnswers((all) => ({ ...all, [id]: value }));
    setResumed(false);
  }

  function go(index: number) {
    const next = Math.max(0, Math.min(questions.length - 1, index));
    setCurrent(next);
    if (wide) cards.current[next]?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function grade(force = false) {
    if (graded || (unanswered.length > 0 && !force)) return;
    const results = questions.map((question) => {
      const answer = answers[question.id] ?? "";
      return { question, answer, correct: gradeAnswer(question, answer) };
    });
    const score = results.reduce((sum, item) => sum + (item.correct ? item.question.points : 0), 0);
    const beforeIds = earnedBadgeIds(loadProgress());
    recordExam(unit.id, score, results);
    recordHistory({
      unitId: unit.id,
      kind: "exam",
      score,
      correct: results.filter((item) => item.correct).length,
      total: results.length,
    });
    clearExamRun(unit.id);
    setGraded({ results, score, beforeIds });
    window.scrollTo({ top: 0 });
  }
  useEffect(() => {
    gradeRef.current = grade;
  });

  // PC 키보드: 1~4 보기, O/X, ↑↓(←→) 이전·다음 문제. 글을 쓰는 칸에서는 동작하지 않는다.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (graded) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea")) return;
      const question = questions[current];
      if (event.key === "ArrowDown" || event.key === "ArrowRight") {
        event.preventDefault();
        go(current + 1);
      } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
        event.preventDefault();
        go(current - 1);
      } else if (question?.type === "choice" && /^[1-4]$/.test(event.key)) {
        setAnswer(question.id, String(Number(event.key) - 1));
      } else if (question?.type === "ox" && /^[oxOX]$/.test(event.key)) {
        setAnswer(question.id, event.key.toUpperCase());
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (graded) {
    return <ExamResult unit={unit} {...graded} onRetry={onRetry} />;
  }

  const grid = (
    <NumberGrid
      count={questions.length}
      tone={(index) =>
        index === current ? "now" : (answers[questions[index].id] ?? "").trim() ? "done" : "empty"
      }
      onPick={go}
    />
  );

  const submit = (
    <div className="flex flex-col gap-1.5">
      <button type="button" className={btnClass()} disabled={unanswered.length > 0} onClick={() => grade()}>
        {unanswered.length > 0 ? "다 풀면 채점할 수 있어요" : "채점하기"}
      </button>
      {unanswered.length > 0 ? (
        <p className="text-center text-xs text-stu-sub">안 푼 문제: {unanswered.join(", ")}번</p>
      ) : null}
    </div>
  );

  return (
    <>
      <StuHeader
        backHref={learnHref(unit.id)}
        title="단원 평가"
        subtitle={`${unit.title} · ${questions.length}문항`}
        right={
          <div className="flex items-center gap-1.5">
            {limitMs > 0 ? (
              <Chip tone={remainingMs < 60_000 ? "rev" : "pri"} className="tabular-nums">
                {`남은 시간 ${Math.floor(remainingMs / 60_000)}:${String(Math.floor((remainingMs % 60_000) / 1000)).padStart(2, "0")}`}
              </Chip>
            ) : null}
            <Chip>{`${answeredCount} / ${questions.length}`}</Chip>
          </div>
        }
      >
        {side ? null : <div className="mx-auto w-full max-w-[760px] px-4 pb-3">{grid}</div>}
      </StuHeader>

      <div
        className={cn(
          "mx-auto w-full max-w-[1200px] flex-1 px-4 py-5 lg:px-10",
          side && "grid grid-cols-[minmax(0,760px)_300px] justify-center gap-6",
        )}
      >
        <main className={cn("mx-auto flex w-full flex-col gap-3", !side && "max-w-[760px]")}>
          {resumed ? (
            <Card className="flex items-center justify-between gap-3 border-stu-pri bg-stu-pri-50 p-3">
              <p className="text-sm font-bold text-stu-pri">
                지난번에 풀던 평가를 이어서 풀어요 ({answeredCount}/{questions.length})
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="shrink-0 rounded-lg border border-stu-line bg-stu-surf px-2.5 py-1 text-xs font-bold text-stu-sub hover:text-stu-ink"
              >
                처음부터
              </button>
            </Card>
          ) : null}
          {wide ? (
            questions.map((question, index) => (
              <ExamQuestion
                key={question.id}
                ref={(node) => {
                  cards.current[index] = node;
                }}
                question={question}
                index={index}
                value={answers[question.id] ?? ""}
                active={index === current}
                onFocus={() => setCurrent(index)}
                onChange={(value) => setAnswer(question.id, value)}
              />
            ))
          ) : (
            <>
              <ExamQuestion
                question={questions[current]}
                index={current}
                value={answers[questions[current].id] ?? ""}
                active
                onFocus={() => {}}
                onChange={(value) => setAnswer(questions[current].id, value)}
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className={btnClass("secondary")}
                  disabled={current === 0}
                  onClick={() => go(current - 1)}
                >
                  이전
                </button>
                <button
                  type="button"
                  className={btnClass("secondary")}
                  disabled={current === questions.length - 1}
                  onClick={() => go(current + 1)}
                >
                  다음
                </button>
              </div>
            </>
          )}
          {side ? null : <div className={cn(!wide && "sticky bottom-0 bg-stu-bg py-3")}>{submit}</div>}
        </main>

        {side ? (
          <aside className="sticky top-24 flex h-fit flex-col gap-3">
            <Card>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-bold">답안 칸</p>
                <Chip>{`${answeredCount} / ${questions.length}`}</Chip>
              </div>
              {grid}
              <div className="mt-4">{submit}</div>
            </Card>
            <Card>
              <p className="mb-2 text-sm font-bold">키보드로 풀기</p>
              <ul className="flex flex-col gap-1.5 text-xs text-stu-sub">
                <li>
                  <Kbd>1</Kbd>~<Kbd>4</Kbd> 보기 고르기
                </li>
                <li>
                  <Kbd>O</Kbd> <Kbd>X</Kbd> OX 답
                </li>
                <li>
                  <Kbd>↑</Kbd> <Kbd>↓</Kbd> 이전·다음 문제
                </li>
              </ul>
            </Card>
          </aside>
        ) : null}
      </div>
    </>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-block rounded-md border border-b-2 border-stu-line bg-stu-surf px-1.5 font-sans text-[11px] font-bold text-stu-ink">
      {children}
    </kbd>
  );
}

function NumberGrid({
  count,
  tone,
  onPick,
}: {
  count: number;
  tone: (index: number) => "now" | "done" | "empty" | "ok" | "rev";
  onPick: (index: number) => void;
}) {
  return (
    <div className="grid grid-cols-5 gap-1.5">
      {Array.from({ length: count }, (_, index) => {
        const state = tone(index);
        return (
          <button
            key={index}
            type="button"
            onClick={() => onPick(index)}
            aria-label={`${index + 1}번 문제`}
            className={cn(
              "h-9 rounded-[10px] border-[1.5px] text-[13px] font-bold",
              state === "empty" && "border-stu-line bg-stu-surf text-[#a0a8b6]",
              state === "now" && "border-stu-pri bg-stu-surf text-stu-pri",
              state === "done" && "border-stu-pri bg-stu-pri text-white",
              state === "ok" && "border-stu-ok bg-stu-ok text-white",
              state === "rev" && "border-stu-rev bg-stu-rev text-white",
            )}
          >
            {index + 1}
          </button>
        );
      })}
    </div>
  );
}

function ExamQuestion({
  ref,
  question,
  index,
  value,
  active,
  onFocus,
  onChange,
}: {
  ref?: React.Ref<HTMLDivElement>;
  question: Question;
  index: number;
  value: string;
  active: boolean;
  onFocus: () => void;
  onChange: (value: string) => void;
}) {
  const shortChoices = question.choices?.every((choice) => choice.length <= 14);
  const option = (selected: boolean) =>
    cn(
      "flex min-h-12 items-center gap-2.5 rounded-(--stu-r) border-2 px-3 py-2 text-left text-[15px] font-semibold",
      selected
        ? "border-stu-pri bg-stu-pri-50"
        : "border-stu-line bg-stu-surf hover:border-stu-pri",
    );
  return (
    <Card
      ref={ref}
      onClick={onFocus}
      className={cn("scroll-mt-40", active && "border-stu-pri ring-4 ring-stu-pri-100")}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-stu-pri">
          {index + 1}번 · {typeLabel(question.type)}
        </span>
        <span className="flex items-center gap-2 text-xs text-stu-sub">
          {question.points}점
          <SpeakButton id={`e-${question.id}`} text={questionSpeech(question)} className="size-8" />
        </span>
      </div>
      {question.stimulus ? (
        <pre className="my-2 rounded-xl border border-dashed border-stu-line bg-stu-bg p-3 font-sans text-[14px] leading-6 whitespace-pre-wrap">
          {question.stimulus}
        </pre>
      ) : null}
      <QuestionFigure questionId={question.id} />
      <p className="mt-1 text-[17px] leading-relaxed font-bold">{question.stem}</p>

      {question.type === "choice" && question.choices ? (
        <div className={cn("mt-3 grid gap-2", shortChoices && "sm:grid-cols-2")}>
          {question.choices.map((choice, i) => {
            const selected = value === String(i);
            return (
              <button
                key={choice}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange(String(i))}
                className={option(selected)}
              >
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-lg text-[13px] font-bold",
                    selected ? "bg-stu-pri text-white" : "bg-[#f1f3f7] text-stu-sub",
                  )}
                >
                  {i + 1}
                </span>
                {choice}
              </button>
            );
          })}
        </div>
      ) : null}

      {question.type === "ox" ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {(["O", "X"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={value === item}
              onClick={() => onChange(item)}
              className={cn(option(value === item), "justify-center text-2xl font-black")}
            >
              {item === "O" ? "○" : "✕"}
              <span className="sr-only">{item === "O" ? "맞다" : "아니다"}</span>
            </button>
          ))}
        </div>
      ) : null}

      {question.type === "short" ? (
        <input
          value={value}
          onFocus={onFocus}
          onChange={(event) => onChange(event.target.value)}
          placeholder="답을 써 주세요"
          aria-label={`${index + 1}번 답`}
          className="mt-3 min-h-12 w-full rounded-(--stu-r) border-2 border-stu-line bg-stu-surf px-3.5 text-base outline-none focus:border-stu-pri"
        />
      ) : null}
    </Card>
  );
}

function answerLabel(question: Question, answer: string) {
  if (!answer.trim()) return "쓰지 않음";
  if (question.type === "choice" && question.choices) {
    const index = Number(answer);
    return `${choiceLabel(index)} ${question.choices[index] ?? ""}`;
  }
  return answer;
}

function ExamResult({
  unit,
  results,
  score,
  beforeIds,
  onRetry,
}: {
  unit: Unit;
  results: Graded[];
  score: number;
  beforeIds: string[];
  onRetry: () => void;
}) {
  const progress = useProgress();
  const best = progress.exams[unit.id]?.best ?? score;
  const correctCount = results.filter((item) => item.correct).length;
  const wrong = results
    .map((item, index) => ({ ...item, index }))
    .filter((item) => !item.correct);
  const reviewCards = useRef<(HTMLDivElement | null)[]>([]);

  return (
    <>
      <StuHeader
        backHref={learnHref(unit.id)}
        title="단원 평가 결과"
        subtitle={unit.title}
        right={<Chip>{`${score}점`}</Chip>}
      />
      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col gap-4 px-4 py-6">
        <Card className="flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
          <div className="w-40 shrink-0 text-center">
            <p className="text-5xl leading-none font-black">
              {correctCount}
              <span className="text-xl text-stu-sub"> / {results.length}</span>
            </p>
            <p className="mt-1 text-xs text-stu-sub">
              {score}점 · 최고 {best}점
            </p>
          </div>
          <div className="w-full flex-1">
            <NumberGrid
              count={results.length}
              tone={(index) => (results[index].correct ? "ok" : "rev")}
              onPick={(index) => {
                const position = wrong.findIndex((item) => item.index === index);
                reviewCards.current[position]?.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
            />
          </div>
        </Card>

        {/* 긴 발문이 칸을 넓히지 않도록 칸의 최소 폭을 0으로 둔다. */}
        <NewBadgesCard beforeIds={beforeIds} />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card className="min-w-0">
            <p className="mb-2 text-sm font-bold">성취기준별 결과</p>
            <div className="flex flex-col gap-2">
              {unit.standards.map((standard) => {
                const items = results.filter((item) => item.question.standardCode === standard.code);
                if (items.length === 0) return null;
                const ok = items.filter((item) => item.correct).length;
                const ratio = (ok / items.length) * 100;
                return (
                  <div key={standard.code} className="flex items-center gap-2.5 text-[13px]">
                    <span className="w-32 shrink-0 truncate text-stu-sub">{standardName(standard.code)}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#eef1f6]">
                      <div
                        className={cn(
                          "h-full rounded-full",
                          ratio >= MASTERED_PERCENT ? "bg-stu-ok" : "bg-stu-rev",
                        )}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                    <span className="w-10 shrink-0 text-right font-extrabold">
                      {ok}/{items.length}
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>
          <Card className="min-w-0">
            <div className="mb-2 flex items-center gap-2">
              <p className="text-sm font-bold">다시 볼 문제</p>
              {wrong.length > 0 ? <Chip tone="rev">+{wrong.length}</Chip> : null}
            </div>
            {wrong.length === 0 ? (
              <p className="text-sm text-stu-sub">모두 맞았어요!</p>
            ) : (
              <ul className="flex flex-col gap-1 text-[13px]">
                {wrong.map((item) => (
                  <li key={item.question.id} className="truncate">
                    {item.index + 1}번 {item.question.stem}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {wrong.map((item, position) => (
          <Card
            key={item.question.id}
            ref={(node) => {
              reviewCards.current[position] = node;
            }}
            className="scroll-mt-24"
          >
            <p className="text-xs font-bold text-stu-rev">{item.index + 1}번 다시 보기</p>
            <p className="mt-1 text-[15px] leading-relaxed font-bold">{item.question.stem}</p>
            <dl className="mt-2 grid grid-cols-[3.5rem_1fr] gap-x-2 gap-y-1 text-[13px]">
              <dt className="text-stu-sub">내 답</dt>
              <dd>{answerLabel(item.question, item.answer)}</dd>
              <dt className="text-stu-sub">정답</dt>
              <dd className="font-bold text-stu-ok">
                {answerLabel(item.question, item.question.answer)}
              </dd>
            </dl>
            <p className="mt-2 rounded-xl bg-stu-bg p-3 text-[13px] leading-6">
              {item.question.explanation}
            </p>
          </Card>
        ))}

        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <Link href={learnHref(unit.id)} className={btnClass("secondary")}>
            단원 지도로
          </Link>
          {wrong.length > 0 ? (
            <Link
              href={learnHref(unit.id, { retry: wrong.map((item) => item.question.id) })}
              className={btnClass()}
            >
              틀린 {wrong.length}문제 다시 풀기
            </Link>
          ) : (
            <button type="button" className={btnClass()} onClick={onRetry}>
              새 문제로 다시 평가
            </button>
          )}
        </div>
      </main>
    </>
  );
}
