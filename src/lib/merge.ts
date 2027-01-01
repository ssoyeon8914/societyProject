// 학습 기록 합치기. 앱(sync.ts)과 서버(server/records.ts)가 같이 쓴다. 서버도 읽으므로 "@/..." 가져오기를 쓰지 않는다.
// 순서를 바꾸거나 여러 번 합쳐도 결과가 같아야 한다(설계서 8장).

export const MAX_ATTEMPTS = 3000;
export const MAX_HISTORY = 30;
export const MAX_PROFILES = 8;

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
// [문항 id, 결과(f 한 번에·h 힌트·m 틀림), 시각ms]
export type AttemptRow = [string, string, number];
export type ExamRow = { best: number; last: number; t: number };
export type HistoryRow = { t: number; unitId: string; kind: string; total: number; [key: string]: Json };
export type RecordDoc = {
  v: 1;
  a: AttemptRow[];
  best: Record<string, number>;
  clears: Record<string, number>;
  exams: Record<string, ExamRow>;
  review: string[];
  history: HistoryRow[];
  settings: Record<string, Json>;
  settingsAt: number;
};
export type ProfileRow = { id: string; name: string; updatedAt: number };
export type ProfilesDoc = { v: 1; profiles: ProfileRow[]; deleted: Record<string, number> };

const PROFILE_ID = /^[A-Za-z0-9_-]{2,40}$/;
export const isProfileId = (id: unknown): id is string =>
  typeof id === "string" && PROFILE_ID.test(id) && id !== "guest" && id !== "__proto__";

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : 0);
const isText = (value: unknown, max = 80): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= max;
const less = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

// 속성 순서와 상관없이 내용이 같으면 같은 글자가 되는 JSON(비교용)
export function stable(value: unknown): string {
  return JSON.stringify(value, (_, item) =>
    isObject(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => less(a, b))) : item,
  );
}

// ---------- 모양 고르기: 받은 값에서 쓸 수 있는 것만 남긴다 ----------

const entries = (value: unknown) =>
  isObject(value) ? Object.entries(value).filter(([key]) => isText(key) && key !== "__proto__") : [];
const numbers = (value: unknown) => Object.fromEntries(entries(value).map(([key, item]) => [key, num(item)]));

// 숫자·글자·참거짓으로만 된 얕은 객체
function flat(value: unknown) {
  return Object.fromEntries(
    entries(value).filter(([, item]) => typeof item === "boolean" || isText(item) || Number.isFinite(item)),
  ) as Record<string, Json>;
}

export function cleanRecord(value: unknown): RecordDoc {
  const raw = isObject(value) ? value : {};
  const list = (item: unknown) => (Array.isArray(item) ? item : []);
  return {
    v: 1,
    a: list(raw.a)
      .filter((row) => Array.isArray(row) && isText(row[0]) && ["f", "h", "m"].includes(row[1]) && num(row[2]) > 0)
      .map((row): AttemptRow => [row[0], row[1], row[2]]),
    best: numbers(raw.best),
    clears: numbers(raw.clears),
    exams: Object.fromEntries(
      entries(raw.exams)
        .filter(([, exam]) => isObject(exam))
        .map(([key, item]) => {
          const exam = item as Record<string, unknown>;
          return [key, { best: num(exam.best), last: num(exam.last), t: num(exam.t) }];
        }),
    ),
    review: list(raw.review).filter((id) => isText(id)),
    history: list(raw.history)
      .map(flat)
      .filter((item) => num(item.t) > 0 && isText(item.unitId) && isText(item.kind) && typeof item.total === "number") as HistoryRow[],
    settings: flat(raw.settings),
    settingsAt: num(raw.settingsAt),
  };
}

export function cleanProfiles(value: unknown): ProfilesDoc {
  const raw = isObject(value) ? value : {};
  return {
    v: 1,
    profiles: (Array.isArray(raw.profiles) ? raw.profiles : [])
      .filter((item) => isObject(item) && isProfileId(item.id) && isText(item.name, 20))
      .map((item) => ({ id: item.id, name: item.name, updatedAt: num(item.updatedAt) })),
    deleted: Object.fromEntries(Object.entries(numbers(raw.deleted)).filter(([id]) => isProfileId(id))),
  };
}

// ---------- 합치기 ----------

