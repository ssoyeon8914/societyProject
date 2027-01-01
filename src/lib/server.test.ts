import { beforeEach, describe, expect, it } from "vitest";
import { handleApi } from "../../server/api";
import { browser, fakeServer, ORIGIN, type FakeServer } from "@/test/fake-server";

let server: FakeServer;
let boss: ReturnType<typeof browser>;

async function addUser(id: string, note = "") {
  const { status, data } = await boss.call("/_api/users", "POST", { action: "add", id, note });
  expect(status).toBe(200);
  return data.password as string;
}
async function signIn(id: string, pw: string) {
  const device = browser(server);
  const { status, data } = await device.call("/_api/login", "POST", { id, pw });
  return { ...device, status, uid: data.uid as string };
}
const record = { a: [["g4-06-q01", "f", 1000]] };
const profiles = [{ id: "p1", name: "별", updatedAt: 1 }];

beforeEach(async () => {
  server = await fakeServer();
  boss = browser(server);
  expect((await boss.call("/_api/login", "POST", { id: "boss", pw: "boss-password" })).data.admin).toBe(true);
});

describe("로그인과 계정", () => {
  it("설정이 없으면 503, 로그인하지 않았으면 401, 다른 사이트의 요청은 403", async () => {
    const plain = (env: object) => handleApi(new Request(`${ORIGIN}/_api/sync`), env as never);
    expect((await plain({})).status).toBe(503);
    expect((await plain(server.env)).status).toBe(401);
    const evil = await boss.request("/_api/logout", { method: "POST", headers: { Origin: "https://evil.test" } });
    expect(evil.status).toBe(403);
  });

  it("일반 계정은 관리자 API를 쓸 수 없다", async () => {
    const kid = await signIn("kid", await addUser("kid"));
    expect((await kid.call("/_api/users")).status).toBe(403);
    expect((await kid.call("/_api/users", "POST", { action: "add", id: "kid2" })).status).toBe(403);
  });

  it("목록에 한글 메모와 최근 로그인이 보이고 해시는 보이지 않는다", async () => {
    await signIn("kid", await addUser("kid", "별빛 🌟"));
    const { data } = await boss.call("/_api/users");
    expect(data.users).toContainEqual(expect.objectContaining({ id: "kid", note: "별빛 🌟", lastLogin: expect.any(String) }));
    expect(JSON.stringify(data)).not.toContain("pbkdf2");
  });

  it("재발급하면 예전 비밀번호와 로그인이 모두 풀린다", async () => {
    const old = await addUser("kid");
    const kid = await signIn("kid", old);
    const { data } = await boss.call("/_api/users", "POST", { action: "reset", id: "kid" });
    expect((await kid.call("/_api/sync")).status).toBe(401);
    expect((await signIn("kid", old)).status).toBe(401);
    expect((await signIn("kid", data.password)).status).toBe(200);
  });

  it("저장소가 늦게 반영된 동안 예전 비밀번호로 로그인해도 지운 계정이 되살아나지 않는다", async () => {
    const old = await addUser("kid");
    server.stale.set("account:kid", server.data.get("account:kid")!.value);
    await boss.call("/_api/users", "POST", { action: "remove", id: "kid" });
    await signIn("kid", old);
    server.stale.clear();
    expect(server.data.has("account:kid")).toBe(false);
    expect((await signIn("kid", old)).status).toBe(401);
  });

  it("계정을 지우면 기록도 지워지고, 같은 아이디를 다시 만들면 빈 기록으로 시작한다", async () => {
    const kid = await signIn("kid", await addUser("kid"));
    await kid.call("/_api/sync/profiles", "PUT", { uid: kid.uid, profiles });
    await kid.call("/_api/sync/records/p1", "PUT", { uid: kid.uid, record });
    await boss.call("/_api/users", "POST", { action: "remove", id: "kid" });
    expect([...server.data.keys()].filter((key) => key.includes(kid.uid))).toEqual([]);
    const again = await signIn("kid", await addUser("kid"));
    expect(again.uid).not.toBe(kid.uid);
    expect((await again.call("/_api/sync")).data.profiles).toEqual([]);
  });

  it("관리자 계정·예약된 아이디·잘못된 아이디·중복은 거절한다", async () => {
    await addUser("kid");
    const act = async (action: string, id: string) => (await boss.call("/_api/users", "POST", { action, id })).status;
    expect(await act("remove", "boss")).toBe(403);
    expect(await act("add", "admin")).toBe(400);
    expect(await act("add", "한글")).toBe(400);
    expect(await act("add", "kid")).toBe(409);
    expect(await act("reset", "none")).toBe(404);
  });
});

