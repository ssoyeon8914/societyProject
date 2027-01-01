import { describe, expect, it } from "vitest";
import { getQuestionsByUnit } from "@/data/questions";
import {
  applyAttempt,
  applyExam,
  applyHistory,
  applyStageClear,
  hintFor,
  hintMessage,
  isCleared,
  isExamOpen,
  isStageOpen,
  masteryOf,
  parseProgress,
  pickStageQuestions,
  resolveLevel,
  starsFor,
} from "@/lib/progress";

const q = (id: string, s = "S") => ({ id, standardCode: s });

describe("성장 기록", () => {
  it("숙달도: 최근 10번, 힌트는 절반", () => {
    let d = parseProgress("");
    expect(masteryOf(d, "S")).toBeNull();
    d = applyAttempt(d, q("a"), "first", 1);
    d = applyAttempt(d, q("b"), "hint", 2);
    d = applyAttempt(d, q("c"), "miss", 3);
    expect(masteryOf(d, "S")).toBe(50);
    for (let i = 0; i < 12; i += 1) d = applyAttempt(d, q(`z${i}`), "first", 10 + i);
    expect(masteryOf(d, "S")).toBe(100);
  });

  it("오답 노트: 두 번 틀리면 넣고, 힌트로 맞히면 그대로, 한 번에 맞히면 뺀다", () => {
    let d = applyAttempt(parseProgress(""), q("c"), "miss", 1);
    expect(d.review).toEqual(["c"]);
    d = applyAttempt(d, q("c"), "hint", 2);
    expect(d.review).toEqual(["c"]);
    d = applyAttempt(d, q("c"), "first", 3);
    expect(d.review).toEqual([]);
  });

  it("별은 한 번에 맞힌 비율로만(5문제면 3·4·5개)", () => {
    expect([0, 1, 2, 3, 4, 5].map((n) => starsFor(n))).toEqual([0, 0, 0, 1, 2, 3]);
    expect([0, 1, 2, 3].map((n) => starsFor(n, 3))).toEqual([0, 0, 1, 3]);
    expect([5, 6, 7, 8, 9, 10].map((n) => starsFor(n, 10))).toEqual([0, 1, 1, 2, 2, 3]);
  });

  it("깨진 저장값과 예전 기록도 읽는다", () => {
    expect(parseProgress("{broken").attempts).toEqual([]);
    const old = parseProgress(JSON.stringify({ attempts: [], best: { "u|A": 1 }, review: [] }));
    expect(old.exams).toEqual({});
    expect(old.settings).toEqual({ lockStages: true, theme: "auto", shortChoice: true, stageSize: 5, difficulty: "mix", examMinutes: 0 });
    expect(parseProgress('{"settings":{"theme":"weird","grade":5,"shortChoice":false,"stageSize":7,"difficulty":"hard"}}').settings).toEqual({
      lockStages: true,
      theme: "auto",
      shortChoice: false,
      stageSize: 5,
      difficulty: "hard",
      examMinutes: 0,
      grade: 5,
    });
  });
});

