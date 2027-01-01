import { getUnit } from "@/data/curriculum";
import { getQuestionsByUnit } from "@/data/questions";
import type { Question, QuestionType } from "@/lib/types";

const TYPE_ORDER: QuestionType[] = ["choice", "ox", "short"];

export function sortQuestionsForPaper(questions: Question[]) {
  return [...questions].sort((a, b) => {
    const typeDiff = TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type);
    if (typeDiff !== 0) return typeDiff;
    return a.id.localeCompare(b.id, "ko");
  });
}

// 단원 문항(8개)보다 적어야 자동 구성이 "모두 선택"과 달라진다.
export const AUTO_PAPER_COUNT = 6;

// 바로 평가지 문항 수: 최대 10문항, 단원 문항이 적으면 2문항은 남겨 묶음마다 달라지게 한다.
export function quickPaperCount(poolSize: number) {
  return Math.max(1, Math.min(10, poolSize - 2));
}

// 여러 단원 통합 평가지 문항 수: 단원마다 고르게 나눈다.
export const MIXED_PAPER_COUNT = 20;

export function quickPaperQuestionIds(unitIds: string[], set: string) {
  if (unitIds.length === 1) {
    const [unitId] = unitIds;
    return generateBalancedPaper(
      unitId,
      quickPaperCount(getQuestionsByUnit(unitId).length),
      seededRandom(`${unitId}:${set}`),
    ).map((question) => question.id);
  }
  const base = Math.floor(MIXED_PAPER_COUNT / unitIds.length);
  const extra = MIXED_PAPER_COUNT % unitIds.length;
  const picked = unitIds.flatMap((unitId, index) =>
    generateBalancedPaper(
      unitId,
      base + (index < extra ? 1 : 0),
      seededRandom(`${unitId}:${set}`),
    ),
  );
  return sortQuestionsForPaper(picked).map((question) => question.id);
}

export function clampMinutes(text: string, fallback: number) {
  const value = Math.round(Number(text));
  if (!text.trim() || !Number.isFinite(value)) return fallback;
  return Math.min(80, Math.max(5, value));
}

export function generateBalancedPaper(
  unitId: string,
  count = AUTO_PAPER_COUNT,
  random: () => number = Math.random,
) {
  const unit = getUnit(unitId);
  const pool = getQuestionsByUnit(unitId);
  if (!unit || pool.length === 0) return [];

  const selected: Question[] = [];
  const used = new Set<string>();

  for (const standard of unit.standards) {
    const candidates = shuffle(
      pool.filter(
        (question) => question.standardCode === standard.code && !used.has(question.id),
      ),
      random,
    );
    const pick = pickPreferred(candidates, selected);
    if (pick) {
      selected.push(pick);
      used.add(pick.id);
    }
  }

  const remaining = pool.filter((question) => !used.has(question.id));
  const shuffled = shuffle(remaining, random);

  for (const question of shuffled) {
    if (selected.length >= count) break;
    selected.push(question);
    used.add(question.id);
  }

  return sortQuestionsForPaper(selected.slice(0, count));
}

function pickPreferred(candidates: Question[], already: Question[]) {
  if (candidates.length === 0) return undefined;
  const usedTypes = new Set(already.map((question) => question.type));
  const unusedType = candidates.find((question) => !usedTypes.has(question.type));
  return unusedType ?? candidates[0];
}

function shuffle<T>(items: T[], random: () => number = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function distributePoints(questions: Question[]) {
  if (questions.length === 0) return [];
  const weights = questions.map((question) => question.points);
  const totalWeight = weights.reduce((sum, value) => sum + value, 0);
  const raw = weights.map((weight) => (weight / totalWeight) * 100);
  const floored = raw.map((value) => Math.max(1, Math.floor(value)));
  let leftover = 100 - floored.reduce((sum, value) => sum + value, 0);

  const ranked = floored
    .map((value, index) => ({ index, frac: raw[index] - Math.floor(raw[index]) }))
    .sort((a, b) => b.frac - a.frac);

  let cursor = 0;
  while (leftover !== 0 && ranked.length > 0) {
    const target = ranked[cursor % ranked.length].index;
    if (leftover > 0) {
      floored[target] += 1;
      leftover -= 1;
    } else if (floored[target] > 1) {
      floored[target] -= 1;
      leftover += 1;
    }
    cursor += 1;
    if (cursor > 500) break;
  }

  return questions.map((question, index) => ({
    ...question,
    points: floored[index],
  }));
}

export function choiceLabel(index: number) {
  return ["①", "②", "③", "④"][index] ?? String(index + 1);
}

export function formatAnswer(question: Question) {
  if (question.type === "choice" && question.choices) {
    const index = Number(question.answer);
    return `${choiceLabel(index)} ${question.choices[index] ?? ""}`.trim();
  }
  if (question.type === "ox") {
    return question.answer === "O" ? "○ (맞다)" : "✕ (아니다)";
  }
  return question.answer;
}

export function typeLabel(type: QuestionType) {
  if (type === "choice") return "객관식";
  if (type === "ox") return "OX";
  return "단답형";
}

// 같은 seed면 항상 같은 순서가 나오도록 한다(평가지·정답지·새로고침 모두 일치).
export function seededRandom(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

export function withShuffledChoices(
  questions: Question[],
  enabled: boolean,
  seed: string,
) {
  if (!enabled) return questions;
  return questions.map((question) => {
    if (question.type !== "choice" || !question.choices) return question;
    const indexed = question.choices.map((choice, index) => ({ choice, index }));
    const shuffled = shuffle(indexed, seededRandom(`${seed}:${question.id}`));
    const nextAnswer = String(
      shuffled.findIndex((item) => String(item.index) === question.answer),
    );
    return {
      ...question,
      choices: shuffled.map((item) => item.choice),
      answer: nextAnswer,
    };
  });
}

export function domainTone(domain: "지리" | "역사" | "일반사회") {
  if (domain === "지리") return "bg-emerald-50 text-emerald-800 border-emerald-200";
  if (domain === "역사") return "bg-amber-50 text-amber-900 border-amber-200";
  return "bg-sky-50 text-sky-800 border-sky-200";
}

export function gradeTone(grade: 3 | 4 | 5 | 6) {
  if (grade === 3) return "from-teal-700 to-emerald-800";
  if (grade === 4) return "from-sky-700 to-cyan-800";
  if (grade === 5) return "from-amber-700 to-orange-800";
  return "from-violet-700 to-indigo-800";
}
