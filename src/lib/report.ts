import { getUnit, UNITS } from "@/data/curriculum";
import { QUESTIONS } from "@/data/questions";
import { standardName } from "@/data/standard-names";
import { unitStars } from "@/lib/growth";
import { MASTERED_PERCENT, masteryOf, type HistoryItem, type ProgressData } from "@/lib/progress";
import type { Unit } from "@/lib/types";

// 학습 기록 요약: 학생의 나의 성장 화면과 선생님(관리자)의 기록 보기가 함께 쓴다.

const unitOfQuestion = new Map(QUESTIONS.map((question) => [question.id, question.unitId]));

// 단원 숙달도: 성취기준 숙달도의 평균(아직 안 푼 성취기준은 0으로 본다).
export function unitAverage(progress: ProgressData, unit: Unit) {
  const values = unit.standards.map((standard) => masteryOf(progress, standard.code) ?? 0);
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

export function historyWhat(item: HistoryItem) {
  return item.kind === "exam" ? "단원 평가" : item.kind === "review" ? "틀린 문제 다시 풀기" : `스테이지 ${item.stage}`;
}

export function historyResult(item: HistoryItem) {
  return item.kind === "exam" ? `${item.score}점 (${item.correct}/${item.total})` : `한 번에 ${item.first}/${item.total}`;
}

export function historyUnitLabel(unitId: string) {
  const unit = getUnit(unitId);
  return unit ? `${unit.grade}학년 ${unit.number}단원` : unitId;
}

export type LearnerSummary = {
  lastAt: number | null;
  solved: number;
  firstRate: number | null;
  review: number;
  units: { unit: Unit; mastery: number; stars: number; exam: number | null }[];
  weak: { unit: Unit; code: string; name: string; mastery: number }[];
  recent: HistoryItem[];
};

// 푼 적이 있는 단원(문제를 풀었거나 단원 평가를 본 단원)만 교육과정 순서로 모은다.
export function summarize(progress: ProgressData): LearnerSummary {
  const touched = new Set<string>(Object.keys(progress.exams));
  for (const attempt of progress.attempts) {
    const unitId = unitOfQuestion.get(attempt.q);
    if (unitId) touched.add(unitId);
  }
  const units = UNITS.filter((unit) => touched.has(unit.id));
  const tried = new Set(progress.attempts.map((attempt) => attempt.s));
  const weak = units
    .flatMap((unit) =>
      unit.standards
        .filter((standard) => tried.has(standard.code))
        .map((standard) => ({
          unit,
          code: standard.code,
          name: standardName(standard.code),
          mastery: masteryOf(progress, standard.code) ?? 0,
        })),
    )
    .filter((item) => item.mastery < MASTERED_PERCENT)
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, 5);
  const times = [
    ...progress.attempts.map((attempt) => attempt.t),
    ...progress.history.map((item) => item.t),
    ...Object.values(progress.exams).map((exam) => exam.t),
  ];
  const solved = progress.attempts.length;
  return {
    lastAt: times.length ? Math.max(...times) : null,
    solved,
    firstRate: solved ? Math.round((progress.attempts.filter((attempt) => attempt.r === "first").length / solved) * 100) : null,
    review: progress.review.length,
    units: units.map((unit) => ({
      unit,
      mastery: unitAverage(progress, unit),
      stars: unitStars(progress, unit),
      exam: progress.exams[unit.id]?.best ?? null,
    })),
    weak,
    recent: [...progress.history].reverse().slice(0, 5),
  };
}
