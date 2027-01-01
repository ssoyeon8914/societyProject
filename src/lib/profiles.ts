"use client";

import { useMemo, useSyncExternalStore } from "react";
import { notify, subscribe } from "@/lib/papers";

// 한 기기에서 여러 학생이 별명으로 기록을 나눠 쓴다. 이 기기에만 저장한다.
// 처음 프로필 "게스트"는 예전 저장 이름을 그대로 써서 기존 기록이 게스트 기록이 된다.
const KEY = "sahoe-profiles-v1";
export const GUEST_ID = "guest";
export const NAME_MAX = 10;

export type Profile = { id: string; name: string };
type Registry = { active: string; list: Profile[] };

const DEFAULT_REGISTRY: Registry = { active: GUEST_ID, list: [{ id: GUEST_ID, name: "게스트" }] };

function readRaw() {
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function parseRegistry(raw: string): Registry {
  if (!raw) return DEFAULT_REGISTRY;
  try {
    const value = JSON.parse(raw) as Registry;
    const list = Array.isArray(value.list)
      ? value.list.filter((item) => item && typeof item.id === "string" && typeof item.name === "string")
      : [];
    if (list.length === 0) return DEFAULT_REGISTRY;
    const active = list.some((item) => item.id === value.active) ? value.active : list[0].id;
    return { active, list };
  } catch {
    return DEFAULT_REGISTRY;
  }
}

function load() {
  if (typeof window === "undefined") return DEFAULT_REGISTRY;
  return parseRegistry(readRaw());
}

function save(registry: Registry) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(registry));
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
  return "";
}

function newId() {
  return `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function addProfile(name: string) {
  const registry = load();
  const profile = { id: newId(), name: cleanName(name) };
  save({ active: profile.id, list: [...registry.list, profile] });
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
    list: registry.list.map((item) => (item.id === id ? { ...item, name: cleanName(name) } : item)),
  });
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
  save({ active: registry.active === id ? list[0].id : registry.active, list });
  return true;
}
