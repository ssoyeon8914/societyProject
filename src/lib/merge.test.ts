import { describe, expect, it } from "vitest";
import {
  cleanProfiles, cleanRecord, MAX_ATTEMPTS, mergeProfiles, mergeRecords, stable, type AttemptRow, type RecordDoc,
} from "@/lib/merge";

const doc = (patch: Partial<RecordDoc>): RecordDoc => ({ ...cleanRecord(null), ...patch });

// 값이 조금씩 다른 기록을 만든다(같은 seed면 늘 같은 값).
function sample(seed: number): RecordDoc {
  let x = seed;
  const next = (n: number) => (x = (x * 1103515245 + 12345) % 2147483648) % n;
  const a = Array.from({ length: 40 }, (): AttemptRow => [`q${next(8)}`, "fhm"[next(3)], 1000 * (1 + next(30)) + next(3)]);
  return doc({
    a,
    best: { [`u|${next(3)}`]: next(4) },
    clears: { [`u|${next(3)}`]: next(4) },
    exams: { u: { best: next(100), last: next(100), t: 1 + next(3) } },
    review: [`q${next(8)}`, `old${next(3)}`],
    history: [{ t: 1 + next(3), kind: "stage", unitId: "u", total: next(5) }],
    settings: { grade: 3 + next(4) },
    settingsAt: next(3),
  });
}

describe("기록 합치기", () => {
  it("순서를 바꾸거나 묶는 차례를 바꾸거나 여러 번 합쳐도 결과가 같다", () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const [a, b, c] = [sample(seed), sample(seed + 1000), sample(seed + 2000)];
      const ab = mergeRecords(a, b);
      expect(stable(mergeRecords(b, a))).toBe(stable(ab));
      expect(stable(mergeRecords(ab, b))).toBe(stable(ab));
      expect(stable(mergeRecords(ab, c))).toBe(stable(mergeRecords(a, mergeRecords(b, c))));
    }
  });

  it("한쪽에서 해결한 오답은 나중에 힌트로 맞혀도 되살아나지 않는다", () => {
    const old = doc({ a: [["q1", "m", 1000]], review: ["q1"] });
    const solved = doc({ a: [["q1", "m", 1000], ["q1", "f", 5000], ["q1", "h", 9000]], review: [] });
    expect(mergeRecords(old, solved).review).toEqual([]);
  });

  it("풀이가 남아 있지 않은 오답 노트는 그대로 두고, 풀이는 최근 것만 남긴다", () => {
    const many = Array.from({ length: MAX_ATTEMPTS + 5 }, (_, i): AttemptRow => [`q${i}`, "f", (i + 1) * 1000]);
    const merged = mergeRecords(doc({ a: many }), doc({ review: ["old"] }));
    expect(merged.a).toHaveLength(MAX_ATTEMPTS);
    expect(merged.a.at(-1)?.[0]).toBe(`q${MAX_ATTEMPTS + 4}`);
    expect(merged.review).toEqual(["old"]);
  });

  it("지운 별명은 되살아나지 않고, 이름은 나중에 바꾼 쪽을 따른다", () => {
    const a = cleanProfiles({ profiles: [{ id: "p1", name: "별", updatedAt: 1 }, { id: "p2", name: "달", updatedAt: 1 }] });
    const b = cleanProfiles({ profiles: [{ id: "p1", name: "해", updatedAt: 2 }], deleted: { p2: 5 } });
    expect(mergeProfiles(a, b).profiles).toEqual([{ id: "p1", name: "해", updatedAt: 2 }]);
    expect(stable(mergeProfiles(a, b))).toBe(stable(mergeProfiles(b, a)));
  });

  it("이상한 값은 버린다", () => {
    const odd = JSON.parse('{"a":[["q","x",1],["q","f","1"],null,["q1","f",5]],"best":{"__proto__":{"x":1},"k":"3"},"exams":{"u":null},"review":[1,"q"],"history":[{"t":1}],"settings":{"deep":{"a":1},"grade":4}}');
    expect(cleanRecord(odd)).toMatchObject({ a: [["q1", "f", 5]], best: { k: 0 }, exams: {}, review: ["q"], history: [], settings: { grade: 4 } });
    expect(cleanRecord("x")).toEqual(cleanRecord(null));
    expect(cleanProfiles({ profiles: [{ id: "guest", name: "a" }, { id: "a:b", name: "a" }, { id: "ok", name: "" }] }).profiles).toEqual([]);
  });
});
