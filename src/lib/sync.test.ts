import { beforeEach, describe, expect, it, vi } from "vitest";
import { getAccount } from "@/lib/account";
import { addProfile, deleteProfile, readRegistry, renameProfile, switchProfile } from "@/lib/profiles";
import { loadProgress, PROGRESS_KEY, recordAttempt, setStudentGrade } from "@/lib/progress";
import { holdSync, importLocal, localRecords, login, logout, startSync, syncNow } from "@/lib/sync";
import { browser, fakeServer, type FakeServer } from "@/test/fake-server";

let server: FakeServer;
const passwords: Record<string, string> = {};

// 기기 하나: 저장소와 로그인 쿠키가 따로 있다. use()를 부르면 그 기기를 쓰는 중이 된다.
function device() {
  const map = new Map<string, string>();
  const localStorage = {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
  const web = browser(server);
  const window = Object.assign(new EventTarget(), { localStorage });
  const state = { online: true };
  return {
    map,
    state,
    use() {
      vi.stubGlobal("window", window);
      vi.stubGlobal("document", Object.assign(new EventTarget(), { visibilityState: "visible" }));
      vi.stubGlobal("navigator", { get onLine() { return state.online; } });
      vi.stubGlobal("fetch", (path: string, init: RequestInit) =>
        state.online ? web.request(path, init) : Promise.reject(new TypeError("offline")));
    },
  };
}

let clock = 1_800_000_000_000;
const solve = (n: number, result: "first" | "miss" = "first") => {
  vi.setSystemTime((clock += 5000));
  recordAttempt({ id: `g4-06-q0${n}`, standardCode: "4사06-01" }, result);
};
const solved = () => loadProgress().attempts.map((attempt) => attempt.q.slice(-1)).join("");
const names = () => readRegistry(getAccount()?.uid ?? null).list.map((item) => item.name);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(clock);
  server = await fakeServer();
  const boss = browser(server);
  await boss.call("/_api/login", "POST", { id: "boss", pw: "boss-password" });
  for (const id of ["kid-a", "kid-b"]) {
    passwords[id] = (await boss.call("/_api/users", "POST", { action: "add", id })).data.password;
  }
  server.counts.requests = 0;
});

const enter = async (id: string) => {
  await login(id, passwords[id]);
  await syncNow();
};

