"use client";

import { useMemo, useSyncExternalStore } from "react";
import { notify, subscribe } from "@/lib/papers";
import { markChanged } from "@/lib/account";
import { requestPersist } from "@/lib/persist";
import { MAX_ATTEMPTS, MAX_HISTORY } from "@/lib/merge";
import { scopedKey } from "@/lib/profiles";
import { asChoiceQuestion } from "@/data/short-choices";
import type { Question, Unit } from "@/lib/types";

// 학생 성장 기록. 화면은 늘 이 기기의 브라우저 저장소만 읽고 쓴다(로그인하면 sync.ts가 서버와 맞춘다).
// 프로필마다 따로 저장한다(게스트는 이 이름 그대로).
export const PROGRESS_KEY = "sahoe-progress-v1";
const MASTERY_WINDOW = 10;
export const STAGE_SIZE = 5;
export const MASTERED_PERCENT = 70;

// first: 한 번에 맞힘, hint: 힌트 보고 맞힘, miss: 두 번 다 틀림
export type AttemptResult = "first" | "hint" | "miss";

type Attempt = { q: string; s: string; r: AttemptResult; t: number };

export type ProgressData = {
  v: 1;
  attempts: Attempt[];
  // `${unitId}|${standardCode}` → 가장 많이 받은 별
  best: Record<string, number>;
  // 오답 노트: 다시 볼 문항 id
  review: string[];
  // 단원 평가 점수(100점 만점): 단원 id → 최고·최근 점수
  exams: Record<string, ExamRecord>;
  // `${unitId}|${standardCode}` → 스테이지를 끝까지 푼 횟수(별 개수와 무관)
  clears: Record<string, number>;
  // 최근 기록(최신이 뒤, 최대 30개)
  history: HistoryItem[];
  // grade: 학생이 고른 학년(처음에는 없음), shortChoice: 3학년 단답을 보기에서 고르기(기본 켜짐)
  // stageSize·difficulty: 스테이지 문제 수와 먼저 뽑을 난이도
  settings: {
    lockStages: boolean;
    theme: ThemeSetting;
    grade?: number;
    shortChoice: boolean;
    stageSize: number;
    difficulty: StageDifficulty;
    // 단원 평가 제한 시간(분), 0이면 없음
    examMinutes: number;
  };
  // 설정을 마지막으로 바꾼 시각(기기 사이에서 나중에 바꾼 쪽을 따른다)
  settingsAt: number;
};

// 화면 스타일: auto는 학년에 맞게(초등은 el, 중고등은 hs), el은 밝게, hs는 차분하게.
export type ThemeSetting = "auto" | "el" | "hs";
export type Level = "el" | "hs";

export type ExamRecord = { best: number; last: number; t: number };

// 스테이지: first/total(한 번에 맞힌 수), 다시 풀기: first/total, 단원 평가: score(100점 만점)와 correct/total
export type HistoryItem = {
  t: number;
  unitId: string;
  kind: "stage" | "review" | "exam";
  stage?: number;
  first?: number;
  correct?: number;
  total: number;
  score?: number;
};

const EMPTY_RAW = "";

function emptyData(): ProgressData {
  return {
    v: 1,
    attempts: [],
    best: {},
    review: [],
    exams: {},
    clears: {},
    history: [],
    settings: { lockStages: true, theme: "auto", shortChoice: true, stageSize: STAGE_SIZE, difficulty: "mix", examMinutes: 0 },
    settingsAt: 0,
  };
}

function readRaw() {
  try {
    return window.localStorage.getItem(scopedKey(PROGRESS_KEY)) ?? EMPTY_RAW;
  } catch {
    return EMPTY_RAW;
  }
}

