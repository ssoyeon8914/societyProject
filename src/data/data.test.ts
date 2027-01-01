import { describe, expect, it } from "vitest";
import { UNITS } from "@/data/curriculum";
import { getChoiceHints } from "@/data/hints";
import { QUESTIONS } from "@/data/questions";
import { standardName } from "@/data/standard-names";

describe("문항 데이터", () => {
  it("단원마다 20문항", () => {
    for (const unit of UNITS) {
      expect(QUESTIONS.filter((q) => q.unitId === unit.id), unit.id).toHaveLength(20);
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
