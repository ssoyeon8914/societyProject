import { UNITS } from "@/data/curriculum";
import { QUESTIONS } from "@/data/questions";
import {
  isCleared,
  MASTERED_PERCENT,
  masteryOf,
  parseProgress,
  stageKey,
  type AttemptResult,
  type ProgressData,
} from "@/lib/progress";
import type { Domain, Unit } from "@/lib/types";

// 레벨·배지는 숙달과 성취로만 얻는다(빠르기·반복 횟수·순위는 쓰지 않는다).

export const STAGES_PER_LEVEL = 2;

export function isMastered(data: ProgressData, standardCode: string) {
  return (masteryOf(data, standardCode) ?? 0) >= MASTERED_PERCENT;
}

export function unitMastered(data: ProgressData, unit: Unit) {
  return unit.standards.every((standard) => isMastered(data, standard.code));
}

export function unitStars(data: ProgressData, unit: Unit) {
  return unit.standards.reduce(
    (sum, standard) => sum + (data.best[stageKey(unit.id, standard.code)] ?? 0),
    0,
  );
}

// 숙달한 스테이지(성취기준) 2개마다 한 레벨씩 오른다.
export function levelInfo(data: ProgressData) {
  const mastered = UNITS.flatMap((unit) => unit.standards).filter((standard) =>
    isMastered(data, standard.code),
  ).length;
  const level = 1 + Math.floor(mastered / STAGES_PER_LEVEL);
  const toNext = STAGES_PER_LEVEL - (mastered % STAGES_PER_LEVEL);
  return { level, mastered, toNext, ratio: (mastered % STAGES_PER_LEVEL) / STAGES_PER_LEVEL };
}

// 틀렸다가 나중에 한 번에 맞힌 문제 수(오답 노트에서 빠진 문제)
export function conqueredCount(data: ProgressData) {
  const missed = new Set<string>();
  const conquered = new Set<string>();
  for (const attempt of data.attempts) {
    if (attempt.r === "miss") missed.add(attempt.q);
    else if (attempt.r === "first" && missed.has(attempt.q)) conquered.add(attempt.q);
  }
  return conquered.size;
}

export type Badge = { id: string; icon: string; name: string; rule: string; earned: boolean };

export function badgesOf(data: ProgressData): Badge[] {
  const stars = UNITS.reduce((sum, unit) => sum + unitStars(data, unit), 0);
  const clears = Object.values(data.clears).some((count) => count > 0);
  const perfect = Object.values(data.best).some((value) => value >= 3);
  const exams = Object.values(data.exams);
  const masteredUnits = UNITS.filter((unit) => unitMastered(data, unit));
  const domain = (name: Domain) => masteredUnits.some((unit) => unit.domain === name);
  const list: Omit<Badge, "earned">[] = [
    { id: "first-clear", icon: "👣", name: "첫 걸음", rule: "스테이지를 처음 끝까지 풀기" },
    { id: "perfect", icon: "🌟", name: "완벽한 스테이지", rule: "스테이지에서 별 3개 받기" },
    { id: "stars-10", icon: "⭐", name: "별 수집가", rule: "별 10개 모으기" },
    { id: "stars-30", icon: "✨", name: "별 부자", rule: "별 30개 모으기" },
    { id: "unit-master", icon: "🏅", name: "단원 정복", rule: "한 단원의 스테이지를 모두 숙달(70% 이상)" },
    { id: "geo", icon: "🗺️", name: "지리 박사", rule: "지리 단원 하나를 모두 숙달" },
    { id: "history", icon: "🏛️", name: "역사 박사", rule: "역사 단원 하나를 모두 숙달" },
    { id: "civics", icon: "⚖️", name: "사회 박사", rule: "일반사회 단원 하나를 모두 숙달" },
    { id: "first-exam", icon: "📝", name: "첫 단원 평가", rule: "단원 평가를 처음 보기" },
    { id: "exam-90", icon: "🏆", name: "평가 90점", rule: "단원 평가에서 90점 이상" },
    { id: "exam-100", icon: "💯", name: "만점", rule: "단원 평가에서 100점" },
    { id: "conquer-10", icon: "🔁", name: "오답 정복", rule: "틀린 문제 10개를 다시 한 번에 맞히기" },
  ];
  const earned: Record<string, boolean> = {
    "first-clear": clears,
    perfect,
    "stars-10": stars >= 10,
    "stars-30": stars >= 30,
    "unit-master": masteredUnits.length > 0,
    geo: domain("지리"),
    history: domain("역사"),
    civics: domain("일반사회"),
    "first-exam": exams.length > 0,
    "exam-90": exams.some((exam) => exam.best >= 90),
    "exam-100": exams.some((exam) => exam.best >= 100),
    "conquer-10": conqueredCount(data) >= 10,
  };
  return list.map((badge) => ({ ...badge, earned: earned[badge.id] ?? false }));
}

export function earnedBadgeIds(data: ProgressData) {
  return badgesOf(data).filter((badge) => badge.earned).map((badge) => badge.id);
}

export function newBadges(before: ProgressData, after: ProgressData) {
  const had = new Set(badgesOf(before).filter((badge) => badge.earned).map((badge) => badge.id));
  return badgesOf(after).filter((badge) => badge.earned && !had.has(badge.id));
}

// ---------- 기록 코드: 다른 기기로 옮기기 ----------

const CODE_PREFIX = "SAHOE1.";
const RESULT_CODE: Record<AttemptResult, string> = { first: "f", hint: "h", miss: "m" };
const CODE_RESULT: Record<string, AttemptResult> = { f: "first", h: "hint", m: "miss" };
const questionStandard = new Map(QUESTIONS.map((question) => [question.id, question.standardCode]));