function mergeMap<T>(a: Record<string, T>, b: Record<string, T>, pick: (x: T, y: T) => T): Record<string, T> {
  const out = new Map(Object.entries(a));
  for (const [key, value] of Object.entries(b)) {
    const mine = out.get(key);
    out.set(key, mine === undefined ? value : pick(mine, value));
  }
  return Object.fromEntries(out);
}

// 시각이 나중인 쪽. 같으면 내용을 비교해 늘 같은 쪽을 고른다.
function later<T>(x: T, y: T, time: (item: T) => number): T {
  const diff = time(x) - time(y);
  if (diff !== 0) return diff > 0 ? x : y;
  return stable(x) >= stable(y) ? x : y;
}

function mergeAttempts(a: AttemptRow[], b: AttemptRow[]) {
  let second = 0;
  const seen = new Set<string>(); // 지금 보는 초에 푼 문항(시각순이라 초가 바뀌면 비운다)
  return [...a, ...b]
    .sort((x, y) => x[2] - y[2] || less(x[0], y[0]) || less(x[1], y[1]))
    .filter(([q, , t]) => {
      // 기록 코드는 시각을 초 단위로 담으므로 같은 문항·같은 초는 같은 풀이로 본다.
      const now = Math.round(t / 1000);
      if (now !== second) seen.clear();
      second = now;
      if (seen.has(q)) return false;
      seen.add(q);
      return true;
    });
}

// 마지막 풀이(힌트로 맞힌 것은 빼고)가 틀림이면 넣고, 한 번에 맞힘이면 뺀다. 그런 풀이가 없으면 있던 대로 둔다.
function mergeReview(attempts: AttemptRow[], a: string[], b: string[]) {
  const last = new Map<string, AttemptRow>();
  for (const row of attempts) if (row[1] !== "h") last.set(row[0], row);
  const ids = new Set([...a, ...b].filter((id) => !last.has(id)));
  for (const [id, row] of last) if (row[1] === "m") ids.add(id);
  return [...ids].sort((x, y) => (last.get(x)?.[2] ?? 0) - (last.get(y)?.[2] ?? 0) || less(x, y));
}

function mergeHistory(a: HistoryRow[], b: HistoryRow[]) {
  const out = new Map<string, HistoryRow>();
  for (const item of [...a, ...b]) {
    const key = `${item.t}|${item.kind}|${item.unitId}`;
    const mine = out.get(key);
    out.set(key, mine ? later(mine, item, () => 0) : item);
  }
  return [...out.entries()]
    .sort(([x, p], [y, q]) => p.t - q.t || less(x, y))
    .map(([, item]) => item)
    .slice(-MAX_HISTORY);
}

export function mergeRecords(a: RecordDoc, b: RecordDoc): RecordDoc {
  const attempts = mergeAttempts(a.a, b.a);
  // 시각이 같으면 설정 내용만 비교한다(기록 전체를 비교하면 합치는 순서에 따라 달라질 수 있다).
  const { settings, settingsAt } = later(
    { settings: a.settings, settingsAt: a.settingsAt },
    { settings: b.settings, settingsAt: b.settingsAt },
    (item) => item.settingsAt,
  );
  return {
    v: 1,
    a: attempts.slice(-MAX_ATTEMPTS),
    best: mergeMap(a.best, b.best, Math.max),
    clears: mergeMap(a.clears, b.clears, Math.max),
    exams: mergeMap(a.exams, b.exams, (x, y) => ({
      ...later({ last: x.last, t: x.t }, { last: y.last, t: y.t }, (exam) => exam.t),
      best: Math.max(x.best, y.best),
    })),
    review: mergeReview(attempts, a.review, b.review),
    history: mergeHistory(a.history, b.history),
    settings,
    settingsAt,
  };
}

// 별명 순서는 a(서버)를 따른다.
export function mergeProfiles(a: ProfilesDoc, b: ProfilesDoc): ProfilesDoc {
  const deleted = mergeMap(a.deleted, b.deleted, Math.max);
  const out = new Map<string, ProfileRow>();
  for (const item of [...a.profiles, ...b.profiles]) {
    const mine = out.get(item.id);
    out.set(item.id, mine ? later(mine, item, (row) => row.updatedAt) : item);
  }
  return { v: 1, profiles: [...out.values()].filter((item) => !Object.hasOwn(deleted, item.id)), deleted };
}
