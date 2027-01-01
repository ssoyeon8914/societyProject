// 기록 보존 요청: 브라우저가 저장 공간을 정리할 때 이 사이트의 기록(localStorage)을 지우지 않게 해 달라고 한다.
// 로그인하지 않은 학생은 기록이 그 기기에만 있어서, 지워지면 되찾을 수 없다.
// - 크롬·엣지·사파리는 창을 띄우지 않고 브라우저가 알아서 허락 여부를 정한다.
// - 파이어폭스는 허락 창을 띄우므로, 홈 화면에 설치해서 쓸 때만 묻는다.
// - 한 번 열 때마다 한 번만 요청한다(이미 보존 중이면 요청하지 않는다).

let asked = false;

function isStandalone() {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function requestPersist() {
  if (asked || typeof window === "undefined" || typeof navigator === "undefined") return;
  const storage = navigator.storage;
  if (!storage?.persist) return;
  if (/Firefox\//.test(navigator.userAgent) && !isStandalone()) return;
  asked = true;
  void (storage.persisted ? storage.persisted() : Promise.resolve(false))
    .then((already) => (already ? true : storage.persist()))
    .catch(() => undefined);
}

// 테스트용: 다시 요청할 수 있게 되돌린다.
export function resetPersistRequest() {
  asked = false;
}