export function parseProgress(raw: string): ProgressData {
  if (!raw) return emptyData();
  try {
    const parsed = JSON.parse(raw) as Partial<ProgressData>;
    return {
      v: 1,
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      best: parsed.best && typeof parsed.best === "object" ? parsed.best : {},
      review: Array.isArray(parsed.review) ? parsed.review : [],
      exams: parsed.exams && typeof parsed.exams === "object" ? parsed.exams : {},
      clears: parsed.clears && typeof parsed.clears === "object" ? parsed.clears : {},
      history: Array.isArray(parsed.history)
        ? parsed.history
            .filter(
              (item: Partial<HistoryItem> | null) =>
                item && typeof item.t === "number" && typeof item.unitId === "string" && typeof item.total === "number",
            )
            .slice(-MAX_HISTORY)
        : [],
      settings: {
        lockStages: parsed.settings?.lockStages !== false,
        theme: (["el", "hs"] as const).find((value) => value === parsed.settings?.theme) ?? "auto",
        shortChoice: parsed.settings?.shortChoice !== false,
        stageSize: (STAGE_SIZES as readonly number[]).includes(Number(parsed.settings?.stageSize))
          ? Number(parsed.settings?.stageSize)
          : STAGE_SIZE,
        difficulty: (["easy", "hard"] as const).find((value) => value === parsed.settings?.difficulty) ?? "mix",
        examMinutes: (EXAM_MINUTES as readonly number[]).includes(Number(parsed.settings?.examMinutes))
          ? Number(parsed.settings?.examMinutes)
          : 0,
        ...(typeof parsed.settings?.grade === "number" ? { grade: parsed.settings.grade } : {}),
      },
      settingsAt: typeof parsed.settingsAt === "number" ? parsed.settingsAt : 0,
    };
  } catch {
    return emptyData();
  }
}

export function loadProgress() {
  if (typeof window === "undefined") return emptyData();
  return parseProgress(readRaw());
}

export function useProgress() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => EMPTY_RAW);
  return useMemo(() => parseProgress(raw), [raw]);
}

function write(data: ProgressData) {
  try {
    window.localStorage.setItem(scopedKey(PROGRESS_KEY), JSON.stringify(data));
  } catch {
    return;
  }
  notify();
  markChanged();
  requestPersist();
}

// 기록 코드로 합친 기록을 저장할 때 쓴다.
export function saveProgress(data: ProgressData) {
  write(data);
}

export function stageKey(unitId: string, standardCode: string) {
  return `${unitId}|${standardCode}`;
}

// 한 문항을 풀 때마다 기록한다. 중간에 나가도 푼 만큼은 남는다.
export function applyAttempt(
  data: ProgressData,
  question: Pick<Question, "id" | "standardCode">,
  result: AttemptResult,
  now = Date.now(),
): ProgressData {
  const attempts = [
    ...data.attempts,
    { q: question.id, s: question.standardCode, r: result, t: now },
  ].slice(-MAX_ATTEMPTS);
  const rest = data.review.filter((id) => id !== question.id);
  // 두 번 다 틀리면 오답 노트에 넣고, 한 번에 맞히면 뺀다. 힌트로 맞히면 그대로 둔다.
  const review =
    result === "miss"
      ? [...rest, question.id]
      : result === "first"
        ? rest
        : data.review;
  return { ...data, attempts, review };
}

export function recordAttempt(
  question: Pick<Question, "id" | "standardCode">,
  result: AttemptResult,
) {
  write(applyAttempt(parseProgress(readRaw()), question, result));
}

// 단원 평가는 힌트가 없으므로 맞으면 "한 번에", 틀리면 "다시 볼 문제"로 한꺼번에 기록한다.
export function applyExam(
  data: ProgressData,
  unitId: string,
  score: number,
  results: { question: Pick<Question, "id" | "standardCode">; correct: boolean }[],
  now = Date.now(),
): ProgressData {
  let next = data;
  for (const { question, correct } of results) {
    next = applyAttempt(next, question, correct ? "first" : "miss", now);
  }
  const best = Math.max(score, data.exams[unitId]?.best ?? 0);
  return { ...next, exams: { ...next.exams, [unitId]: { best, last: score, t: now } } };
}

export function recordExam(
  unitId: string,
  score: number,
  results: { question: Pick<Question, "id" | "standardCode">; correct: boolean }[],
) {
  write(applyExam(parseProgress(readRaw()), unitId, score, results));
}

export function applyStageClear(
  data: ProgressData,
  unitId: string,
  standardCode: string,
  stars: number,
): ProgressData {
  const key = stageKey(unitId, standardCode);
  return {
    ...data,
    best: { ...data.best, [key]: Math.max(stars, data.best[key] ?? 0) },
    clears: { ...data.clears, [key]: (data.clears[key] ?? 0) + 1 },
  };
}