describe("동기화", () => {
  it("로그인하지 않으면 서버를 부르지 않고 예전 저장 이름을 그대로 쓴다", async () => {
    const a = device();
    a.use();
    const stop = startSync();
    solve(1);
    await syncNow();
    stop();
    expect(server.counts.requests).toBe(0);
    expect([...a.map.keys()]).toEqual([PROGRESS_KEY]);
  });

  it("두 기기에서 따로 오프라인으로 풀어도 모두 남고, 여러 번 맞춰도 늘지 않는다", async () => {
    const [a, b] = [device(), device()];
    a.use(); await enter("kid-a"); setStudentGrade(4); solve(1, "miss"); await syncNow();
    b.use(); await enter("kid-a");
    expect(solved()).toBe("1");
    expect(loadProgress().settings.grade).toBe(4);
    b.state.online = false; solve(2);
    expect(await syncNow()).toBe(false);
    a.use(); a.state.online = false; solve(3);
    a.state.online = true; expect(await syncNow()).toBe(true);
    b.use(); b.state.online = true; await syncNow();
    a.use(); await syncNow();
    expect(solved()).toBe("123");
    expect(loadProgress().review).toEqual(["g4-06-q01"]);
    const writes = server.counts.put;
    await syncNow();
    b.use(); await syncNow(); await syncNow();
    expect(solved()).toBe("123");
    expect(server.counts.put).toBe(writes);
  });

  it("한 기기에서 계정을 바꿔도 기록이 섞이지 않는다", async () => {
    const a = device();
    a.use(); solve(9); await enter("kid-a"); solve(1);
    await logout();
    expect(solved()).toBe("9");
    await enter("kid-b");
    expect(solved()).toBe("");
    solve(2); await syncNow();
    const b = device();
    b.use(); await enter("kid-b");
    expect(solved()).toBe("2");
    // 로그아웃하지 않고 바로 다른 계정으로 로그인해도 마찬가지
    await enter("kid-a");
    expect(solved()).toBe("1");
  });

  it("올리지 못한 채 로그아웃해도 숨겨 두었다가 다시 로그인하면 올라간다", async () => {
    const a = device();
    a.use(); await enter("kid-a"); a.state.online = false; solve(1);
    expect(await logout({ erase: true })).toBe(false);
    expect(getAccount()).not.toBeNull();
    expect(await logout()).toBe(true);
    expect(solved()).toBe("");
    a.state.online = true; await enter("kid-a");
    const b = device();
    b.use(); await enter("kid-a");
    expect(solved()).toBe("1");
  });

  it("기록도 지우기를 고르면 그 계정의 기록만 기기에서 지운다", async () => {
    const a = device();
    a.use(); solve(9); await enter("kid-a"); solve(1);
    expect(await logout({ erase: true })).toBe(true);
    expect([...a.map.keys()].filter((key) => !key.startsWith("sahoe-sync-v1@"))).toEqual([PROGRESS_KEY]);
    expect(solved()).toBe("9");
  });

  it("문제를 푸는 중 다른 기기에서 별명을 지워도 기록이 다른 별명에 들어가지 않는다", async () => {
    const [a, b] = [device(), device()];
    a.use(); await enter("kid-a"); const star = addProfile("별"); await syncNow();
    b.use(); await enter("kid-a"); switchProfile(star.id);
    // B는 아직 모르는 채로 풀기 시작한다(테스트에서는 두 기기가 holdSync 상태를 같이 쓰므로 A가 먼저 맞춘다).
    a.use(); deleteProfile(star.id, [PROGRESS_KEY]); await syncNow();
    b.use(); const release = holdSync(); solve(1);
    expect(await syncNow()).toBe(false);
    expect(readRegistry(getAccount()!.uid).active).toBe(star.id);
    solve(2);
    release(); await syncNow();
    expect(names()).toEqual(["나"]);
    expect(solved()).toBe("");
    a.use(); await syncNow();
    expect(names()).toEqual(["나"]);
  });

  it("별명 이름이 이어지고, 양쪽에서 모두 지워도 빈 별명 하나가 남는다", async () => {
    const [a, b] = [device(), device()];
    a.use(); await enter("kid-a"); const me = readRegistry(getAccount()!.uid).list[0]; const star = addProfile("별"); await syncNow();
    b.use(); await enter("kid-a");
    vi.setSystemTime((clock += 5000)); renameProfile(star.id, "해"); await syncNow();
    a.use(); await syncNow();
    expect(names()).toEqual(["나", "해"]);
    deleteProfile(me.id, [PROGRESS_KEY]);
    b.use(); deleteProfile(star.id, [PROGRESS_KEY]); await syncNow();
    a.use(); await syncNow();
    expect(names()).toEqual(["나"]);
    b.use(); await syncNow();
    expect(readRegistry(getAccount()!.uid).list).toHaveLength(1);
  });

  it("기존 기록을 담으면 빈 '나' 자리에 들어가고, 다시 담아도 늘지 않으며, 원래 기록은 남는다", async () => {
    const a = device();
    a.use(); solve(1); solve(2); await enter("kid-a");
    const [local] = localRecords();
    importLocal(local, "new");
    await syncNow();
    const { list } = readRegistry(getAccount()!.uid);
    expect(list).toHaveLength(1);
    importLocal(local, list[0].id);
    expect(solved()).toBe("12");
    await logout();
    expect(solved()).toBe("12");
    const b = device();
    b.use(); await enter("kid-a");
    expect(solved()).toBe("12");
  });

  it("서버가 멈췄거나 설정이 없어도 공부와 저장은 된다", async () => {
    const a = device();
    a.use(); await enter("kid-a");
    server.env.SESSION_SECRET = "";
    solve(1);
    expect(await syncNow()).toBe(false);
    expect(solved()).toBe("1");
  });

  it("로그인에 실패하거나 기록을 받지 못하면 지금 공간을 그대로 쓴다", async () => {
    const a = device();
    a.use(); solve(9);
    await expect(login("kid-a", "wrong")).rejects.toThrow("맞지 않아요");
    const get = server.env.PROGRESS.get;
    server.env.PROGRESS.get = async (key) => { if (key.startsWith("profiles:")) throw new Error("down"); return get(key); };
    await expect(login("kid-a", passwords["kid-a"])).rejects.toThrow();
    expect(getAccount()).toBeNull();
    expect(solved()).toBe("9");
  });
});
