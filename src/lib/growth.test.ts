import { describe, expect, it } from "vitest";
import { getQuestionsByUnit } from "@/data/questions";
import {
  badgesOf,
  conqueredCount,
  exportCode,
  importCode,
  levelInfo,
  mergeProgress,
  newBadges,
  nextMission,
} from "@/lib/growth";
import { applyAttempt, applyExam, applyStageClear, masteryOf, parseProgress } from "@/lib/progress";

const pool = getQuestionsByUnit("g4-06");

function masteredG406() {
  let d = parseProgress("");
  let t = 1000;
  for (const question of pool) d = applyAttempt(d, question, "first", t++);
  return applyStageClear(d, "g4-06", "4사06-01", 3);
}

describe("레벨·배지", () => {
  it("빈 기록은 Lv.1, 배지 0/12", () => {
    const empty = parseProgress("");
    expect(levelInfo(empty)).toEqual({ level: 1, mastered: 0, toNext: 2, ratio: 0 });
    expect(badgesOf(empty)).toHaveLength(12);
    expect(badgesOf(empty).filter((b) => b.earned)).toHaveLength(0);
  });

  it("숙달 스테이지 2개면 Lv.2, 단원 정복·역사 박사", () => {
    const d = masteredG406();
    expect(levelInfo(d).level).toBe(2);
    expect(badgesOf(d).filter((b) => b.earned).map((b) => b.id).sort()).toEqual(
      ["first-clear", "history", "perfect", "unit-master"].sort(),
    );
    const exam = applyExam(d, "g4-06", 100, [], 9999);
    expect(newBadges(parseProgress(""), exam).map((b) => b.id)).toContain("exam-100");
  });

  it("오답 정복: 틀렸다가 한 번에 맞힌 문제 수", () => {
    let c = parseProgress("");
    c = applyAttempt(c, pool[0], "miss", 1);
    c = applyAttempt(c, pool[0], "first", 2);
    c = applyAttempt(c, pool[1], "first", 3);
    expect(conqueredCount(c)).toBe(1);
  });
});

describe("기록 코드와 합치기", () => {
  it("코드를 왕복해도 숙달도·별·평가가 같다(성취기준별 최근 10번만 담음)", async () => {
    const d = applyExam(masteredG406(), "g4-06", 100, [], 9999);
    const code = await exportCode(d);
    expect(code.startsWith("SAHOE1.")).toBe(true);
    const back = await importCode(code);
    const perStandard = ["4사06-01", "4사06-02"].map((code) => Math.min(10, pool.filter((q) => q.standardCode === code).length));
    expect(back.attempts).toHaveLength(perStandard[0] + perStandard[1]);
    expect(back.best).toEqual(d.best);
    expect(back.exams).toEqual(d.exams);
    expect(masteryOf(back, "4사06-02")).toBe(masteryOf(d, "4사06-02"));
  });

  it("잘못된 코드는 거부한다", async () => {
    await expect(importCode("garbage")).rejects.toThrow();
    await expect(importCode("SAHOE1.zAAAA")).rejects.toThrow();
  });

  it("같은 풀이는 한 번만, 별은 높은 쪽, 마지막이 한 번에 맞힘이면 오답 노트에서 뺀다", () => {
    const empty = parseProgress("");
    const a = applyStageClear(applyAttempt(empty, pool[0], "miss", 5000), "g4-06", "4사06-01", 1);
    let b = applyAttempt(empty, pool[0], "miss", 5000);
    b = applyStageClear(applyAttempt(b, pool[0], "first", 9000), "g4-06", "4사06-01", 2);
    const m = mergeProgress(a, b);
    expect(m.attempts).toHaveLength(2);
    expect(m.best["g4-06|4사06-01"]).toBe(2);
    expect(m.review).toEqual([]);
  });
});

describe("오늘의 탐험", () => {
  const mission = (d: ReturnType<typeof parseProgress>, g: number) => {
    const x = nextMission(d, g)!;
    return `${x.unit.id}:${x.kind}:${x.stage ?? ""}`;
  };
  it("최근 단원의 안 끝낸 스테이지 → 단원 평가 → 다음 단원", () => {
    let d = parseProgress("");
    expect(mission(d, 4)).toBe("g4-05:stage:1");
    d = applyAttempt(d, pool[0], "first", 1);
    expect(mission(d, 4)).toBe("g4-06:stage:1");
    d = applyStageClear(d, "g4-06", "4사06-01", 1);
    d = applyStageClear(d, "g4-06", "4사06-02", 0);
    expect(mission(d, 4)).toBe("g4-06:exam:");
    d = applyExam(d, "g4-06", 60, [], 2);
    expect(mission(d, 4)).toBe("g4-07:stage:1");
    expect(nextMission(d, 9)).toBeNull();
  });
});
