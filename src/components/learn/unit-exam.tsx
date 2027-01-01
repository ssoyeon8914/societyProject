"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getQuestionsByUnit } from "@/data/questions";
import {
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
import { Check, X } from "lucide-react";
import { NewBadges } from "./growth-page";
import { SpeakButton, stopSpeaking } from "./speak-button";
import { questionSpeech } from "@/lib/speech";
import { btnClass, INPUT, StuHeader } from "./ui";
import { hasFigure } from "@/data/figures";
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

  const left =
    unanswered.length > 0 ? (
      <p className="text-center text-[12.5px] text-stu-sub lg:text-left">
        안 푼 문제 {unanswered.join(", ")}번{wide ? "" : " · 다 풀면 채점할 수 있어요"}
      </p>
    ) : null;
  const submit = (
    <button type="button" className={btnClass()} disabled={unanswered.length > 0} onClick={() => grade()}>
      {unanswered.length > 0 ? "다 풀면 채점할 수 있어요" : "채점하기"}
    </button>
  );

  return (
    <>
      <StuHeader
        backHref={learnHref(unit.id)}
        title="단원 평가"
        subtitle={`${unit.title} · ${questions.length}문항`}
        right={
          <div className="shrink-0 text-right leading-tight">
            <b className="block">{`${answeredCount} / ${questions.length}`}</b>
            {limitMs > 0 ? (
              <span className={cn("text-[12.5px] tabular-nums", remainingMs < 60_000 && "font-bold text-stu-rev")}>
                {`남은 시간 ${Math.floor(remainingMs / 60_000)}:${String(Math.floor((remainingMs % 60_000) / 1000)).padStart(2, "0")}`}
              </span>
            ) : null}
          </div>
        }
      >
        {side ? null : <div className="mx-auto w-full max-w-[760px] px-4 pb-3">{grid}</div>}
      </StuHeader>

      <div
        className={cn(
          "mx-auto flex w-full max-w-[1100px] flex-1 flex-col px-4 lg:px-7",
          side && "grid grid-cols-[minmax(0,1fr)_290px] gap-8 py-3",
        )}
      >
        <main className={cn("mx-auto flex w-full flex-1 flex-col", !side && "max-w-[760px]")}>
          {resumed ? (
            <div className="flex items-center justify-between gap-3 pt-2.5 text-[12.5px] text-stu-sub">
              <span>지난번에 풀던 평가를 이어서 풀어요</span>
              <button type="button" onClick={onRetry} className="shrink-0 font-bold text-stu-pri hover:underline">
                처음부터
              </button>
            </div>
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
                key={questions[current].id}
                question={questions[current]}
                index={current}
                value={answers[questions[current].id] ?? ""}
                active={false}
                onFocus={() => {}}
                onChange={(value) => setAnswer(questions[current].id, value)}
              />
              <div className="sticky bottom-0 -mx-4 mt-auto flex flex-col gap-2 border-t border-stu-line bg-stu-surf px-4 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
                {unanswered.length === 0 ? submit : null}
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
                    className={btnClass(unanswered.length === 0 ? "secondary" : "primary")}
                    disabled={current === questions.length - 1}
                    onClick={() => go(current + 1)}
                  >
                    다음
                  </button>
                </div>
                {left}
              </div>
            </>
          )}
          {wide && !side ? (
            <div className="flex flex-col gap-2 pb-6">
              {submit}
              {left}
            </div>
          ) : null}
        </main>

        {side ? (
          <aside className="sticky top-20 flex h-fit flex-col gap-2 pt-3">
            <p className="text-sm font-bold">답안 칸</p>
            {grid}
            <div className="mt-2">{submit}</div>
            {left}
            <div className="mt-3 border-t border-stu-line pt-3">
              <p className="mb-1 text-sm font-bold">키보드로 풀기</p>
              <ul className="flex flex-col gap-1 text-[12.5px] text-stu-sub">
                <li>
                  <Kbd>1</Kbd>~<Kbd>4</Kbd> 보기 고르기
                </li>
                <li>
                  <Kbd>O</Kbd> <Kbd>X</Kbd> 맞다·아니다
                </li>
                <li>
                  <Kbd>↑</Kbd> <Kbd>↓</Kbd> 이전·다음 문제
                </li>
              </ul>
            </div>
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
            aria-label={`${index + 1}번 문제${CELL_LABEL[state]}`}
            aria-current={state === "now" ? "step" : undefined}
            className={cn(
              "flex h-8 items-center justify-center gap-1 rounded-lg text-[13.5px] font-bold lg:h-9",
              state === "empty" && "bg-white/60 text-stu-sub ring-1 ring-black/10 ring-inset",
              state === "now" && "bg-white ring-[2.5px] ring-stu-ink ring-inset",
              state === "done" && "bg-stu-ink text-white",
              state === "ok" && "bg-stu-ok text-white",
              state === "rev" && "bg-stu-rev text-white",
            )}
          >
            {index + 1}
            {state === "ok" ? <Check className="size-3.5" strokeWidth={3} /> : null}
            {state === "rev" ? <X className="size-3.5" strokeWidth={3} /> : null}
          </button>
        );
      })}
    </div>
  );
}

