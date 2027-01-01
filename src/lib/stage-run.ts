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

// ---------- 단원 평가 이어 풀기: 문항과 고른 답을 저장한다(단원마다 하나, 하루 지나면 버림) ----------

export const EXAM_RUN_KEY = "sahoe-exam-run-v1";

// elapsedMs: 제한 시간이 있을 때 지금까지 쓴 시간(화면을 보고 있던 시간만 센다)
export type SavedExam = {
  unitId: string;
  qids: string[];
  answers: Record<string, string>;
  savedAt: number;
  elapsedMs?: number;
};

function readExamRaw() {
  try {
    return window.localStorage.getItem(scopedKey(EXAM_RUN_KEY)) ?? "";
  } catch {
    return "";
  }
}

function parseExams(raw: string, now: number): Record<string, SavedExam> {
  if (!raw) return {};
  try {
    const all = JSON.parse(raw) as Record<string, SavedExam>;
    return Object.fromEntries(
      Object.entries(all).filter(
        ([, exam]) => exam && Array.isArray(exam.qids) && now - exam.savedAt <= MAX_AGE_MS,
      ),
    );
  } catch {
    return {};
  }
}

function writeExams(all: Record<string, SavedExam>) {
  try {
    window.localStorage.setItem(scopedKey(EXAM_RUN_KEY), JSON.stringify(all));
  } catch {
    return;
  }
  notify();
}

export function loadExamRun(unitId: string, now = Date.now()) {
  if (typeof window === "undefined") return null;
  return parseExams(readExamRaw(), now)[unitId] ?? null;
}

export function saveExamRun(exam: SavedExam) {
  writeExams({ ...parseExams(readExamRaw(), Date.now()), [exam.unitId]: exam });
}

export function clearExamRun(unitId: string) {
  const all = parseExams(readExamRaw(), Date.now());
  if (!(unitId in all)) return;
  delete all[unitId];
  writeExams(all);
}

function readFreshExamRaw() {
  return JSON.stringify(parseExams(readExamRaw(), Date.now()));
}

// 단원 지도에서 "단원 평가 이어서"를 보여 줄 때 쓴다.
export function useExamRun(unitId: string) {
  const raw = useSyncExternalStore(subscribe, readFreshExamRaw, () => "{}");
  return useMemo(() => (JSON.parse(raw) as Record<string, SavedExam>)[unitId] ?? null, [raw, unitId]);
}
