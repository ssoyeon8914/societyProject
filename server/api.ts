// /_api/* 의 시작점. 화면(정적 파일)은 여기를 거치지 않는다(public/_routes.json).
import { findAccount, noteLogin, userRecordsApi, usersApi, type Account } from "./accounts";
import { syncApi } from "./records";
import { clearCookie, fail, json, readBody, readSession, sessionCookie, verifyPassword, type Env } from "./util";

const FAIL_DELAY_MS = 600; // 연속 대입을 늦춘다

async function login(request: Request, env: Env) {
  const body = await readBody(request, 2000);
  if (body instanceof Response) return body;
  const id = String(body.id ?? "").trim().toLowerCase();
  const account = await findAccount(env, id);
  if (!(await verifyPassword(String(body.pw ?? ""), account?.hash ?? null)) || !account) {
    await new Promise((resolve) => setTimeout(resolve, Number(env.LOGIN_FAIL_DELAY_MS ?? FAIL_DELAY_MS)));
    return fail(401, "아이디 또는 비밀번호가 맞지 않아요.");
  }
  await noteLogin(env, account.uid).catch(() => undefined);
  return json(
    200,
    { uid: account.uid, id, admin: account.admin },
    { "Set-Cookie": await sessionCookie(env, id, account.hash) },
  );
}

export async function handleApi(request: Request, env: Env): Promise<Response> {
  if (!env.PROGRESS || !env.USERS || !env.SESSION_SECRET) return fail(503, "동기화가 아직 설정되지 않았어요.");
  const url = new URL(request.url);
  const path = url.pathname.replace(/^\/_api/, "");
  if (request.method !== "GET" && request.headers.get("Origin") !== url.origin) return fail(403, "허용되지 않은 요청이에요.");

  try {
    if (path === "/login" && request.method === "POST") return await login(request, env);
    if (path === "/logout" && request.method === "POST") return json(200, { ok: true }, { "Set-Cookie": clearCookie });

    let account: Account | null = null;
    const session = await readSession(request, env, async (id) => {
      account = await findAccount(env, id);
      return account?.hash ?? null;
    });
    if (!session || !account) return fail(401, "다시 로그인해 주세요.");
    const me: Account = account;

    let response: Response;
    if (path === "/sync" || path.startsWith("/sync/")) response = await syncApi(request, env, me, path.slice("/sync".length));
    else if (path === "/users/records") response = me.admin ? await userRecordsApi(request, env) : fail(403, "관리자만 쓸 수 있어요.");
    else if (path === "/users") response = me.admin ? await usersApi(request, env) : fail(403, "관리자만 쓸 수 있어요.");
    else response = fail(404, "없는 주소예요.");
    // 로그인 기간이 절반 넘게 지났으면 늘려 준다.
    if (session.renew) response.headers.append("Set-Cookie", await sessionCookie(env, me.id, me.hash));
    return response;
  } catch (error) {
    console.error(error);
    return fail(500, "잠시 뒤에 다시 해 주세요.");
  }
}
