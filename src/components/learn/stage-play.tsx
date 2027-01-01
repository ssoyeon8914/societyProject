"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { getQuestionsByUnit } from "@/data/questions";
import { Check, X } from "lucide-react";
import { gradeAnswer } from "@/lib/grading";
import {
  forStudent,
  hintFor,
  hintMessage,
  loadProgress,
  masteryOf,
  pickStageQuestions,
  recordAttempt,
  recordHistory,
  recordStageClear,
  starsFor,
  useProgress,
  type AttemptResult,
} from "@/lib/progress";
import { getChoiceHints } from "@/data/hints";
import { NewBadges } from "./growth-page";
import { useLevel } from "./level";
import { SpeakButton, stopSpeaking } from "./speak-button";
import { questionSpeech, speechText } from "@/lib/speech";
import type { Question, Unit } from "@/lib/types";
import { cn } from "@/lib/utils";
import { learnHref } from "@/lib/routes";
import { earnedBadgeIds } from "@/lib/growth";
import { holdSync } from "@/lib/sync";
import { clearRun, loadRun, runKey, saveRun } from "@/lib/stage-run";
import { standardName } from "@/data/standard-names";
import { QuestionFigure } from "@/components/question-figure";
import { BigStars, btnClass, INPUT, Percent, StepBar, StuHeader } from "./ui";
import { hasFigure } from "@/data/figures";
import { useMediaQuery } from "@/lib/use-media-query";
import { UnitArt } from "./unit-art";

type QuestionState = {
  answers: string[];
  hint: string;
  removed: string[];
  result: AttemptResult | null;
};

const EMPTY_STATE: QuestionState = { answers: [], hint: "", removed: [], result: null };

type StageInfo = { stage: number; code: string; text: string };

export function StagePlay({ unit, stage }: { unit: Unit; stage: number }) {
  // "다시 도전"하면 key가 바뀌어 새 문제 5개로 처음부터 시작한다.
  const [round, setRound] = useState(0);
  const standard = unit.standards[stage - 1];
  if (!standard) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-sm text-stu-sub">
        스테이지를 찾지 못했어요.{" "}
        <Link href={learnHref(unit.id)} className="font-bold text-stu-pri underline">
          단원 지도로
        </Link>
      </main>
    );
  }
  return (
    <StageRun
      key={`${stage}-${round}`}
      unit={unit}
      title={`스테이지 ${stage}`}
      subtitle={standardName(standard.code)}
      info={{ stage, code: standard.code, text: standard.text }}
      run={{ key: runKey(unit.id, stage), stage }}
      pick={() => {
        const data = loadProgress();
        return pickStageQuestions(
          getQuestionsByUnit(unit.id).filter((question) => question.standardCode === standard.code),
          data,
          Math.random,
          data.settings.stageSize,
          data.settings.difficulty,
        );
      }}
      onRetry={() => {
        clearRun();
        setRound((value) => value + 1);
      }}
    />
  );
}

// 틀린 문제 다시 풀기: 고른 문항을 같은 방식으로 푼다. 별은 주지 않는다.
export function ReviewPlay({ unit, ids }: { unit: Unit; ids: string[] }) {
  const [round, setRound] = useState(0);
  return (
    <StageRun
      key={round}
      unit={unit}
      title="틀린 문제 다시 풀기"
      subtitle={unit.title}
      run={{ key: runKey(unit.id, undefined, ids), retry: ids }}
      pick={() => {
        const pool = getQuestionsByUnit(unit.id);
        return ids
          .map((id) => pool.find((question) => question.id === id))
          .filter((question): question is Question => Boolean(question));
      }}
      onRetry={() => {
        clearRun();
        setRound((value) => value + 1);
      }}
    />
  );
}

