// 서버 공통 도구: 응답, 비밀번호 해시, 로그인 쿠키 (mathProject·duoringo 방식)

export type KV = {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { metadata?: unknown }): Promise<void>;
  delete(key: string): Promise<void>;
  list(options: { prefix: string; cursor?: string }): Promise<{
    keys: { name: string; metadata?: unknown }[];
    list_complete: boolean;
    cursor?: string;
  }>;
};
export type Env = { PROGRESS: KV; USERS: string; SESSION_SECRET: string; LOGIN_FAIL_DELAY_MS?: string };

const enc = new TextEncoder();

export function json(status: number, data: unknown, headers: Record<string, string> = {}) {
  return new Response(typeof data === "string" ? data : JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}
export const fail = (status: number, error: string) => json(status, { error });

// 본문을 읽는다. 너무 크거나 JSON 객체가 아니면 오류 응답을 돌려준다.
export async function readBody(request: Request, max: number): Promise<Record<string, unknown> | Response> {
  if (Number(request.headers.get("Content-Length")) > max) return fail(413, "내용이 너무 커요.");
  const text = await request.text();
  if (enc.encode(text).length > max) return fail(413, "내용이 너무 커요.");
  try {
    const body = JSON.parse(text);
    if (body && typeof body === "object" && !Array.isArray(body)) return body;
  } catch {
    // 아래에서 처리한다.
  }
  return fail(400, "요청 형식이 맞지 않아요.");
}

export async function parsed(env: Env, key: string): Promise<unknown> {
  const text = await env.PROGRESS.get(key);
  return text ? JSON.parse(text) : null;
}

// ---------- 비밀번호 ----------

const ITERATIONS = 20_000; // 무료 요금제 CPU 한도(요청당 10ms) 안
const DUMMY = `pbkdf2_sha256$${ITERATIONS}$${"A".repeat(22)}==$${"A".repeat(43)}=`;
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"; // 헷갈리는 0 O 1 l I 제외

const toB64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromB64 = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

async function pbkdf2(password: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(
    await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations }, key, 256),
  );
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2_sha256$${ITERATIONS}$${toB64(salt)}$${toB64(await pbkdf2(password, salt, ITERATIONS))}`;
}

// 없는 아이디도 같은 계산을 해서 응답 시간으로 구별되지 않게 한다.
export async function verifyPassword(password: string, stored: string | null) {
  const [algorithm, count, salt, hash] = (stored ?? DUMMY).split("$");
  const iterations = Number(count);
  if (algorithm !== "pbkdf2_sha256" || !(iterations > 0 && iterations <= 100_000) || !salt || !hash) return false;
  const same = equal(toB64(await pbkdf2(password, fromB64(salt), iterations)), hash);
  return stored !== null && same;
}

export function randomText(length: number, chars = CHARS) {
  const limit = 256 - (256 % chars.length);
  let out = "";
  while (out.length < length) {
    for (const byte of crypto.getRandomValues(new Uint8Array(length * 2))) {
      if (byte < limit && out.length < length) out += chars[byte % chars.length];
    }
  }
  return out;
}

function equal(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// ---------- 로그인 쿠키: 아이디.만료.서명 ----------
// 서명에 비밀번호 해시를 넣어, 비밀번호를 재발급하거나 계정을 지우면 예전 쿠키가 통하지 않는다.

const COOKIE = "sahoe_session";
const DAYS = 60;
const now = () => Math.floor(Date.now() / 1000);

async function sign(env: Env, payload: string, hash: string) {
  const key = await crypto.subtle.importKey(
    "raw", enc.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${payload}.${hash}`)));
  return toB64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const cookie = (value: string, age: number) =>
  `${COOKIE}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
export const clearCookie = cookie("", 0);

export async function sessionCookie(env: Env, id: string, hash: string) {
  const payload = `${encodeURIComponent(id)}~${now() + DAYS * 86400}`;
  return cookie(`${payload}~${await sign(env, payload, hash)}`, DAYS * 86400);
}

export async function readSession(request: Request, env: Env, hashOf: (id: string) => Promise<string | null>) {
  const value = (request.headers.get("Cookie") ?? "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`))?.[1];
  const [id, exp, signature] = (value ?? "").split("~");
  if (!id || !signature || !(Number(exp) > now())) return null;
  const hash = await hashOf(id);
  if (!hash || !equal(signature, await sign(env, `${id}~${exp}`, hash))) return null;
  return { id, hash, renew: Number(exp) - now() < (DAYS / 2) * 86400 };
}
