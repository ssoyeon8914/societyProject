"use client";

import { useSyncExternalStore } from "react";

// 교사 화면 입장 코드. 정적 사이트라 브라우저에서 확인하므로 "학생이 실수로 들어가지 않게 막는 문"이다.
// 원문 대신 SHA-256 해시만 둔다. 배포 환경 변수 NEXT_PUBLIC_TEACHER_CODE_SHA256로 바꿀 수 있다.
const DEFAULT_CODE_SHA256 = "b29ba1f470c96f919bea27af851db437887954b8e3a61f234dcd2ceb8c18adaf";
const CODE_SHA256 = process.env.NEXT_PUBLIC_TEACHER_CODE_SHA256 || DEFAULT_CODE_SHA256;

// 브라우저를 닫으면 풀리도록 sessionStorage에 둔다.
const KEY = "sahoe-teacher-ok";
const EVENT = "sahoe-teacher-changed";

async function sha256(text: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function checkTeacherCode(code: string) {
  return (await sha256(code.trim())) === CODE_SHA256;
}

function read() {
  try {
    return window.sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

export function useTeacherUnlocked() {
  return useSyncExternalStore(subscribe, read, () => false);
}

export function setTeacherUnlocked(unlocked: boolean) {
  try {
    if (unlocked) window.sessionStorage.setItem(KEY, "1");
    else window.sessionStorage.removeItem(KEY);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(EVENT));
}
