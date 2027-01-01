"use client";

import { useMemo, useSyncExternalStore } from "react";
import { getAccount, markChanged } from "@/lib/account";
import { MAX_PROFILES } from "@/lib/merge";
import { notify, subscribe } from "@/lib/papers";

// 한 기기에서 여러 학생이 별명으로 기록을 나눠 쓴다. 로그인하면 그 계정의 별명 목록을 따로 쓴다.
// 처음 프로필 "게스트"는 예전 저장 이름을 그대로 써서 기존 기록이 게스트 기록이 된다.
const KEY = "sahoe-profiles-v1";
export const GUEST_ID = "guest";
export const NAME_MAX = 10;

// updatedAt: 이름을 바꾼 시각, deleted: 지운 별명과 시각(다른 기기와 합칠 때 되살아나지 않게, 계정에서만)
export type Profile = { id: string; name: string; updatedAt?: number };
export type Registry = { active: string; list: Profile[]; deleted?: Record<string, number> };

const DEFAULT_REGISTRY: Registry = { active: GUEST_ID, list: [{ id: GUEST_ID, name: "게스트" }] };

export const registryKey = (uid: string | null) => (uid ? `${KEY}@${uid}` : KEY);

// 계정의 별명 목록이 깨졌을 때도 로그인 전 공간(게스트)의 기록을 건드리지 않게 한다.
const fallback = (uid: string | null): Registry =>
  uid ? { active: `p-${uid}`, list: [{ id: `p-${uid}`, name: "나" }] } : DEFAULT_REGISTRY;

export function readRegistry(uid: string | null): Registry {
  try {
    return parseRegistry(window.localStorage.getItem(registryKey(uid)) ?? "", fallback(uid));
  } catch {
    return fallback(uid);
  }
}

export function writeRegistry(uid: string | null, registry: Registry) {
  window.localStorage.setItem(registryKey(uid), JSON.stringify(registry));
}

// 계정 공간은 빈 값일 때의 기본 별명까지 채워서 돌려준다. 서버에서 그린 첫 화면("")과 섞이지 않게.
function readRaw() {
  const uid = getAccount()?.uid;
  if (uid) return JSON.stringify(readRegistry(uid));
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function parseRegistry(raw: string, empty: Registry = DEFAULT_REGISTRY): Registry {
  if (!raw) return empty;
  try {
    const value = JSON.parse(raw) as Registry;
    const list = Array.isArray(value.list)
      ? value.list.filter((item) => item && typeof item.id === "string" && typeof item.name === "string")
      : [];
    if (list.length === 0) return empty;
    const active = list.some((item) => item.id === value.active) ? value.active : list[0].id;
    return { active, list, ...(value.deleted ? { deleted: value.deleted } : {}) };
  } catch {
    return empty;
  }
}

function load() {
  if (typeof window === "undefined") return DEFAULT_REGISTRY;
  return readRegistry(getAccount()?.uid ?? null);
}

function save(registry: Registry) {
  try {
    writeRegistry(getAccount()?.uid ?? null, registry);
  } catch {
    return;
  }
  notify();
}

export function activeProfileId() {
  return load().active;
}

// 프로필마다 저장 이름을 나눈다. 게스트는 예전 이름 그대로.
export function scopedKey(base: string, profileId = activeProfileId()) {
  return profileId === GUEST_ID ? base : `${base}:${profileId}`;
}

export function useProfiles() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "");
  return useMemo(() => {
    const registry = parseRegistry(raw);
    const active = registry.list.find((item) => item.id === registry.active) ?? registry.list[0];
    return { ...registry, activeProfile: active };
  }, [raw]);
}

export function cleanName(name: string) {
  return name.replace(/\s+/g, " ").trim().slice(0, NAME_MAX);
}

// 잘못된 이름이면 이유를, 괜찮으면 빈 문자열을 돌려준다.
export function nameProblem(name: string, exceptId?: string) {
  const value = cleanName(name);
  if (!value) return "별명을 적어 주세요.";
  if (load().list.some((item) => item.name === value && item.id !== exceptId)) return "이미 있는 별명이에요.";
  if (!exceptId && getAccount() && load().list.length >= MAX_PROFILES) return `별명은 ${MAX_PROFILES}개까지 만들 수 있어요.`;
  return "";
}

export function newProfileId() {
  return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function addProfile(name: string) {
  const registry = load();
  const profile = { id: newProfileId(), name: cleanName(name), updatedAt: Date.now() };
  save({ ...registry, active: profile.id, list: [...registry.list, profile] });
  markChanged();
  return profile;
}

export function switchProfile(id: string) {
  const registry = load();
  if (!registry.list.some((item) => item.id === id)) return;
  save({ ...registry, active: id });
}

export function renameProfile(id: string, name: string) {
  const registry = load();
  save({
    ...registry,
    list: registry.list.map((item) => (item.id === id ? { ...item, name: cleanName(name), updatedAt: Date.now() } : item)),
  });
  markChanged();
}

// 지우면 그 프로필의 기록도 함께 지운다. 마지막 하나는 지울 수 없다.
export function deleteProfile(id: string, baseKeys: string[]) {
  const registry = load();
  if (registry.list.length <= 1) return false;
  for (const base of baseKeys) {
    try {
      window.localStorage.removeItem(scopedKey(base, id));
    } catch {
      // 저장소를 못 쓰면 목록만 정리한다.
    }
  }
  const list = registry.list.filter((item) => item.id !== id);
  const deleted = getAccount() ? { deleted: { ...registry.deleted, [id]: Date.now() } } : {};
  save({ active: registry.active === id ? list[0].id : registry.active, list, ...deleted });
  markChanged();
  return true;
}
