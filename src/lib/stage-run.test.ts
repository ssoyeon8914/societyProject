import { beforeEach, describe, expect, it } from "vitest";
import { installMemoryStorage } from "@/test/memory-storage";
import { clearRun, loadRun, runKey, runProgress, saveRun } from "@/lib/stage-run";

describe("이어 풀기 저장", () => {
  beforeEach(() => installMemoryStorage());

  it("스테이지마다 구분하고, 하루 지나면 버리고, 지우면 사라진다", () => {
    expect(runKey("g4-06", 2)).toBe("g4-06|s2");
    expect(runKey("g4-06", undefined, ["a", "b"])).toBe("g4-06|ra,b");
    const now = Date.now();
    const run = {
      key: "g4-06|s2", unitId: "g4-06", stage: 2, qids: ["x", "y"],
      states: [{ result: "first" }, { result: null }], index: 1,
      startMastery: null, beforeBadges: [], savedAt: now,
    };
    saveRun(run);
    expect(loadRun("g4-06|s2", now)?.index).toBe(1);
    expect(loadRun("g4-06|s1", now)).toBeNull();
    expect(loadRun("g4-06|s2", now + 25 * 3600 * 1000)).toBeNull();
    expect(runProgress(run)).toEqual({ done: 1, total: 2 });
    clearRun();
    expect(loadRun("g4-06|s2", now)).toBeNull();
  });
});

describe("단원 평가 이어 풀기 저장", () => {
  beforeEach(() => installMemoryStorage());

  it("단원마다 따로, 하루 지나면 버리고, 지우면 사라진다", async () => {
    const { saveExamRun, loadExamRun, clearExamRun } = await import("@/lib/stage-run");
    const now = Date.now();
    saveExamRun({ unitId: "g4-06", qids: ["a", "b"], answers: { a: "1" }, savedAt: now });
    saveExamRun({ unitId: "g4-07", qids: ["c"], answers: { c: "O" }, savedAt: now });
    expect(loadExamRun("g4-06", now)?.answers).toEqual({ a: "1" });
    expect(loadExamRun("g4-07", now)?.qids).toEqual(["c"]);
    expect(loadExamRun("g4-06", now + 25 * 3600 * 1000)).toBeNull();
    clearExamRun("g4-06");
    expect(loadExamRun("g4-06", now)).toBeNull();
    expect(loadExamRun("g4-07", now)).not.toBeNull();
  });
});