// 숙달도 계산에 필요한 만큼(성취기준별 최근 10번)만 담아 코드를 짧게 한다.
function compact(data: ProgressData) {
  const recent: ProgressData["attempts"] = [];
  const bucket = new Map<string, number>();
  for (let i = data.attempts.length - 1; i >= 0; i -= 1) {
    const attempt = data.attempts[i];
    const count = bucket.get(attempt.s) ?? 0;
    if (count >= 10) continue;
    bucket.set(attempt.s, count + 1);
    recent.unshift(attempt);
  }
  return {
    a: recent.map((attempt) => [attempt.q, RESULT_CODE[attempt.r], Math.round(attempt.t / 1000)]),
    b: data.best,
    c: data.clears,
    e: data.exams,
    r: data.review,
  };
}

function expand(raw: unknown): ProgressData {
  const value = raw as ReturnType<typeof compact>;
  if (!value || !Array.isArray(value.a)) throw new Error("bad code");
  const attempts = value.a
    .filter((item) => questionStandard.has(String(item[0])) && CODE_RESULT[String(item[1])])
    .map((item) => ({
      q: String(item[0]),
      s: questionStandard.get(String(item[0])) ?? "",
      r: CODE_RESULT[String(item[1])],
      t: Number(item[2]) * 1000,
    }));
  return parseProgress(
    JSON.stringify({ attempts, best: value.b, review: value.r, exams: value.e, clears: value.c }),
  );
}

function toBase64Url(bytes: Uint8Array) {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(text: string) {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const buffer = await new Response(
    new Blob([bytes as BlobPart]).stream().pipeThrough(stream),
  ).arrayBuffer();
  return new Uint8Array(buffer);
}

// 압축을 지원하는 브라우저는 gzip으로 줄이고(z), 아니면 그대로(p) 담는다.
export async function exportCode(data: ProgressData) {
  const bytes = new TextEncoder().encode(JSON.stringify(compact(data)));
  if (typeof CompressionStream !== "undefined") {
    return `${CODE_PREFIX}z${toBase64Url(await pipe(bytes, new CompressionStream("gzip")))}`;
  }
  return `${CODE_PREFIX}p${toBase64Url(bytes)}`;
}

export async function importCode(code: string): Promise<ProgressData> {
  const text = code.replace(/\s+/g, "");
  if (!text.startsWith(CODE_PREFIX)) throw new Error("bad code");
  const mode = text[CODE_PREFIX.length];
  let bytes = fromBase64Url(text.slice(CODE_PREFIX.length + 1));
  if (mode === "z") bytes = await pipe(bytes, new DecompressionStream("gzip"));
  else if (mode !== "p") throw new Error("bad code");
  return expand(JSON.parse(new TextDecoder().decode(bytes)));
}

// 두 기기의 기록을 합친다. 같은 풀이는 한 번만, 별·평가는 높은 쪽, 설정은 이 기기 것을 따른다.
export function mergeProgress(here: ProgressData, other: ProgressData): ProgressData {
  const seen = new Set<string>();
  const attempts = [...here.attempts, ...other.attempts]
    .sort((a, b) => a.t - b.t)
    .filter((attempt) => {
      const key = `${attempt.q}|${Math.round(attempt.t / 1000)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  const maxMerge = (a: Record<string, number>, b: Record<string, number>) => {
    const out = { ...a };
    for (const [key, value] of Object.entries(b)) out[key] = Math.max(out[key] ?? 0, value);
    return out;
  };
  const exams = { ...here.exams };
  for (const [unitId, exam] of Object.entries(other.exams)) {
    const mine = exams[unitId];
    exams[unitId] = mine
      ? { best: Math.max(mine.best, exam.best), last: mine.t >= exam.t ? mine.last : exam.last, t: Math.max(mine.t, exam.t) }
      : exam;
  }
  // 오답 노트는 합친 뒤 마지막 풀이가 "한 번에 맞힘"인 문제를 뺀다.
  const latest = new Map<string, AttemptResult>();
  for (const attempt of attempts) latest.set(attempt.q, attempt.r);
  const review = [...new Set([...here.review, ...other.review])].filter(
    (id) => latest.get(id) !== "first",
  );
  return {
    ...here,
    attempts,
    best: maxMerge(here.best, other.best),
    clears: maxMerge(here.clears, other.clears),
    exams,
    review,
  };
}

// ---------- 오늘의 탐험: 지금 할 곳 하나를 고른다 ----------

export type Mission = { unit: Unit; kind: "stage" | "exam"; stage?: number };

const unitOfQuestion = new Map(QUESTIONS.map((question) => [question.id, question.unitId]));

// 최근에 푼 단원부터: 아직 안 끝낸 첫 스테이지 → 단원 평가 → 다음 단원 순서.
export function nextMission(data: ProgressData, grade: number): Mission | null {
  const units = UNITS.filter((unit) => unit.grade === grade);
  if (units.length === 0) return null;
  let recent = -1;
  for (let i = data.attempts.length - 1; i >= 0 && recent < 0; i -= 1) {
    const unitId = unitOfQuestion.get(data.attempts[i].q);
    recent = units.findIndex((unit) => unit.id === unitId);
  }
  const start = Math.max(0, recent);
  const ordered = [...units.slice(start), ...units.slice(0, start)];
  for (const unit of ordered) {
    const index = unit.standards.findIndex((standard) => !isCleared(data, unit.id, standard.code));
    if (index >= 0) return { unit, kind: "stage", stage: index + 1 };
    if (!data.exams[unit.id]) return { unit, kind: "exam" };
  }
  return { unit: ordered[0], kind: "stage", stage: 1 };
}
