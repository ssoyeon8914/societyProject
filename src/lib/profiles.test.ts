import { beforeEach, describe, expect, it } from "vitest";
import { installMemoryStorage } from "@/test/memory-storage";
import {
  activeProfileId,
  addProfile,
  deleteProfile,
  nameProblem,
  parseRegistry,
  renameProfile,
  switchProfile,
} from "@/lib/profiles";
import { loadProgress, recordAttempt } from "@/lib/progress";

describe("별명 프로필", () => {
  let storage: ReturnType<typeof installMemoryStorage>["localStorage"];
  beforeEach(() => {
    storage = installMemoryStorage().localStorage;
    storage.setItem("sahoe-progress-v1", JSON.stringify({ attempts: [{ q: "g4-06-q01", s: "4사06-01", r: "first", t: 1 }], best: {}, review: [] }));
  });

  it("기존 기록은 게스트 기록으로 그대로 보인다", () => {
    expect(activeProfileId()).toBe("guest");
    expect(loadProgress().attempts).toHaveLength(1);
  });

  it("새 프로필은 빈 기록, 바꾸면 각자 기록", () => {
    const minji = addProfile("  민지   탐험가 ");
    expect(minji.name).toBe("민지 탐험가");
    expect(loadProgress().attempts).toHaveLength(0);
    recordAttempt({ id: "g4-06-q02", standardCode: "4사06-01" }, "miss");
    expect(storage.map.has(`sahoe-progress-v1:${minji.id}`)).toBe(true);
    switchProfile("guest");
    expect(loadProgress().attempts).toHaveLength(1);
  });

  it("별명 검사·이름 바꾸기·지우기", () => {
    expect(nameProblem("  ")).toBe("별명을 적어 주세요.");
    const minji = addProfile("민지");
    expect(nameProblem("민지")).toBe("이미 있는 별명이에요.");
    expect(nameProblem("민지", minji.id)).toBe("");
    renameProfile("guest", "하준");
    expect(parseRegistry(storage.getItem("sahoe-profiles-v1")!).list[0].name).toBe("하준");
    recordAttempt({ id: "g4-06-q03", standardCode: "4사06-01" }, "first");
    expect(deleteProfile(minji.id, ["sahoe-progress-v1", "sahoe-stage-run-v1"])).toBe(true);
    expect(storage.map.has(`sahoe-progress-v1:${minji.id}`)).toBe(false);
    expect(deleteProfile("guest", ["sahoe-progress-v1"])).toBe(false);
    expect(addProfile("가나다라마바사아자차카타").name).toHaveLength(10);
  });
});
