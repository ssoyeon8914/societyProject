"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { getQuestionsByUnit } from "@/data/questions";
import { choiceLabel, typeLabel } from "@/lib/builder";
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
import { NewBadgesCard } from "./growth-page";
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
import {
  btnClass,
  Buddy,
  Card,
  Chip,
  MasteryRow,
  Stars,
  StepBar,
  StuHeader,
} from "./ui";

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
      subtitle={`${standardName(standard.code)} · ${unit.title}`}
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

// 틀린 문제 다시 풀기: 고른 문항을 같은 대화 방식으로 푼다. 별은 주지 않는다.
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
  const threadEnd = useRef<HTMLDivElement>(null);

  const level = useLevel();
  const question = questions[index];
  const current = states[index] ?? EMPTY_STATE;
  const doneCount = states.filter((item) => item.result).length;
  const isLast = index === questions.length - 1;

  useEffect(() => {
    threadEnd.current?.scrollIntoView({ behavior: "smooth", block: "end" });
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

  return (
    <>
      <StuHeader
        backHref={learnHref(unit.id)}
        title={title}
        subtitle={subtitle}
        right={<Chip>{`${Math.min(index + 1, questions.length)} / ${questions.length}`}</Chip>}
      >
        <div className="mx-auto w-full max-w-[1200px] px-4 pb-3 lg:px-7">
          <StepBar results={states.map((state) => state.result)} current={index} />
        </div>
      </StuHeader>

      <div className="mx-auto grid w-full max-w-[1200px] flex-1 lg:grid-cols-[280px_1fr]">
        <aside className="hidden flex-col gap-3 border-r border-stu-line bg-stu-surf p-5 lg:flex">
          <p className="text-xs text-stu-sub">이 스테이지 문제</p>
          <ol className="flex flex-col gap-2 text-sm">
            {questions.map((item, i) => (
              <li key={item.id} className="flex items-center justify-between gap-2">
                <span
                  className={cn(
                    "truncate",
                    i === index && "font-extrabold text-stu-pri",
                    i > index && "text-stu-sub",
                  )}
                >
                  {i + 1}. {i <= index ? typeLabel(item.type) : "───"}
                </span>
                <ResultChip result={states[i]?.result ?? null} active={i === index} />
              </li>
            ))}
          </ol>
          <Card className="mt-auto p-3">
            {info ? (
              <>
                <p className="text-xs text-stu-sub">이번 스테이지</p>
                <p className="mt-1 text-[14px] leading-5 font-bold">{standardName(info.code)}</p>
              </>
            ) : (
              <p className="text-[13px] leading-5">
                한 번에 맞힌 문제는 다시 볼 문제에서 빠져요.
              </p>
            )}
          </Card>
        </aside>

        <div className="flex min-w-0 flex-col">
          <div className="flex-1 px-4 py-5">
            <div className="mx-auto flex w-full max-w-[620px] flex-col gap-3">
              {resumed ? (
                <Card className="flex items-center justify-between gap-3 border-stu-pri bg-stu-pri-50 p-3">
                  <p className="text-sm font-bold text-stu-pri">
                    지난번에 풀던 곳부터 이어서 풀어요 ({doneCount}/{questions.length})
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
              <BotBubble speak={{ id: `q-${question.id}`, text: questionSpeech(question) }}>
                <span className="text-xs text-stu-sub">
                  {index + 1}번째 문제 · {typeLabel(question.type)}
                </span>
                {question.stimulus ? (
                  <pre className="my-2 rounded-xl border border-dashed border-stu-line bg-stu-bg p-3 font-sans text-[14px] leading-6 whitespace-pre-wrap">
                    {question.stimulus}
                  </pre>
                ) : null}
                <QuestionFigure questionId={question.id} />
                <p className="text-[17px] leading-relaxed font-bold">{question.stem}</p>
              </BotBubble>

              {current.answers.map((answer, i) => (
                <ThreadTurn
                  key={i}
                  question={question}
                  answer={answer}
                  hint={i === 0 ? current.hint : ""}
                />
              ))}

              {current.result ? <Feedback question={question} result={current.result} /> : null}
              <div ref={threadEnd} />
            </div>
          </div>

          <div className="sticky bottom-0 border-t border-stu-line bg-stu-surf px-4 py-3">
            <div className="mx-auto w-full max-w-[620px]">
              {current.result ? (
                <button type="button" className={btnClass()} onClick={goNext}>
                  {isLast ? "결과 보기" : "다음 문제"}
                </button>
              ) : (
                <AnswerPad
                  question={question}
                  removed={[...current.removed, ...current.answers]}
                  draft={draft}
                  onDraft={setDraft}
                  onSubmit={submit}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function ResultChip({ result, active }: { result: AttemptResult | null; active: boolean }) {
  if (result === "first") return <Chip tone="ok">한 번에</Chip>;
  if (result === "hint") return <Chip>힌트 보고</Chip>;
  if (result === "miss") return <Chip tone="rev">다시 볼 문제</Chip>;
  if (active) return <Chip>푸는 중</Chip>;
  return null;
}

function BotBubble({
  tone,
  speak,
  children,
}: {
  tone?: "ok" | "rev";
  speak?: { id: string; text: string };
  children: React.ReactNode;
}) {
  // 중고등 테마에서는 캐릭터 없이 말풍선만 보여 준다.
  const level = useLevel();
  return (
    <div className="flex items-start gap-2.5">
      {level === "el" ? <Buddy /> : null}
      <div
        className={cn(
          "max-w-[86%] rounded-2xl rounded-tl-md border px-3.5 py-2.5 text-[15px] leading-relaxed",
          tone === "ok" && "border-[#bfe6cc] bg-stu-ok-50",
          tone === "rev" && "border-[#fbd5b5] bg-stu-rev-50",
          !tone && "border-stu-line bg-stu-surf",
        )}
      >
        {children}
      </div>
      {speak ? <SpeakButton id={speak.id} text={speak.text} /> : null}
    </div>
  );
}

function answerText(question: Question, answer: string) {
  if (question.type === "choice" && question.choices) {
    return question.choices[Number(answer)] ?? answer;
  }
  return answer;
}

function ThreadTurn({
  question,
  answer,
  hint,
}: {
  question: Question;
  answer: string;
  hint: string;
}) {
  // 힌트는 처음 틀렸을 때만 생기므로 첫 답 바로 아래에 보여 준다.
  return (
    <>
      <p className="max-w-[86%] self-end rounded-2xl rounded-tr-md bg-stu-pri px-3.5 py-2.5 text-[15px] font-bold text-white">
        {answerText(question, answer)}
      </p>
      {hint ? (
        <BotBubble tone="rev" speak={{ id: `h-${question.id}`, text: speechText(hint) }}>
          {hint}
        </BotBubble>
      ) : null}
    </>
  );
}

function Feedback({ question, result }: { question: Question; result: AttemptResult }) {
  const level = useLevel();
  if (result === "miss") {
    const answer =
      question.type === "choice" && question.choices
        ? `${choiceLabel(Number(question.answer))} ${question.choices[Number(question.answer)]}`
        : question.answer;
    const spoken =
      question.type === "choice" && question.choices
        ? `${Number(question.answer) + 1}번, ${question.choices[Number(question.answer)]}`
        : question.type === "ox"
          ? question.answer === "O" ? "오" : "엑스"
          : question.answer;
    return (
      <BotBubble
        tone="rev"
        speak={{ id: `f-${question.id}`, text: speechText(`정답은 ${spoken}. ${question.explanation}`) }}
      >
        <b>정답: {answer}</b>
        <span className="mt-1 block">{question.explanation}</span>
        <span className="mt-1 block text-xs text-stu-sub">
          {level === "el" ? "다시 볼 문제에 넣어 둘게요." : "다시 볼 문제에 추가했어요."}
        </span>
      </BotBubble>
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
    <BotBubble tone="ok" speak={{ id: `f-${question.id}`, text: speechText(`${praise} ${question.explanation}`) }}>
      <b>
        {level === "el"
          ? result === "first"
            ? "딩동댕! 🎉"
            : "맞았어요! 👍"
          : result === "first"
            ? "정답이에요."
            : "힌트를 보고 맞혔어요."}
      </b>{" "}
      {question.explanation}
    </BotBubble>
  );
}

function AnswerPad({
  question,
  removed,
  draft,
  onDraft,
  onSubmit,
}: {
  question: Question;
  removed: string[];
  draft: string;
  onDraft: (value: string) => void;
  onSubmit: (answer: string) => void;
}) {
  if (question.type === "choice" && question.choices) {
    const short = question.choices.every((choice) => choice.length <= 12);
    return (
      <div className={cn("grid gap-2", short ? "grid-cols-2" : "grid-cols-1")}>
        {question.choices.map((choice, i) => {
          const value = String(i);
          const off = removed.includes(value);
          return (
            <button
              key={choice}
              type="button"
              disabled={off}
              onClick={() => onSubmit(value)}
              className={cn(
                "flex min-h-12 items-center gap-2.5 rounded-(--stu-r) border-2 border-stu-line bg-stu-surf px-3 py-2 text-left text-[15px] font-semibold hover:border-stu-pri hover:bg-stu-pri-50",
                off && "pointer-events-none opacity-35 line-through",
              )}
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[#f1f3f7] text-[13px] font-bold text-stu-sub">
                {i + 1}
              </span>
              {choice}
            </button>
          );
        })}
      </div>
    );
  }
  if (question.type === "ox") {
    return (
      <div className="grid grid-cols-2 gap-2">
        {(["O", "X"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => onSubmit(value)}
            className="min-h-14 rounded-(--stu-r) border-2 border-stu-line bg-stu-surf text-2xl font-black hover:border-stu-pri hover:bg-stu-pri-50"
          >
            {value === "O" ? "○" : "✕"}
            <span className="sr-only">{value === "O" ? "맞다" : "아니다"}</span>
          </button>
        ))}
      </div>
    );
  }
  return (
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
        className="min-h-12 min-w-0 flex-1 rounded-(--stu-r) border-2 border-stu-line bg-stu-surf px-3.5 text-base outline-none focus:border-stu-pri"
      />
      <button type="submit" disabled={!draft.trim()} className={cn(btnClass(), "w-24 shrink-0")}>
        보내기
      </button>
    </form>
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
        subtitle={info ? `${standardName(info.code)} · ${unit.title}` : unit.title}
      />
      <main className="mx-auto flex w-full max-w-[680px] flex-1 flex-col gap-3 px-4 py-6">
        <div className="text-center">
          {info && level === "el" ? (
            <>
              <Stars count={stars} className="text-5xl" />
              <p className="mt-2 text-xl font-extrabold">{CLEAR_MESSAGE[stars]}</p>
            </>
          ) : info ? (
            <p className="mt-2 text-xl font-extrabold">
              {states.length}문제 중 {first}문제를 한 번에 맞혔어요
            </p>
          ) : (
            <p className="mt-2 text-xl font-extrabold">
              {first > 0 ? `${first}문제를 다시 볼 문제에서 뺐어요!` : "한 번 더 해 볼까요?"}
            </p>
          )}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            ["한 번에", first],
            ["힌트 보고", hint],
            ["다시 볼 문제", miss],
          ].map(([label, value]) => (
            <Card key={label} className="p-2.5 text-center">
              <p className="text-2xl font-black">{value}</p>
              <p className="text-xs text-stu-sub">{label}</p>
            </Card>
          ))}
        </div>
        {info ? (
          <>
            <Card>
              <p className="mb-2 text-sm font-bold">숙달도 변화</p>
              <MasteryRow label={`스테이지 ${info.stage}`} value={mastery} />
              <p className="mt-2 text-xs text-stu-sub">
                {startMastery === null ? "처음 풀었어요" : `${startMastery}%`} → {mastery ?? 0}%
              </p>
            </Card>
            {level === "el" ? (
              <p className="text-center text-xs text-stu-sub">
                별은 한 번에 맞힌 비율로 정해요 (60% ★ · 80% ★★ · 100% ★★★)
              </p>
            ) : null}
          </>
        ) : null}
        <NewBadgesCard beforeIds={beforeBadges} />
        <div className="mt-auto grid gap-2 sm:grid-cols-2">
          <button type="button" className={btnClass("secondary")} onClick={onRetry}>
            {info ? "새 문제로 다시 도전" : "한 번 더 풀기"}
          </button>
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
        </div>
      </main>
    </>
  );
}
