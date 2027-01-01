// 계정: 관리자는 Secret USERS({"아이디":"해시"})에만, 일반 계정은 KV account:아이디에 둔다.
import { recordsJson } from "./records";
import { fail, hashPassword, json, parsed, randomText, readBody, type Env } from "./util";

const ID_RULE = /^[a-z0-9._-]{3,32}$/;
const RESERVED = new Set(["admin", "root", "system", "test", "guest"]);
const MAX_ACCOUNTS = 30;
const NOTE_MAX = 30;

export type Account = { uid: string; id: string; hash: string; admin: boolean };
type Stored = { uid: string; id: string; hash: string; note: string; createdAt: string; resetAt: string | null };

function admins(env: Env): Map<string, string> {
  try {
    const users = JSON.parse(env.USERS);
    return new Map(Object.entries(users).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
  } catch {
    return new Map();
  }
}

export async function findAccount(env: Env, id: string): Promise<Account | null> {
  if (!ID_RULE.test(id)) return null;
  const hash = admins(env).get(id);
  if (hash) return { uid: `admin-${id}`, id, hash, admin: true };
  const stored = (await parsed(env, `account:${id}`)) as Stored | null;
  return stored ? { uid: stored.uid, id, hash: stored.hash, admin: false } : null;
}

// 최근 로그인은 계정 정보와 따로 쓴다. 함께 쓰면 재발급·삭제 직후 늦게 읽은 예전 정보를 되살릴 수 있다.
export async function noteLogin(env: Env, uid: string) {
  const t = new Date().toISOString();
  await env.PROGRESS.put(`seen:${uid}`, t, { metadata: { t } });
}

async function list(env: Env, prefix: string) {
  const out: { name: string; metadata: Record<string, string> }[] = [];
  let cursor: string | undefined;
  do {
    const page = await env.PROGRESS.list({ prefix, cursor });
    for (const key of page.keys) {
      out.push({ name: key.name.slice(prefix.length), metadata: (key.metadata ?? {}) as Record<string, string> });
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return out;
}

// metadata에는 해시를 빼고 넣는다. 한글은 그대로 넣을 수 없어 %로 바꾼다.
function save(env: Env, account: Stored) {
  const { uid, note, createdAt } = account;
  return env.PROGRESS.put(`account:${account.id}`, JSON.stringify(account), {
    metadata: { uid, note: encodeURIComponent(note), createdAt },
  });
}

async function listUsers(env: Env) {
  const [accounts, seen] = await Promise.all([list(env, "account:"), list(env, "seen:")]);
  const lastLogin = new Map(seen.map((item) => [item.name, item.metadata.t]));
  return [
    ...[...admins(env).keys()].map((id) => ({
      id, admin: true, note: "", createdAt: null, lastLogin: lastLogin.get(`admin-${id}`) ?? null,
    })),
    ...accounts.map(({ name, metadata }) => ({
      id: name,
      admin: false,
      note: decodeURIComponent(metadata.note ?? ""),
      createdAt: metadata.createdAt ?? null,
      lastLogin: lastLogin.get(metadata.uid) ?? null,
    })),
  ];
}

// 관리자가 보는 한 계정의 학습 기록(읽기 전용). 관리자 확인은 api.ts에서 끝났다.
export async function userRecordsApi(request: Request, env: Env) {
  if (request.method !== "GET") return fail(405, "쓸 수 없는 방식이에요.");
  const id = (new URL(request.url).searchParams.get("id") ?? "").trim().toLowerCase();
  const account = await findAccount(env, id);
  if (!account) return fail(404, "없는 아이디예요.");
  return json(200, await recordsJson(env, account.uid, { id }));
}

// 관리자 확인은 api.ts에서 끝났다.
export async function usersApi(request: Request, env: Env) {
  if (request.method === "GET") return json(200, { users: await listUsers(env) });
  if (request.method !== "POST") return fail(405, "쓸 수 없는 방식이에요.");
  const body = await readBody(request, 2000);
  if (body instanceof Response) return body;
  const id = String(body.id ?? "").trim().toLowerCase();
  if (!ID_RULE.test(id)) return fail(400, "아이디는 영문 소문자·숫자·._- 3~32자로 정해 주세요.");
  if (admins(env).has(id)) return fail(403, "관리자 계정은 여기서 바꿀 수 없어요.");
  const current = (await parsed(env, `account:${id}`)) as Stored | null;

  if (body.action === "add") {
    if (RESERVED.has(id)) return fail(400, "쓸 수 없는 아이디예요.");
    if (current) return fail(409, "이미 있는 아이디예요.");
    if ((await list(env, "account:")).length >= MAX_ACCOUNTS) return fail(409, `계정은 ${MAX_ACCOUNTS}개까지 만들 수 있어요.`);
    const password = randomText(12);
    // 잘린 이모지 반쪽은 encodeURIComponent가 오류를 내므로 글자 단위로 자르고 깨진 글자를 지운다.
    const note = [...String(body.note ?? "").trim()].slice(0, NOTE_MAX).join("").replace(/\p{Surrogate}/gu, "");
    await save(env, {
      uid: `u${randomText(16)}`, id, hash: await hashPassword(password), note, createdAt: new Date().toISOString(), resetAt: null,
    });
    return json(200, { id, password });
  }
  if (!current) return fail(404, "없는 아이디예요.");
  if (body.action === "reset") {
    const password = randomText(12);
    await save(env, { ...current, hash: await hashPassword(password), resetAt: new Date().toISOString() });
    return json(200, { id, password });
  }
  if (body.action === "remove") {
    await env.PROGRESS.delete(`account:${id}`);
    const records = await list(env, `record:${current.uid}:`);
    await Promise.all([
      env.PROGRESS.delete(`profiles:${current.uid}`),
      env.PROGRESS.delete(`seen:${current.uid}`),
      ...records.map((item) => env.PROGRESS.delete(`record:${current.uid}:${item.name}`)),
    ]);
    return json(200, { removed: id });
  }
  return fail(400, "알 수 없는 요청이에요.");
}