export function recordStageClear(unitId: string, standardCode: string, stars: number) {
  write(applyStageClear(parseProgress(readRaw()), unitId, standardCode, stars));
}

function writeSettings(patch: Partial<ProgressData["settings"]>) {
  const data = parseProgress(readRaw());
  write({ ...data, settings: { ...data.settings, ...patch }, settingsAt: Date.now() });
}

export function setStudentGrade(grade: number) {
  writeSettings({ grade });
}

export function applyHistory(data: ProgressData, item: HistoryItem): ProgressData {
  return { ...data, history: [...data.history, item].slice(-MAX_HISTORY) };
}

export function recordHistory(item: Omit<HistoryItem, "t">) {
  write(applyHistory(parseProgress(readRaw()), { ...item, t: Date.now() }));
}

export function setStageOptions(options: { stageSize?: number; difficulty?: StageDifficulty; examMinutes?: number }) {
  writeSettings(options);
}

export function setShortChoice(shortChoice: boolean) {
  writeSettings({ shortChoice });
}

// 학생 화면에 낼 모양으로 문항을 바꾼다: 설정이 켜져 있으면 3학년 단답은 보기 고르기.
export function forStudent(question: Question, data: ProgressData) {
  if (!data.settings.shortChoice) return question;
  return asChoiceQuestion(question) ?? question;
}

export function setTheme(theme: ThemeSetting) {
  writeSettings({ theme });
}

// 중학교(7학년) 이상 단원이 생기면 자동으로 차분한 테마가 된다.
export function resolveLevel(data: ProgressData, grade?: number): Level {
  if (data.settings.theme !== "auto") return data.settings.theme;
  return (grade ?? 0) >= 7 ? "hs" : "el";
}

export function setLockStages(lockStages: boolean) {
  writeSettings({ lockStages });
}

// 1단계 기록(별만 있고 끝낸 횟수가 없음)도 끝낸 것으로 본다.
export function isCleared(data: ProgressData, unitId: string, standardCode: string) {
  const key = stageKey(unitId, standardCode);
  return (data.clears[key] ?? 0) > 0 || (data.best[key] ?? 0) > 0;
}

// 잠금이 켜져 있으면 앞 스테이지를 끝내야 다음 스테이지가 열린다. index는 0부터.
export function isStageOpen(
  data: ProgressData,
  unit: Pick<Unit, "id" | "standards">,
  index: number,
) {
  if (!data.settings.lockStages || index === 0) return true;
  const previous = unit.standards[index - 1];
  return previous ? isCleared(data, unit.id, previous.code) : false;
}

// 잠금이 켜져 있으면 스테이지를 모두 끝내야 단원 평가가 열린다.
export function isExamOpen(data: ProgressData, unit: Pick<Unit, "id" | "standards">) {
  if (!data.settings.lockStages) return true;
  return unit.standards.every((standard) => isCleared(data, unit.id, standard.code));
}

// 성취기준별 최근 10번 풀이의 정답률. 힌트로 맞히면 절반만 인정한다. 푼 적이 없으면 null.
export function masteryOf(data: ProgressData, standardCode: string) {
  const recent = data.attempts
    .filter((attempt) => attempt.s === standardCode)
    .slice(-MASTERY_WINDOW);
  if (recent.length === 0) return null;
  const score = recent.reduce(
    (sum, attempt) => sum + (attempt.r === "first" ? 1 : attempt.r === "hint" ? 0.5 : 0),
    0,
  );
  return Math.round((score / recent.length) * 100);
}

// 5문제 중 한 번에 맞힌 수로만 별을 준다(빠르기·반복 횟수와 무관).
// 한 번에 맞힌 비율로만 별을 준다: 100% ★★★, 80% ★★, 60% ★ (5문제면 5·4·3개).
export function starsFor(firstCount: number, total = STAGE_SIZE) {
  const ratio = total > 0 ? firstCount / total : 0;
  if (ratio >= 1) return 3;
  if (ratio >= 0.8) return 2;
  if (ratio >= 0.6) return 1;
  return 0;
}

export const STAGE_SIZES = [3, 5, 10] as const;
export const EXAM_MINUTES = [0, 10, 15, 20] as const;
export type StageDifficulty = "easy" | "mix" | "hard";
const DIFFICULTY_ORDER = ["기초", "기본", "심화"];

