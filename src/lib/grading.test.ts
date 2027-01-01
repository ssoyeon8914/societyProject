import { describe, expect, it } from "vitest";
import { QUESTIONS } from "@/data/questions";
import { gradeAnswer } from "@/lib/grading";

const find = (answer: string) => QUESTIONS.find((question) => question.type === "short" && question.answer === answer)!;

describe("gradeAnswer", () => {
  it("단답은 띄어쓰기와 대소문자를 무시한다", () => {
    expect(gradeAnswer(find("답사"), " 답 사 ")).toBe(true);
  });
  it("인정 답안도 맞게 본다", () => {
    expect(gradeAnswer(find("답사"), "현장 체험")).toBe(true);
  });
  it("빈 답과 틀린 답은 틀리게 본다", () => {
    expect(gradeAnswer(find("답사"), "")).toBe(false);
    expect(gradeAnswer(find("답사"), "견문")).toBe(false);
  });
  it("객관식·OX는 정답 값과 같아야 한다", () => {
    const choice = QUESTIONS.find((question) => question.type === "choice")!;
    expect(gradeAnswer(choice, choice.answer)).toBe(true);
    expect(gradeAnswer(choice, String((Number(choice.answer) + 1) % 4))).toBe(false);
  });
});
