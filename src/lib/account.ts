"use client";

import { useMemo, useSyncExternalStore } from "react";
import { notify, subscribe } from "@/lib/papers";

// 지금 로그인한 계정. 없으면 "로그인 전 공간"(예전부터 쓰던 저장 이름)을 쓴다.
// 계정마다 별명 목록을 따로 두어 한 기기에서 계정을 바꿔도 기록이 섞이지 않는다.
const KEY = "sahoe-account-v1";

export type Account = { uid: string; id: string; admin: boolean };

function readRaw() {
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

function parse(raw: string): Account | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Account;
    return typeof value?.uid === "string" && typeof value.id === "string"
      ? { uid: value.uid, id: value.id, admin: value.admin === true }
      : null;
  } catch {
    return null;
  }
}

export function getAccount() {
  return typeof window === "undefined" ? null : parse(readRaw());
}

export function setAccount(account: Account | null) {
  if (account) window.localStorage.setItem(KEY, JSON.stringify(account));
  else window.localStorage.removeItem(KEY);
  notify();
}

export function useAccount() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "");
  return useMemo(() => parse(raw), [raw]);
}

// 동기화할 기록이 바뀌었다는 신호. 저장 코드(progress·profiles)와 동기화(sync)를 이어 준다.
export const CHANGED_EVENT = "sahoe-record-changed";

export function markChanged() {
  window.dispatchEvent(new Event(CHANGED_EVENT));
}