// 오답 노트 문항 → 한 번도 안 푼 문항 → 오래전에 푼 문항 순으로 5개를 고르고, 순서는 섞는다.
// 난이도는 성취기준마다 문항이 적어(각 0~4개) 거르지 않고 "먼저 뽑는 순서"로만 쓴다.
// 순서: 오답 노트 → 고른 난이도에 가까운 문항 → 한 번도 안 푼 문항 → 오래전에 푼 문항. 문항이 모자라면 있는 만큼.
export function pickStageQuestions(
  pool: Question[],
  data: ProgressData,
  random: () => number = Math.random,
  count = STAGE_SIZE,
  difficulty: StageDifficulty = "mix",
) {
  const lastSeen = new Map<string, number>();
  for (const attempt of data.attempts) lastSeen.set(attempt.q, attempt.t);
  const review = new Set(data.review);
  const target = difficulty === "easy" ? 0 : difficulty === "hard" ? 2 : -1;
  const distance = (question: Question) =>
    target < 0 ? 0 : Math.abs(DIFFICULTY_ORDER.indexOf(question.difficulty) - target);
  const rank = (question: Question): [number, number, number] => [
    review.has(question.id) ? 0 : 1,
    distance(question),
    lastSeen.get(question.id) ?? 0,
  ];
  const compare = (a: Question, b: Question) => {
    const x = rank(a);
    const y = rank(b);
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
  };
  const picked = shuffle(pool, random).sort(compare).slice(0, count);
  return shuffle(picked, random);
}

function shuffle<T>(items: T[], random: () => number) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// 힌트 몸통에 테마 말투를 입힌다. 몸통이 이미 "…보세요"처럼 권유로 끝나면
// "다시 골라 보세요" 같은 꼬리를 붙이지 않아 같은 말투가 두 번 이어지지 않게 한다.
export function hintMessage(level: Level, hint: { body: string; verb: "골라" | "써" }) {
  const body = hint.body.trim();
  const asksAlready = /(세요|볼까요|봐요)[.!?]?$/.test(body);
  if (level === "el") {
    return asksAlready ? `아쉬워요! ${body}` : `아쉬워요! ${body} 한 번 더 ${hint.verb} 볼까요?`;
  }
  return asksAlready ? body : `${body} 다시 ${hint.verb} 보세요.`;
}

// 처음 틀렸을 때 보여 줄 힌트의 몸통. 말투(앞뒤 문장)는 화면 테마가 붙인다.
// choiceHints: 오답 보기별 힌트(보기 순서와 같은 배열). 있으면 고른 보기만 지우고 그 힌트를 쓴다.
export function hintFor(
  question: Question,
  wrongAnswer: string,
  choiceHints?: string[],
  random: () => number = Math.random,
) {
  if (question.type === "choice" && question.choices) {
    const specific = choiceHints?.[Number(wrongAnswer)]?.trim();
    if (specific) return { body: specific, removed: [wrongAnswer], verb: "골라" as const };
    const others = question.choices
      .map((_, index) => String(index))
      .filter((index) => index !== question.answer && index !== wrongAnswer);
    const extra = others[Math.floor(random() * others.length)];
    return {
      body: "고른 보기는 답이 아니에요. 답이 아닌 보기를 하나 더 지웠어요.",
      removed: extra === undefined ? [wrongAnswer] : [wrongAnswer, extra],
      verb: "골라" as const,
    };
  }
  if (question.type === "short") {
    const answer = question.answer.replace(/\s+/g, "");
    // 답이 문장이거나, 인정 답안이 정답 대신 핵심어만 모아 둔 열린 문항이면 글자 힌트가 오히려 헷갈린다.
    const accepted = question.accepted?.map((item) => item.replace(/\s+/g, "")) ?? [answer];
    const open = answer.length > 6 || !accepted.includes(answer);
    return {
      body: open
        ? "문제에서 묻는 것을 다시 읽고, 배운 내용이나 생활 속 예를 떠올려 보세요."
        : `힌트: 정답은 ${answer.length}글자이고 '${answer[0]}'(으)로 시작해요.`,
      removed: [],
      verb: "써" as const,
    };
  }
  return { body: "", removed: [], verb: "골라" as const };
}
