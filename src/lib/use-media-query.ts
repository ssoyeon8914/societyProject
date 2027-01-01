"use client";

import { useSyncExternalStore } from "react";

// 화면 폭에 따라 배치를 바꿀 때 쓴다. 서버 렌더에서는 false(휴대폰 배치)로 본다.
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}
