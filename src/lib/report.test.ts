import { describe, expect, it } from "vitest";
import { getQuestionsByUnit } from "@/data/questions";
import { applyAttempt, applyExam, applyHistory, parseProgress } from "@/lib/progress";
import { summarize } from "@/lib/report";

describe("학습 기록 요약", () => {
  it("기록이 없으면 비어 있다", () => {
    const s = summarize(parseProgress(""));
    expect(s).toMatchObject({ lastAt: null, solved: 0, firstRate: null, review: 0, units: [], weak: [], recent: [] });
  });

  it("푼 단원만 모으고, 숙달 70% 미만 성취기준을 약한 곳으로 낸다", () => {
    const [q1, q2] = getQuestionsByUnit("g4-06");
    let d = parseProgress("");
    d = applyAttempt(d, q1, "first", 100);
    d = applyAttempt(d, q2, "miss", 200);
    d = applyExam(d, "g5-01", 80, [], 300);
    d = applyHistory(d, { t: 400, unitId: "g4-06", kind: "stage", stage: 1, first: 1, total: 2 });
    const s = summarize(d);
    expect(s.units.map((item) => item.unit.id)).toEqual(["g4-06", "g5-01"]);
    expect(s.units[1].exam).toBe(80);
    expect(s).toMatchObject({ lastAt: 400, solved: 2, firstRate: 50 });
    expect(s.weak.every((item) => item.mastery < 70)).toBe(true);
    expect(s.recent).toHaveLength(1);
  });
});
