"use client";

import { useSyncExternalStore } from "react";
import { requestPersist } from "@/lib/persist";

// 홈 화면 설치 상태. 크롬·안드로이드는 설치 창(beforeinstallprompt)을, 아이폰·아이패드는 공유 메뉴 안내를 쓴다.
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let deferred: InstallEvent | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export function listenForInstall() {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferred = event as InstallEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    emit();
    requestPersist();
  });
  // 설치한 앱으로 열었으면 바로 기록 보존을 요청한다.
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) requestPersist();
}

function snapshot() {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return `${standalone ? 1 : 0}${deferred ? 1 : 0}${ios ? 1 : 0}`;
}

export function useInstallState() {
  const raw = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    snapshot,
    () => "000",
  );
  return { standalone: raw[0] === "1", canPrompt: raw[1] === "1", ios: raw[2] === "1" };
}

export async function promptInstall() {
  if (!deferred) return "unavailable" as const;
  const event = deferred;
  deferred = null;
  emit();
  await event.prompt();
  return (await event.userChoice).outcome;
}
