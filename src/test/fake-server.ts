import { handleApi } from "../../server/api";
import { hashPassword, type Env, type KV } from "../../server/util";

// 테스트용 서버: 실제 API 코드에 메모리 KV를 붙인다. stale에 넣은 키는 예전 값으로 읽힌다(KV가 늦게 반영되는 상황).
export const ORIGIN = "https://sahoe.test";

export async function fakeServer() {
  const data = new Map<string, { value: string; metadata?: unknown }>();
  const stale = new Map<string, string | null>();
  const counts = { put: 0, requests: 0 };
  const kv: KV = {
    get: async (key) => (stale.has(key) ? stale.get(key)! : (data.get(key)?.value ?? null)),
    put: async (key, value, options) => {
      // 실제 KV는 metadata를 헤더로 보내므로 ASCII만 안전하다.
      if (/[^\x20-\x7e]/.test(JSON.stringify(options?.metadata ?? ""))) throw new Error("metadata must be ASCII");
      counts.put += 1;
      data.set(key, { value, metadata: options?.metadata });
    },
    delete: async (key) => void data.delete(key),
    list: async ({ prefix }) => ({
      keys: [...data].filter(([name]) => name.startsWith(prefix)).map(([name, item]) => ({ name, metadata: item.metadata })),
      list_complete: true,
    }),
  };
  const env: Env = {
    PROGRESS: kv,
    USERS: JSON.stringify({ boss: await hashPassword("boss-password") }),
    SESSION_SECRET: "test-secret",
    LOGIN_FAIL_DELAY_MS: "0",
  };
  return { data, stale, counts, env };
}

export type FakeServer = Awaited<ReturnType<typeof fakeServer>>;

// 기기 하나의 브라우저: 로그인 쿠키를 기억한다.
export function browser(server: FakeServer) {
  const jar = { cookie: "" };
  const request = async (path: string, init: RequestInit = {}) => {
    server.counts.requests += 1;
    const headers = new Headers(init.headers);
    if (jar.cookie) headers.set("Cookie", jar.cookie);
    if (init.method && init.method !== "GET" && !headers.has("Origin")) headers.set("Origin", ORIGIN);
    const response = await handleApi(new Request(ORIGIN + path, { method: init.method, body: init.body, headers }), server.env);
    const set = response.headers.get("Set-Cookie");
    if (set) jar.cookie = set.includes("Max-Age=0") ? "" : set.split(";")[0];
    return response;
  };
  const call = async (path: string, method = "GET", body?: unknown) => {
    const response = await request(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, data: await response.json() };
  };
  return { jar, request, call };
}
