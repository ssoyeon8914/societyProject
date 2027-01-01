// 테스트용: 브라우저 저장소(localStorage·sessionStorage)와 이벤트를 메모리로 흉내 낸다.
function memory() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, String(value)),
    removeItem: (key: string) => void map.delete(key),
    clear: () => map.clear(),
  };
}

export function installMemoryStorage() {
  const localStorage = memory();
  const sessionStorage = memory();
  Object.assign(globalThis, { window: Object.assign(new EventTarget(), { localStorage, sessionStorage }) });
  return { localStorage, sessionStorage };
}