const CELL_LABEL = { now: ", 지금 문제", done: ", 답함", empty: ", 안 풂", ok: ", 맞음", rev: ", 틀림" };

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
  const longest = Math.max(0, ...(question.choices ?? []).map((choice) => choice.length));
  const figure = hasFigure(question.id);
  const option = (selected: boolean) =>
    cn(
      "flex min-h-12.5 items-center gap-2.5 rounded-(--stu-r) border-[1.5px] px-3 py-2 text-left text-base leading-snug font-semibold",
      selected
        ? "border-stu-ink bg-stu-bg ring-[1.5px] ring-stu-ink ring-inset"
        : "border-stu-line-2 bg-stu-surf hover:border-stu-pri",
    );
  return (
    <section
      ref={ref}
      aria-label={`${index + 1}번 문제`}
      onClick={onFocus}
      className="scroll-mt-40 border-stu-line py-2.5 md:border-b md:py-4 md:last-of-type:border-b-0"
    >
      <div className={cn(figure && "md:grid md:grid-cols-[1fr_280px] md:gap-6")}>
        <div>
          <div className="flex items-center gap-2">
            <b className={cn("rounded-md text-sm", active && "bg-stu-ink px-1.5 text-white")}>{index + 1}번</b>
            <span className="flex-1 text-[12.5px] text-stu-sub">
              {typeLabel(question.type)} · {question.points}점
            </span>
            <SpeakButton id={`e-${question.id}`} text={questionSpeech(question)} className="size-8.5" />
          </div>
          <h2 className="text-lg leading-[1.42] font-bold">{question.stem}</h2>
          {question.stimulus ? (
            <pre className="mt-2 font-sans text-[14.5px] leading-[1.6] whitespace-pre-wrap">{question.stimulus}</pre>
          ) : null}
        </div>
        <QuestionFigure
          questionId={question.id}
          className="mt-2.5 h-40 overflow-hidden rounded-(--stu-r) bg-[#f5f7f9] md:h-48 [&>svg]:size-full"
        />
      </div>

      {question.type === "choice" && question.choices ? (
        <div
          className={cn(
            "mt-3 grid gap-2",
            longest <= 12 && "grid-cols-2",
            longest > 7 && longest <= 20 && "md:grid-cols-2",
            longest <= 7 && "md:grid-cols-4",
          )}
        >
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
                <span className="shrink-0 text-sm font-bold text-stu-sub">{i + 1}</span>
                <span className="min-w-0">{choice}</span>
                {selected ? <Check className="ml-auto size-5 shrink-0" strokeWidth={3} /> : null}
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
              className={cn(option(value === item), "justify-center")}
            >
              <span aria-hidden className="text-xl font-black">
                {item === "O" ? "○" : "✕"}
              </span>
              {item === "O" ? "맞아요" : "아니에요"}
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
          className={cn(INPUT, "mt-3 min-h-12.5")}
        />
      ) : null}
    </section>
  );
}

