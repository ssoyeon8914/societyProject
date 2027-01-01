import { getUnit } from "@/data/curriculum";
import { QUESTIONS } from "@/data/questions";
import type { RecordDoc } from "@/lib/merge";
import { parseProgress, type AttemptResult, type ProgressData } from "@/lib/progress";

// 화면이 쓰는 기록(ProgressData) ↔ 서버와 주고받는 짧은 기록(RecordDoc)

const CODE: Record<AttemptResult, string> = { first: "f", hint: "h", miss: "m" };
const RESULT: Record<string, AttemptResult> = { f: "first", h: "hint", m: "miss" };
const standardOf = new Map(QUESTIONS.map((question) => [question.id, question.standardCode]));

export function toDoc(data: ProgressData): RecordDoc {
  return {
    v: 1,
    a: data.attempts.map((attempt) => [attempt.q, CODE[attempt.r], attempt.t]),
    best: data.best,
    clears: data.clears,
    exams: data.exams,
    review: data.review,
    // 값이 없는 칸은 JSON에서 빠지므로 여기서 미리 빼서 서버 기록과 같은 모양으로 비교한다.
    history: JSON.parse(JSON.stringify(data.history)),
    settings: { ...data.settings },
    settingsAt: data.settingsAt,
  };
}

// 이 앱이 모르는 문항·단원(새 판에서 생긴 것)은 화면에서만 뺀다. 서버 기록에는 그대로 남는다.
export function fromDoc(doc: RecordDoc): ProgressData {
  return parseProgress(
    JSON.stringify({
      ...doc,
      attempts: doc.a
        .filter(([q]) => standardOf.has(q))
        .map(([q, r, t]) => ({ q, s: standardOf.get(q), r: RESULT[r], t })),
      review: doc.review.filter((id) => standardOf.has(id)),
      history: doc.history.filter((item) => getUnit(item.unitId)),
    }),
  );
}
