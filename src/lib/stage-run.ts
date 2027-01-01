"use client";

import { useMemo, useSyncExternalStore } from "react";
import { notify, subscribe } from "@/lib/papers";
import { scopedKey } from "@/lib/profiles";

// 풀던 스테이지(또는 틀린 문제 다시 풀기)를 저장해 나갔다 와도 이어서 풀게 한다.
// 한 번에 하나만 기억하고, 하루가 지나면 버린다.
// 프로필마다 따로 저장한다(게스트는 이 이름 그대로).
export const RUN_KEY = "sahoe-stage-run-v1";
const MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type SavedRun<State = unknown> = {
  key: string;
  unitId: string;
  stage?: number;
  retry?: string[];
  qids: string[];
  states: State[];
  index: number;
  startMastery: number | null;
  beforeBadges: string[];
  savedAt: number;
};

export function runKey(unitId: string, stage?: number, retry?: string[]) {
  return stage ? `${unitId}|s${stage}` : `${unitId}|r${(retry ?? []).join(",")}`;
}

function readRaw() {
  try {
    return window.localStorage.getItem(scopedKey(RUN_KEY)) ?? "";
  } catch {
    return "";
  }
}

function parse(raw: string, now: number): SavedRun | null {
  if (!raw) return null;
  try {
    const run = JSON.parse(raw) as SavedRun;
    if (!run || !Array.isArray(run.qids) || !Array.isArray(run.states)) return null;
    if (now - run.savedAt > MAX_AGE_MS) return null;
    return run;
  } catch {
    return null;
  }
}

export function loadRun<State>(key: string, now = Date.now()): SavedRun<State> | null {
  if (typeof window === "undefined") return null;
  const run = parse(readRaw(), now);
  return run && run.key === key ? (run as SavedRun<State>) : null;
}

export function saveRun(run: SavedRun) {
  try {
    window.localStorage.setItem(scopedKey(RUN_KEY), JSON.stringify(run));
  } catch {
    return;
  }
  notify();
}

export function clearRun() {
  try {
    window.localStorage.removeItem(scopedKey(RUN_KEY));
  } catch {
    return;
  }
  notify();
}

// 저장소에서 읽을 때 만료를 걸러, 화면을 그리는 도중에는 시각을 읽지 않게 한다.
function readFreshRaw() {
  const raw = readRaw();
  return parse(raw, Date.now()) ? raw : "";
}

// 학생 홈·단원 지도에서 "이어 풀기"를 보여 줄 때 쓴다.
export function useActiveRun() {
  const raw = useSyncExternalStore(subscribe, readFreshRaw, () => "");
  return useMemo(() => parse(raw, 0), [raw]);
}

export function runProgress(run: SavedRun<{ result?: unknown }>) {
  const done = run.states.filter((state) => state?.result).length;
  return { done, total: run.qids.length };
}
