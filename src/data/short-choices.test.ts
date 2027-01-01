import { describe, expect, it } from "vitest";
import { asChoiceQuestion, hasShortChoices } from "@/data/short-choices";
import { QUESTIONS } from "@/data/questions";
import { gradeAnswer } from "@/lib/grading";
import { forStudent, parseProgress } from "@/lib/progress";

const grade3Shorts = QUESTIONS.filter((q) => q.type === "short" && q.unitId.startsWith("g3-"));

describe("3학년 단답 보기 고르기", () => {
  it("3학년 단답은 모두 보기가 있다", () => {
    expect(grade3Shorts.length).toBeGreaterThanOrEqual(20);
    for (const q of grade3Shorts) expect(hasShortChoices(q.id), q.id).toBe(true);
  });

  it("오답 보기는 원래 채점 기준으로도 틀린 답이고, 서로 겹치지 않는다", () => {
    for (const q of grade3Shorts) {
      const choice = asChoiceQuestion(q)!;
      expect(new Set(choice.choices).size, q.id).toBe(4);
      choice.choices!.forEach((text, i) => {
        expect(gradeAnswer(q, text), `${q.id}: ${text}`).toBe(String(i) === choice.answer);
      });
    }
  });

  it("정답 자리가 원래 정답을 가리키고, 발문은 고르시오로 끝나며, 순서는 늘 같다", () => {
    for (const q of grade3Shorts) {
      const a = asChoiceQuestion(q)!;
      expect(a.type).toBe("choice");
      expect(a.choices![Number(a.answer)]).toBe(q.answer);
      expect(a.stem, q.id).toMatch(/고르시오\.$/);
      expect(asChoiceQuestion(q)!.choices).toEqual(a.choices);
    }
  });

  it("설정을 끄거나 다른 학년이면 그대로 낸다", () => {
    const on = parseProgress("");
    const off = { ...on, settings: { ...on.settings, shortChoice: false } };
    expect(forStudent(grade3Shorts[0], on).type).toBe("choice");
    expect(forStudent(grade3Shorts[0], off).type).toBe("short");
    const g4 = QUESTIONS.find((q) => q.type === "short" && q.unitId.startsWith("g4-"))!;
    expect(forStudent(g4, on).type).toBe("short");
  });
});
