import { describe, expect, it } from "vitest";
import { UNITS } from "@/data/curriculum";
import { getChoiceHints } from "@/data/hints";
import { QUESTIONS } from "@/data/questions";
import { standardName } from "@/data/standard-names";

describe("문항 데이터", () => {
  it("단원마다 20문항 이상, 성취기준마다 12문항 이상, 난이도마다 3문항 이상", () => {
    for (const unit of UNITS) {
      expect(QUESTIONS.filter((q) => q.unitId === unit.id).length, unit.id).toBeGreaterThanOrEqual(20);
      for (const standard of unit.standards) {
        const mine = QUESTIONS.filter((q) => q.unitId === unit.id && q.standardCode === standard.code);
        expect(mine.length, standard.code).toBeGreaterThanOrEqual(12);
        for (const level of ["기초", "기본", "심화"]) {
          expect(mine.filter((q) => q.difficulty === level).length, `${standard.code} ${level}`).toBeGreaterThanOrEqual(3);
        }
      }
    }
  });

  it("id·발문은 겹치지 않는다", () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    expect(new Set(QUESTIONS.map((q) => q.stem)).size).toBe(QUESTIONS.length);
  });

  it("성취기준·정답·해설이 올바르다", () => {
    for (const q of QUESTIONS) {
      const unit = UNITS.find((u) => u.id === q.unitId);
      expect(unit?.standards.some((s) => s.code === q.standardCode), q.id).toBe(true);
      expect(q.explanation.trim(), q.id).not.toBe("");
      if (q.type === "choice") {
        expect(Number(q.answer), q.id).toBeLessThan(q.choices!.length);
        expect(new Set(q.choices).size, q.id).toBe(q.choices!.length);
      }
      if (q.type === "ox") expect(["O", "X"], q.id).toContain(q.answer);
      if (q.type === "short") expect(q.answer.trim(), q.id).not.toBe("");
    }
  });
});

describe("오답 보기별 힌트", () => {
  it("모든 객관식에 보기 순서대로 있고, 정답 자리만 비어 있다", () => {
    for (const q of QUESTIONS.filter((x) => x.type === "choice")) {
      const hints = getChoiceHints(q.id);
      expect(hints, q.id).toBeDefined();
      expect(hints!.length, q.id).toBe(q.choices!.length);
      hints!.forEach((text, i) => expect(text === "", `${q.id}[${i}]`).toBe(String(i) === q.answer));
    }
  });
});

describe("학생용 성취기준 이름", () => {
  it("49개 모두 있고 겹치지 않는다", () => {
    const standards = UNITS.flatMap((u) => u.standards);
    expect(standards).toHaveLength(49);
    for (const s of standards) expect(standardName(s.code), s.code).not.toBe(s.code);
    expect(new Set(standards.map((s) => standardName(s.code))).size).toBe(standards.length);
  });
});

describe("문항 그림", () => {
  it("그림을 붙인 문항이 모두 있다", async () => {
    const { figureOf } = await import("@/data/figures");
    const ids = [
      "g4-05-q01", "g4-05-q17", "g4-05-q14", "g4-05-q11", "g4-05-q21", "g4-05-q23",
      "g5-02-q10", "g6-09-q02", "g6-09-q11", "g6-12-q11",
    ];
    for (const id of ids) {
      expect(QUESTIONS.some((q) => q.id === id), id).toBe(true);
      expect(figureOf(id), id).toBeDefined();
    }
  });
});