describe("기록 저장", () => {
  it("저장된 기록과 합치고, 바뀐 것이 없으면 쓰지 않는다", async () => {
    const kid = await signIn("kid", await addUser("kid"));
    await kid.call("/_api/sync/profiles", "PUT", { uid: kid.uid, profiles });
    await kid.call("/_api/sync/records/p1", "PUT", { uid: kid.uid, record });
    const more = await kid.call("/_api/sync/records/p1", "PUT", { uid: kid.uid, record: { a: [["g4-06-q02", "m", 9000]] } });
    expect(more.data.a).toHaveLength(2);
    const before = server.counts.put;
    await kid.call("/_api/sync/records/p1", "PUT", { uid: kid.uid, record });
    expect(server.counts.put).toBe(before);
    expect((await kid.call("/_api/sync")).data.records.p1.review).toEqual(["g4-06-q02"]);
  });

  it("다른 계정·지운 별명·모르는 별명·너무 큰 기록은 거절한다", async () => {
    const kid = await signIn("kid", await addUser("kid"));
    await kid.call("/_api/sync/profiles", "PUT", { uid: kid.uid, profiles });
    const put = async (id: string, body: object) => (await kid.call(`/_api/sync/records/${id}`, "PUT", body)).status;
    expect(await put("p1", { uid: "other", record })).toBe(409);
    expect(await put("p9", { uid: kid.uid, record })).toBe(404);
    expect(await put("p1", { uid: kid.uid, record: { x: "가".repeat(100_001) } })).toBe(413);
    await put("p1", { uid: kid.uid, record });
    await kid.call("/_api/sync/profiles", "PUT", { uid: kid.uid, profiles: [], deleted: { p1: 5 } });
    expect(server.data.has(`record:${kid.uid}:p1`)).toBe(false);
    expect(await put("p1", { uid: kid.uid, record })).toBe(410);
  });
});

describe("선생님 기록 보기", () => {
  it("관리자는 계정의 별명별 기록을 읽을 수 있고, 일반 계정은 못 본다", async () => {
    const kid = await signIn("kid", await addUser("kid"));
    await kid.call("/_api/sync/profiles", "PUT", { uid: kid.uid, profiles });
    await kid.call("/_api/sync/records/p1", "PUT", { uid: kid.uid, record });
    const { status, data } = await boss.call("/_api/users/records?id=kid");
    expect(status).toBe(200);
    expect(data.id).toBe("kid");
    expect(data.profiles.map((item: { name: string }) => item.name)).toEqual(["별"]);
    expect(data.records.p1.a).toEqual(record.a);
    expect(JSON.stringify(data)).not.toContain("pbkdf2");
    expect((await kid.call("/_api/users/records?id=kid")).status).toBe(403);
    expect((await boss.call("/_api/users/records?id=none")).status).toBe(404);
    expect((await boss.request("/_api/users/records?id=kid", { method: "POST" })).status).toBe(405);
  });

  it("기록이 없는 계정은 빈 목록을 돌려준다", async () => {
    await addUser("new-kid");
    const { data } = await boss.call("/_api/users/records?id=new-kid");
    expect(data.profiles).toEqual([]);
    expect(data.records).toEqual({});
  });
});