describe("스테이지 문항 고르기와 힌트", () => {
  const pool = getQuestionsByUnit("g4-06").filter((x) => x.standardCode === "4사06-02");

  it("오답 노트 → 안 푼 문항 → 오래전에 푼 문항 순", () => {
    let d = parseProgress("");
    d = { ...d, review: [pool[7].id], attempts: pool.slice(0, 6).map((x, i) => ({ q: x.id, s: x.standardCode, r: "first" as const, t: 100 + i })) };
    const picked = pickStageQuestions(pool, d);
    expect(picked).toHaveLength(5);
    expect(picked.map((x) => x.id)).toContain(pool[7].id);
    const fresh = new Set(pool.slice(6).map((x) => x.id));
    expect(picked.every((x) => fresh.has(x.id))).toBe(true);
  });

  it("객관식 힌트는 정답을 지우지 않고, 전용 힌트가 있으면 고른 보기만 지운다", () => {
    const choice = pool.find((x) => x.type === "choice")!;
    const wrong = choice.choices!.map((_, i) => String(i)).find((i) => i !== choice.answer)!;
    const generic = hintFor(choice, wrong);
    expect(generic.removed).toHaveLength(2);
    expect(generic.removed).not.toContain(choice.answer);
    const specific = hintFor(choice, wrong, choice.choices!.map((_, i) => `힌트${i}예요.`));
    expect(specific.removed).toEqual([wrong]);
  });

  it("문제 수는 고른 만큼, 문항이 모자라면 있는 만큼", () => {
    const d = parseProgress("");
    expect(pickStageQuestions(pool, d, Math.random, 3)).toHaveLength(3);
    expect(pickStageQuestions(pool, d, Math.random, 10)).toHaveLength(Math.min(10, pool.length));
    const small = pool.slice(0, 4);
    expect(pickStageQuestions(small, d, Math.random, 10)).toHaveLength(4);
  });

  it("난이도 우선: 쉬운 문제 위주는 기초부터, 어려운 문제 위주는 심화부터", () => {
    const d = parseProgress("");
    const level = { 기초: 0, 기본: 1, 심화: 2 } as const;
    const avg = (qs: typeof pool) => qs.reduce((n, x) => n + level[x.difficulty], 0) / qs.length;
    const easy = pickStageQuestions(pool, d, Math.random, 3, "easy");
    const hard = pickStageQuestions(pool, d, Math.random, 3, "hard");
    const basics = pool.filter((x) => x.difficulty === "기초").length;
    expect(easy.filter((x) => x.difficulty === "기초")).toHaveLength(Math.min(3, basics));
    expect(avg(easy)).toBeLessThan(avg(hard));
  });

  it("단답 힌트: 정답이 분명하면 글자 힌트", () => {
    const short = getQuestionsByUnit("g4-06").find((x) => x.type === "short" && x.answer === "답사")!;
    expect(hintFor(short, "견문").body).toMatch(/2글자이고 '답'/);
  });

  it("힌트가 이미 권유로 끝나면 꼬리 문장을 붙이지 않는다", () => {
    const ask = { body: "다시 살펴보세요.", verb: "골라" as const };
    const plain = { body: "고른 보기는 답이 아니에요.", verb: "골라" as const };
    expect(hintMessage("hs", ask)).toBe("다시 살펴보세요.");
    expect(hintMessage("el", ask)).toBe("아쉬워요! 다시 살펴보세요.");
    expect(hintMessage("hs", plain)).toBe("고른 보기는 답이 아니에요. 다시 골라 보세요.");
    expect(hintMessage("el", plain)).toBe("아쉬워요! 고른 보기는 답이 아니에요. 한 번 더 골라 볼까요?");
  });
});

describe("단원 평가·잠금·테마", () => {
  it("단원 평가: 오답 노트 반영, 최고 점수 유지", () => {
    let e = { ...parseProgress(""), review: ["w1"] };
    e = applyExam(e, "g4-06", 70, [
      { question: q("w1", "T"), correct: true },
      { question: q("w2", "T"), correct: false },
    ], 50);
    expect(e.review).toEqual(["w2"]);
    expect(e.exams["g4-06"]).toEqual({ best: 70, last: 70, t: 50 });
    e = applyExam(e, "g4-06", 40, [], 60);
    expect(e.exams["g4-06"]).toEqual({ best: 70, last: 40, t: 60 });
  });

  it("잠금: 앞 스테이지를 끝내면(별 0개여도) 다음이 열린다", () => {
    const unit = { id: "u", standards: [{ code: "A", text: "" }, { code: "B", text: "" }] };
    let d = parseProgress("");
    expect([0, 1].map((i) => isStageOpen(d, unit, i))).toEqual([true, false]);
    expect(isExamOpen(d, unit)).toBe(false);
    d = applyStageClear(d, "u", "A", 0);
    expect(isStageOpen(d, unit, 1)).toBe(true);
    d = applyStageClear(d, "u", "B", 2);
    d = applyStageClear(d, "u", "B", 1);
    expect(d.best["u|B"]).toBe(2);
    expect(isExamOpen(d, unit)).toBe(true);
    const base = parseProgress("");
    const off = { ...base, settings: { ...base.settings, lockStages: false } };
    expect(isExamOpen(off, unit)).toBe(true);
    expect(isCleared(parseProgress(JSON.stringify({ best: { "u|A": 1 } })), "u", "A")).toBe(true);
  });

  it("테마: 자동은 학년으로, 고르면 그대로", () => {
    const d = parseProgress("");
    expect(resolveLevel(d, 4)).toBe("el");
    expect(resolveLevel(d, 8)).toBe("hs");
    expect(resolveLevel({ ...d, settings: { ...d.settings, theme: "hs" } }, 3)).toBe("hs");
  });
});

describe("최근 기록과 제한 시간", () => {
  it("최근 기록은 30개까지만 남기고, 잘못된 항목은 버린다", () => {
    let d = parseProgress("");
    for (let i = 0; i < 35; i += 1) d = applyHistory(d, { t: i, unitId: "g4-05", kind: "stage", total: 5 });
    expect(d.history).toHaveLength(30);
    expect(d.history[0].t).toBe(5);
    const back = parseProgress(JSON.stringify({ history: [...d.history, null, { t: "x" }] }));
    expect(back.history).toHaveLength(30);
  });

  it("단원 평가 제한 시간은 정해진 값만 받는다", () => {
    expect(parseProgress(JSON.stringify({ settings: { examMinutes: 15 } })).settings.examMinutes).toBe(15);
    expect(parseProgress(JSON.stringify({ settings: { examMinutes: 7 } })).settings.examMinutes).toBe(0);
  });
});
