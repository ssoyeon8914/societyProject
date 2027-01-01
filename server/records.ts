// 학습 기록: 별명 목록(profiles:계정)과 별명마다 기록 하나(record:계정:별명). 합치기 규칙은 앱과 같은 코드를 쓴다.
import { cleanProfiles, cleanRecord, isProfileId, mergeProfiles, mergeRecords, stable, type RecordDoc } from "../src/lib/merge";
import type { Account } from "./accounts";
import { fail, json, parsed, readBody, type Env } from "./util";

const MAX_BODY = 300_000;
const MAX_STORED_PROFILES = 40; // 여러 기기에서 따로 만든 별명이 합쳐질 수 있어 화면의 8개보다 넉넉하게

// 한 계정의 별명 목록과 별명별 기록을 한 JSON으로 묶는다.
// 저장된 기록은 서버가 만든 JSON이므로 다시 풀지 않고 그대로 이어 붙인다(CPU 시간 절약).
export async function recordsJson(env: Env, uid: string, head: Record<string, unknown>) {
  const { profiles, deleted } = cleanProfiles(await parsed(env, `profiles:${uid}`));
  const records = await Promise.all(profiles.map((item) => env.PROGRESS.get(`record:${uid}:${item.id}`)));
  const joined = profiles.map((item, i) => `${JSON.stringify(item.id)}:${records[i] ?? "null"}`).join(",");
  const text = JSON.stringify({ ...head, profiles, deleted });
  return `${text.slice(0, -1)},"records":{${joined}}}`;
}

export async function syncApi(request: Request, env: Env, account: Account, path: string) {
  const { uid, id, admin } = account;
  const profilesKey = `profiles:${uid}`;
  const recordKey = (profileId: string) => `record:${uid}:${profileId}`;

  if (path === "" && request.method === "GET") {
    return json(200, await recordsJson(env, uid, { account: { uid, id, admin } }));
  }

  const profileId = path.match(/^\/records\/([^/]+)$/)?.[1];
  if (path !== "/profiles" && !profileId) return fail(404, "없는 주소예요.");
  if (request.method !== "PUT") return fail(405, "쓸 수 없는 방식이에요.");
  const body = await readBody(request, MAX_BODY);
  if (body instanceof Response) return body;
  // 다른 탭에서 계정을 바꿔 로그인했으면 남의 계정에 기록이 섞이지 않게 막는다.
  if (body.uid !== uid) return fail(409, "로그인한 계정이 바뀌었어요.");
  const saved = cleanProfiles(await parsed(env, profilesKey));

  if (!profileId) {
    const merged = mergeProfiles(saved, cleanProfiles(body));
    if (merged.profiles.length > MAX_STORED_PROFILES) return fail(400, "별명이 너무 많아요.");
    if (stable(merged) !== stable(saved)) await env.PROGRESS.put(profilesKey, JSON.stringify(merged));
    const gone = Object.keys(merged.deleted).filter((item) => !Object.hasOwn(saved.deleted, item));
    await Promise.all(gone.map((item) => env.PROGRESS.delete(recordKey(item))));
    return json(200, merged);
  }

  if (!isProfileId(profileId)) return fail(400, "별명 정보가 맞지 않아요.");
  if (Object.hasOwn(saved.deleted, profileId)) return fail(410, "지운 별명이에요.");
  // 목록에 없는 별명은 저장하지 않는다(보이지 않는 기록이 쌓이지 않게).
  if (!saved.profiles.some((item) => item.id === profileId)) return fail(404, "없는 별명이에요.");
  const before = await env.PROGRESS.get(recordKey(profileId));
  // 저장된 기록은 저장할 때 이미 걸러 둔 것이라 다시 검사하지 않는다(CPU 시간 절약).
  const stored: RecordDoc = before ? JSON.parse(before) : cleanRecord(null);
  const merged = JSON.stringify(mergeRecords(stored, cleanRecord(body.record)));
  if (merged !== before) await env.PROGRESS.put(recordKey(profileId), merged);
  return json(200, merged);
}
