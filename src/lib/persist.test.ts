import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { requestPersist, resetPersistRequest } from "@/lib/persist";

function setup({ ua = "Mozilla/5.0 Chrome/140", persisted = false, standalone = false } = {}) {
  const persist = vi.fn(async () => true);
  vi.stubGlobal("window", { matchMedia: () => ({ matches: standalone }) });
  vi.stubGlobal("navigator", { userAgent: ua, storage: { persist, persisted: vi.fn(async () => persisted) } });
  return persist;
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => resetPersistRequest());
afterEach(() => vi.unstubAllGlobals());

describe("기록 보존 요청", () => {
  it("한 번 열 때 한 번만 요청한다", async () => {
    const persist = setup();
    requestPersist();
    requestPersist();
    await flush();
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it("이미 보존 중이면 요청하지 않는다", async () => {
    const persist = setup({ persisted: true });
    requestPersist();
    await flush();
    expect(persist).not.toHaveBeenCalled();
  });

  it("파이어폭스는 허락 창이 뜨므로 설치한 앱에서만 요청한다", async () => {
    const browser = setup({ ua: "Mozilla/5.0 Firefox/140.0" });
    requestPersist();
    await flush();
    expect(browser).not.toHaveBeenCalled();
    resetPersistRequest();
    const installed = setup({ ua: "Mozilla/5.0 Firefox/140.0", standalone: true });
    requestPersist();
    await flush();
    expect(installed).toHaveBeenCalledTimes(1);
  });

  it("보존 기능이 없는 브라우저에서도 오류가 나지 않는다", () => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("navigator", { userAgent: "old" });
    expect(() => requestPersist()).not.toThrow();
  });
});
