/*
 * 사회 탐험 서비스 워커(PWA)
 * - 파일 이름에 내용 해시가 붙은 빌드 파일(/_next/static/*)은 바뀌지 않으므로 캐시 우선.
 * - 그 밖의 같은 출처 요청(페이지, 화면 이동용 데이터, 아이콘)은 네트워크 우선, 안 되면 캐시.
 *   인터넷이 되면 늘 새 배포를 보고, 안 되면 마지막으로 받은 화면으로 연다.
 * - 설치할 때 학생 화면(홈·오답 노트·나의 성장·단원 학습)을 미리 받아 둬서 안 가 본 화면도 오프라인에서 열린다.
 * - 교사 화면(/teacher)은 미리 받지 않는다(방문하면 저장된다).
 * - 로그인·동기화 API(/_api)는 저장하지 않는다.
 * - 동작을 바꾸면 CACHE_VERSION을 올린다(옛 캐시는 지워진다).
 */
const CACHE_VERSION = "v3";
const CACHE = `sahoe-${CACHE_VERSION}`;
const PAGES = ["/", "/me", "/me/settings", "/review", "/unit/g3-01/learn","/unit/g3-02/learn","/unit/g3-03/learn","/unit/g3-04/learn","/unit/g4-05/learn","/unit/g4-06/learn","/unit/g4-07/learn","/unit/g4-08/learn","/unit/g4-09/learn","/unit/g4-10/learn","/unit/g5-01/learn","/unit/g5-02/learn","/unit/g5-03/learn","/unit/g5-04/learn","/unit/g5-05/learn","/unit/g5-06/learn","/unit/g6-07/learn","/unit/g6-08/learn","/unit/g6-09/learn","/unit/g6-10/learn","/unit/g6-11/learn","/unit/g6-12/learn"];

function assetUrls(html) {
  return [...new Set(html.match(/\/_next\/static\/[^"'\s)]+/g) ?? [])];
}

async function precache() {
  const cache = await caches.open(CACHE);
  await Promise.all(
    PAGES.map(async (page) => {
      if (await cache.match(page)) return;
      try {
        const response = await fetch(page, { cache: "no-store" });
        if (!response.ok) return;
        const html = await response.clone().text();
        await cache.put(page, response);
        await Promise.all(assetUrls(html).map((url) => cache.add(url).catch(() => undefined)));
      } catch {
        // 미리 받기에 실패해도 설치는 계속한다(그 화면은 방문할 때 저장된다).
      }
    }),
  );
  await cache.addAll(["/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"]).catch(() => undefined);
}

self.addEventListener("install", (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("sahoe-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // 로그인·동기화 API는 저장하지 않고 늘 서버에 묻는다.
  if (url.pathname.startsWith("/_api/")) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ??
          fetch(request).then((response) => {
            if (response.ok) caches.open(CACHE).then((cache) => cache.put(request, response.clone()));
            return response;
          }),
      ),
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => (await caches.match(request)) ?? (await caches.match(url.pathname)) ?? Response.error()),
  );
});