function StageRun({
  unit,
  title,
  subtitle,
  info,
  run,
  pick,
  onRetry,
}: {
  unit: Unit;
  title: string;
  subtitle: string;
  info?: StageInfo;
  run: { key: string; stage?: number; retry?: string[] };
  pick: () => Question[];
  onRetry: () => void;
}) {
  // 이 화면은 브라우저에서만 그려지므로(useSearchParams) 저장된 기록을 바로 읽어도 된다.
  // 풀던 기록이 있고 문항이 모두 그대로 있으면 그 자리부터 이어 간다.
  const [saved] = useState(() => {
    const previous = loadRun<QuestionState>(run.key);
    if (!previous) return null;
    const pool = getQuestionsByUnit(unit.id);
    const restored = previous.qids.map((id) => {
      const found = pool.find((question) => question.id === id);
      return found ? forStudent(found, loadProgress()) : undefined;
    });
    const complete = restored.every(Boolean) && previous.states.length === restored.length;
    return complete ? { run: previous, questions: restored as Question[] } : null;
  });
  // 3학년 단답은 설정에 따라 보기 고르기로 바꿔 낸다.
  const [questions] = useState(
    () => saved?.questions ?? pick().map((question) => forStudent(question, loadProgress())),
  );
  const [beforeBadges] = useState(() => saved?.run.beforeBadges ?? earnedBadgeIds(loadProgress()));
  const [startMastery] = useState(() =>
    saved ? saved.run.startMastery : info ? masteryOf(loadProgress(), info.code) : null,
  );
  const [states, setStates] = useState<QuestionState[]>(
    () => saved?.run.states ?? questions.map(() => EMPTY_STATE),
  );
  const [index, setIndex] = useState(() => saved?.run.index ?? 0);
  const [resumed, setResumed] = useState(Boolean(saved));
  const [finished, setFinished] = useState(false);
  const [draft, setDraft] = useState("");
  const answerEnd = useRef<HTMLDivElement>(null);
  // 넓은 화면은 왼쪽에 자료, 오른쪽에 질문과 답을 나란히 둔다.
  const wide = useMediaQuery("(min-width: 1024px)");

  const level = useLevel();
  const question = questions[index];
  const current = states[index] ?? EMPTY_STATE;
  const isLast = index === questions.length - 1;

  // 답하면 힌트·풀이와 다음 버튼이 보이게, 다음 문제로 넘어가면 맨 위부터 보여 준다.
  useEffect(() => {
    if (current.answers.length > 0) answerEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    else window.scrollTo({ top: 0 });
  }, [index, current.answers.length, current.result]);

  // 다음 문제로 넘어가거나 화면을 나가면 읽기를 멈춘다.
  useEffect(() => stopSpeaking, [index]);

  // 푸는 동안에는 다른 기기에서 받은 기록을 적용하지 않고, 끝내거나 나가면 맞춘다.
  useEffect(() => (finished ? undefined : holdSync()), [finished]);

  // 한 문제라도 답하면 풀던 상태를 저장한다(끝내면 지운다).
  useEffect(() => {
    if (finished || !states.some((state) => state.answers.length > 0)) return;
    saveRun({
      key: run.key,
      unitId: unit.id,
      stage: run.stage,
      retry: run.retry,
      qids: questions.map((question) => question.id),
      states,
      index,
      startMastery,
      beforeBadges,
      savedAt: Date.now(),
    });
  }, [finished, states, index, run, unit.id, questions, startMastery, beforeBadges]);

  function submit(answer: string) {
    if (!question || current.result || !answer.trim()) return;
    const correct = gradeAnswer(question, answer);
    const firstTry = current.answers.length === 0;
    const answers = [...current.answers, answer];
    let next: QuestionState;
    if (correct) {
      next = { ...current, answers, result: firstTry ? "first" : "hint" };
    } else if (firstTry && question.type !== "ox") {
      // OX는 남은 답이 하나뿐이라 다시 기회를 주지 않는다.
      const hint = hintFor(question, answer, getChoiceHints(question.id));
      // 말투: 초등은 다정하게, 중고등은 담백하게.
      next = { ...current, answers, hint: hintMessage(level, hint), removed: hint.removed };
    } else {
      next = { ...current, answers, result: "miss" };
    }
    setStates((all) => all.map((item, i) => (i === index ? next : item)));
    setDraft("");
    setResumed(false);
    if (next.result) recordAttempt(question, next.result);
  }

  function goNext() {
    if (!current.result) return;
    if (!isLast) {
      setIndex(index + 1);
      return;
    }
    const firstCount = states.filter((item) => item.result === "first").length;
    if (info) recordStageClear(unit.id, info.code, starsFor(firstCount, questions.length));
    recordHistory({
      unitId: unit.id,
      kind: info ? "stage" : "review",
      stage: info?.stage,
      first: firstCount,
      total: questions.length,
    });
    clearRun();
    setFinished(true);
  }

  // PC 키보드: 1~4 보기, O/X, Enter 다음 문제. 입력 칸·버튼에 있을 때는 그 요소가 처리한다.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, button, a")) return;
      if (finished || !question) return;
      if (current.result) {
        if (event.key === "Enter") goNext();
        return;
      }
      if (question.type === "choice" && /^[1-4]$/.test(event.key)) {
        const value = String(Number(event.key) - 1);
        if (!current.removed.includes(value) && !current.answers.includes(value)) submit(value);
      }
      if (question.type === "ox") {
        const key = event.key.toUpperCase();
        if (key === "O" || key === "X") submit(key);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (questions.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-sm text-stu-sub">
        풀 문제가 없어요.{" "}
        <Link href={learnHref(unit.id)} className="font-bold text-stu-pri underline">
          단원 지도로
        </Link>
      </main>
    );
  }

  if (finished) {
    return (
      <StageClear
        unit={unit}
        info={info}
        beforeBadges={beforeBadges}
        states={states}
        startMastery={startMastery}
        onRetry={onRetry}
      />
    );
  }

  const figure = hasFigure(question.id);
  const stem = (
    <div className="flex items-start gap-2">
      <h1
        className={cn(
          "min-w-0 flex-1 leading-[1.42] font-bold",
          wide ? "text-[23px]" : figure || question.stimulus ? "text-[19px]" : "text-[21px]",
        )}
      >
        {question.stem}
      </h1>
      <SpeakButton id={`q-${question.id}`} text={questionSpeech(question)} />
    </div>
  );
  const resumeNote = resumed ? (
    <div className="flex items-center justify-between gap-3 text-[12.5px] text-stu-sub">
      <span>지난번에 풀던 곳부터 이어서 풀어요</span>
      <button type="button" onClick={onRetry} className="shrink-0 font-bold text-stu-pri-d hover:underline">
        처음부터
      </button>
    </div>
  ) : null;
  // 그림이 없는 문제는 남는 자리를 단원 그림으로 채운다.
  // 높이가 64px도 안 남으면 그림이 다음 줄(칸 오른쪽 바깥)로 밀려나 보이지 않는다.
  const art =
    !figure && level === "el" ? (
      <div
        className={cn(
          "relative min-h-0 flex-1",
          !wide && (question.type === "short" ? "max-h-32 md:max-h-64" : "max-h-59 md:max-h-96"),
        )}
      >
        <div className="absolute inset-0 flex flex-col flex-wrap overflow-hidden rounded-(--stu-r)">
          <span className="h-0 w-full" />
          <UnitArt unitId={unit.id} className="min-h-16 w-full flex-1 basis-16 rounded-(--stu-r)" />
        </div>
      </div>
    ) : null;
  // 차분한 화면에서 자료가 없는 문제는 왼쪽이 비므로 질문을 왼쪽에 둔다.
  const stemRight = wide && Boolean(art || figure || question.stimulus);

  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[1fr_minmax(430px,40%)]">
      <div className="unit-tint flex flex-1 flex-col">
        <StuHeader
          backHref={learnHref(unit.id)}
          title={title}
          subtitle={subtitle}
          right={<b className="shrink-0">{`${Math.min(index + 1, questions.length)} / ${questions.length}`}</b>}
        >
          <div className="px-4 pb-2 lg:px-7">
            <StepBar results={states.map((state) => state.result)} current={index} />
          </div>
        </StuHeader>
        <div className="flex flex-1 flex-col gap-2.5 px-4 pt-1 pb-3.5 lg:gap-4 lg:px-7 lg:pt-3 lg:pb-7">
          {wide ? null : resumeNote}
          {wide ? null : art}
          {stemRight ? null : stem}
          {question.stimulus ? (
            <pre className="font-sans text-[14.5px] leading-[1.6] whitespace-pre-wrap lg:text-base">{question.stimulus}</pre>
          ) : null}
          <QuestionFigure
            questionId={question.id}
            className="relative min-h-48 flex-1 overflow-hidden rounded-(--stu-r) bg-white lg:min-h-80 [&>svg]:absolute [&>svg]:inset-0 [&>svg]:size-full"
          />
          {wide ? art : null}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 bg-stu-surf px-4 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:gap-4 lg:px-8 lg:py-8 lg:in-data-[level=hs]:border-l lg:in-data-[level=hs]:border-stu-line">
        {stemRight ? stem : null}
        <AnswerPad
          key={question.id}
          question={question}
          state={current}
          draft={draft}
          onDraft={setDraft}
          onSubmit={submit}
        />
        <div aria-live="polite" className="flex flex-col gap-2.5 empty:hidden">
          {current.hint && !current.result ? (
            <Note tone="rev" speak={{ id: `h-${question.id}`, text: speechText(current.hint) }}>
              {current.hint}
            </Note>
          ) : null}
          {current.result ? <Feedback question={question} result={current.result} /> : null}
        </div>
        {current.result ? (
          <button type="button" className={btnClass()} onClick={goNext}>
            {isLast ? "결과 보기" : "다음 문제"}
          </button>
        ) : null}
        <div ref={answerEnd} className="scroll-mb-4" />
        {wide ? (
          <div className="mt-auto flex flex-col gap-1.5">
            {resumeNote}
            <p className="text-[12.5px] text-stu-sub">
              {question.type === "choice"
                ? "키보드 1~4로 고르고 Enter로 넘어가요."
                : question.type === "ox"
                  ? "키보드 O, X로 고르고 Enter로 넘어가요."
                  : "답을 쓰고 Enter를 눌러요."}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// 힌트와 풀이를 보여 주는 칸
function Note({
  tone,
  speak,
  children,
}: {
  tone: "ok" | "rev";
  speak: { id: string; text: string };
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-(--stu-r) py-2.5 pr-2 pl-3.5 text-sm leading-[1.55]",
        tone === "ok" ? "bg-stu-ok-50" : "bg-stu-rev-50",
      )}
    >
      <div className="min-w-0 flex-1 self-center">{children}</div>
      <SpeakButton id={speak.id} text={speak.text} className="size-8" />
    </div>
  );
}

function Feedback({ question, result }: { question: Question; result: AttemptResult }) {
  const level = useLevel();
  if (result === "miss") {
    const answer =
      question.type === "choice" && question.choices
        ? `${Number(question.answer) + 1}번 ${question.choices[Number(question.answer)]}`
        : question.type === "ox"
          ? question.answer === "O" ? "○ 맞아요" : "✕ 아니에요"
          : question.answer;
    const spoken =
      question.type === "choice" && question.choices
        ? `${Number(question.answer) + 1}번, ${question.choices[Number(question.answer)]}`
        : question.type === "ox"
          ? question.answer === "O" ? "오" : "엑스"
          : question.answer;
    return (
      <Note
        tone="rev"
        speak={{ id: `f-${question.id}`, text: speechText(`정답은 ${spoken}. ${question.explanation}`) }}
      >
        <b>정답: {answer}</b>
        <span className="block">{question.explanation}</span>
        <span className="mt-0.5 block text-[12.5px] text-stu-sub">
          {level === "el" ? "다시 볼 문제에 넣어 둘게요." : "다시 볼 문제에 추가했어요."}
        </span>
      </Note>
    );
  }
  const praise =
    level === "el"
      ? result === "first"
        ? "딩동댕!"
        : "맞았어요!"
      : result === "first"
        ? "정답이에요."
        : "힌트를 보고 맞혔어요.";
  return (
    <Note tone="ok" speak={{ id: `f-${question.id}`, text: speechText(`${praise} ${question.explanation}`) }}>
      <b className="text-stu-ok">{praise}</b> {question.explanation}
    </Note>
  );
}

type Mark = "yes" | "no" | "off" | null;

// 답을 고르고 난 뒤의 표시: 정답은 초록 ✓, 내가 고른 틀린 답은 주황 ✕, 힌트로 지운 보기는 흐리게.
function markOf(question: Question, state: QuestionState, value: string): Mark {
  if (state.result && value === question.answer) return "yes";
  if (state.answers.includes(value)) return "no";
  return state.result || state.removed.includes(value) ? "off" : null;
}

const markClass = (mark: Mark) =>
  cn(
    "rounded-(--stu-r) border-[1.5px] font-semibold",
    mark === null && "border-stu-line-2 bg-stu-surf hover:border-stu-pri hover:bg-stu-pri-50",
    mark === "yes" && "border-stu-ok bg-stu-ok-50",
    mark === "no" && "border-stu-rev bg-stu-rev-50 line-through",
    mark === "off" && "border-stu-line-2 bg-stu-surf opacity-45",
  );

function MarkIcon({ mark }: { mark: Mark }) {
  if (mark === "yes") return <Check aria-label="정답" className="ml-auto size-5 shrink-0 text-stu-ok" strokeWidth={3} />;
  if (mark === "no") return <X aria-label="틀린 답" className="ml-auto size-5 shrink-0 text-stu-rev" strokeWidth={3} />;
  return null;
}

function AnswerPad({
  question,
  state,
  draft,
  onDraft,
  onSubmit,
}: {
  question: Question;
  state: QuestionState;
  draft: string;
  onDraft: (value: string) => void;
  onSubmit: (answer: string) => void;
}) {
  if (question.type === "choice" && question.choices) {
    const short = question.choices.every((choice) => choice.length <= 12);
    return (
      <div className={cn("grid gap-2 lg:grid-cols-1", short ? "grid-cols-2" : "grid-cols-1")}>
        {question.choices.map((choice, i) => {
          const value = String(i);
          const mark = markOf(question, state, value);
          return (
            <button
              key={choice}
              type="button"
              disabled={mark !== null}
              onClick={() => onSubmit(value)}
              className={cn(markClass(mark), "flex min-h-12.5 items-center gap-2.5 px-3 py-2 text-left text-base leading-snug")}
            >
              <span className="shrink-0 text-sm font-bold text-stu-sub">{i + 1}</span>
              <span className="min-w-0">{choice}</span>
              <MarkIcon mark={mark} />
            </button>
          );
        })}
      </div>
    );
  }
  if (question.type === "ox") {
    return (
      <div className="grid grid-cols-2 gap-2">
        {(["O", "X"] as const).map((value) => {
          const mark = markOf(question, state, value);
          return (
            <button
              key={value}
              type="button"
              disabled={mark !== null}
              onClick={() => onSubmit(value)}
              className={cn(
                markClass(mark),
                "flex flex-col items-center justify-center gap-2 text-base",
                // 답한 뒤에는 풀이가 들어갈 자리를 만든다.
                state.result ? "min-h-24" : "min-h-38",
              )}
            >
              <svg viewBox="0 0 40 40" aria-hidden className={state.result ? "size-10" : "size-16"}>
                <path
                  d={value === "O" ? "M20 6a14 14 0 100 28 14 14 0 000-28z" : "M8 8l24 24M32 8L8 32"}
                  fill="none"
                  stroke={mark === "yes" ? "var(--stu-ok)" : mark === "no" ? "var(--stu-rev)" : "var(--stu-ink)"}
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </svg>
              <span>
                {value === "O" ? "맞아요" : "아니에요"}
                {mark === "yes" ? <span className="sr-only"> 정답</span> : null}
                {mark === "no" ? <span className="sr-only"> 내가 고른 틀린 답</span> : null}
              </span>
            </button>
          );
        })}
      </div>
    );
  }
  const last = state.answers[state.answers.length - 1];
  return (
    <>
      {last ? (
        <p className="text-sm">
          <span className="text-stu-sub">내 답</span>{" "}
          <b className={state.result && state.result !== "miss" ? "text-stu-ok" : "text-stu-rev"}>
            {last} {state.result && state.result !== "miss" ? "✓" : "✕"}
          </b>
        </p>
      ) : null}
      {state.result ? null : (
        <form
          className="flex gap-2"
          onSubmit={(event: FormEvent) => {
            event.preventDefault();
            onSubmit(draft);
          }}
        >
          <input
            value={draft}
            onChange={(event) => onDraft(event.target.value)}
            placeholder="답을 써 주세요"
            aria-label="답"
            autoFocus
            className={cn(INPUT, "min-h-12.5 flex-1")}
          />
          <button type="submit" disabled={!draft.trim()} className={cn(btnClass(), "min-h-12.5 w-22 shrink-0")}>
            보내기
          </button>
        </form>
      )}
    </>
  );
}

const CLEAR_MESSAGE = ["괜찮아요, 다시 해 볼까요?", "좋아요! 조금만 더!", "잘했어요!", "완벽해요!"];

function StageClear({
  unit,
  info,
  beforeBadges,
  states,
  startMastery,
  onRetry,
}: {
  unit: Unit;
  info?: StageInfo;
  beforeBadges: string[];
  states: QuestionState[];
  startMastery: number | null;
  onRetry: () => void;
}) {
  const progress = useProgress();
  const first = states.filter((item) => item.result === "first").length;
  const hint = states.filter((item) => item.result === "hint").length;
  const miss = states.filter((item) => item.result === "miss").length;
  const level = useLevel();
  const stars = starsFor(first, states.length);
  const mastery = info ? masteryOf(progress, info.code) : null;
  const hasNext = info ? info.stage < unit.standards.length : false;

  return (
    <>
      <StuHeader
        backHref={learnHref(unit.id)}
        title={info ? `스테이지 ${info.stage} 완료` : "다시 풀기 완료"}
        subtitle={info ? standardName(info.code) : unit.title}
      />
      <div className="unit-tint px-4 pt-1 pb-5 text-center">
        {info && level === "el" ? (
          <>
            <BigStars count={stars} />
            <h1 className="mt-1.5 text-[26px] leading-tight font-extrabold">{CLEAR_MESSAGE[stars]}</h1>
            <p className="mt-0.5 text-sm">
              {states.length}문제 중 {first}문제를 한 번에 맞혔어요
            </p>
            <p className="mt-1 text-[12.5px] text-stu-sub">한 번에 맞힌 비율 60% ★ · 80% ★★ · 100% ★★★</p>
          </>
        ) : (
          <h1 className="pt-3 text-xl font-extrabold">
            {info
              ? `${states.length}문제 중 ${first}문제를 한 번에 맞혔어요`
              : first > 0
                ? `${first}문제를 다시 볼 문제에서 뺐어요!`
                : "한 번 더 해 볼까요?"}
          </h1>
        )}
      </div>
      <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col px-4 pt-3.5 pb-4">
        <dl className="grid grid-cols-3 pb-3 text-center">
          {(
            [
              ["한 번에", first, "text-stu-ok"],
              ["힌트 보고", hint, ""],
              ["다시 볼 문제", miss, miss > 0 ? "text-stu-rev" : ""],
            ] as const
          ).map(([label, value, tone]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-[12.5px] text-stu-sub">{label}</dt>
              <dd className={cn("text-[23px] leading-tight font-extrabold", tone)}>{value}</dd>
            </div>
          ))}
        </dl>
        {info ? (
          <div className="flex items-center justify-between gap-3 border-t border-stu-line py-2.5">
            <div>
              <p className="text-sm font-bold">숙달도</p>
              <p className="text-[12.5px] text-stu-sub">
                {startMastery === null ? "이 스테이지를 처음 풀었어요" : `시작할 때 ${startMastery}%`}
              </p>
            </div>
            <span className="text-[23px]">
              <Percent value={mastery ?? 0} />
            </span>
          </div>
        ) : null}
        <NewBadges beforeIds={beforeBadges} />
        <div className="mt-auto grid gap-2 pt-5">
          <Link
            href={
              !info
                ? learnHref(unit.id)
                : hasNext
                  ? learnHref(unit.id, { stage: info.stage + 1 })
                  : learnHref(unit.id, { exam: true })
            }
            className={btnClass()}
          >
            {!info ? "단원 지도로" : hasNext ? `스테이지 ${info.stage + 1}로` : "단원 평가 보러 가기"}
          </Link>
          <button type="button" className={btnClass("secondary")} onClick={onRetry}>
            {info ? "새 문제로 다시 도전" : "한 번 더 풀기"}
          </button>
        </div>
      </main>
    </>
  );
}