function answerLabel(question: Question, answer: string) {
  if (!answer.trim()) return "쓰지 않음";
  if (question.type === "choice" && question.choices) {
    const index = Number(answer);
    return `${index + 1}번 ${question.choices[index] ?? ""}`;
  }
  if (question.type === "ox") return answer === "O" ? "○ 맞아요" : "✕ 아니에요";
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
  const reviewCards = useRef<(HTMLElement | null)[]>([]);

  return (
    <>
      <StuHeader backHref={learnHref(unit.id)} title="단원 평가 결과" subtitle={unit.title} />
      <div className="unit-tint">
        <div className="mx-auto w-full max-w-[760px] px-4 pb-4.5">
          <div className="mb-3 flex items-end justify-between">
            <h1 aria-label={`${results.length}문제 중 ${correctCount}문제 맞음`} className="font-extrabold">
              <span className="text-[58px] leading-none">{correctCount}</span>
              <span className="text-xl"> / {results.length}</span>
            </h1>
            <p className="text-right">
              <b className="block text-[19px] leading-tight">{score}점</b>
              <span className="text-[12.5px] text-stu-sub">최고 {best}점</span>
            </p>
          </div>
          <NumberGrid
            count={results.length}
            tone={(index) => (results[index].correct ? "ok" : "rev")}
            onPick={(index) => {
              const position = wrong.findIndex((item) => item.index === index);
              reviewCards.current[position]?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
          />
        </div>
      </div>
      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col px-4 pt-2 pb-5">
        <NewBadges beforeIds={beforeIds} />
        <h2 className="mt-3 mb-1 text-base font-extrabold">스테이지별로 맞힌 문제</h2>
        <ul>
          {unit.standards.map((standard) => {
            const items = results.filter((item) => item.question.standardCode === standard.code);
            if (items.length === 0) return null;
            const ok = items.filter((item) => item.correct).length;
            const good = (ok / items.length) * 100 >= MASTERED_PERCENT;
            return (
              <li
                key={standard.code}
                className="flex items-center justify-between gap-3 border-t border-stu-line py-2 text-[13.5px] first:border-t-0"
              >
                <span>{standardName(standard.code)}</span>
                <span className="flex shrink-0 items-center gap-2">
                  <span aria-hidden className="flex gap-[3px]">
                    {items.map((item, index) => (
                      <i
                        key={item.question.id}
                        className={cn("size-3 rounded-[4px]", index < ok ? "bg-[#22804a]" : "bg-[#f0b48f]")}
                      />
                    ))}
                  </span>
                  <b className={good ? "text-stu-ok" : "text-stu-rev"}>
                    {ok}/{items.length}
                  </b>
                </span>
              </li>
            );
          })}
        </ul>

        {wrong.length === 0 ? (
          <p className="mt-3 text-base font-extrabold text-stu-ok">모두 맞았어요!</p>
        ) : (
          <>
            <h2 className="mt-4 text-base font-extrabold">다시 볼 문제 {wrong.length}개</h2>
            <p className="mb-2.5 text-[12.5px] text-stu-sub">오답 노트에 넣어 두었어요.</p>
          </>
        )}
        {wrong.map((item, position) => (
          <article
            key={item.question.id}
            ref={(node) => {
              reviewCards.current[position] = node;
            }}
            className="scroll-mt-24 border-t border-stu-line py-3"
          >
            <h3 className="text-[15px] leading-snug font-bold">
              <span className="text-stu-rev">{item.index + 1}번</span> {item.question.stem}
            </h3>
            <dl className="my-2 grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-[10px] bg-stu-rev-50 px-3 py-2">
                <dt className="text-[12.5px] text-stu-sub">내 답</dt>
                <dd className="font-bold text-stu-rev">{answerLabel(item.question, item.answer)}</dd>
              </div>
              <div className="rounded-[10px] bg-stu-ok-50 px-3 py-2">
                <dt className="text-[12.5px] text-stu-sub">정답</dt>
                <dd className="font-bold text-stu-ok">{answerLabel(item.question, item.question.answer)}</dd>
              </div>
            </dl>
            <p className="text-[13.5px] leading-[1.6]">{item.question.explanation}</p>
          </article>
        ))}

        <div className="mt-auto grid gap-2 pt-4">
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
          <Link href={learnHref(unit.id)} className={btnClass("secondary")}>
            단원 지도로
          </Link>
        </div>
      </main>
    </>
  );
}
