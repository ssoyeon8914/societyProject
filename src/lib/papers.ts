"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { PaperMeta, SavedPaper } from "@/lib/types";

const STORAGE_KEY = "sahoe-unit-papers-v1";
const DEFAULTS_KEY = "sahoe-paper-defaults-v1";
const EVENT_NAME = "sahoe-papers-changed";

// 마지막으로 쓴 학교·반·시간을 기억해 새 평가지에 채운다.
export type PaperDefaults = Pick<PaperMeta, "schoolName" | "gradeClass" | "minutes">;

const EMPTY_DEFAULTS: PaperDefaults = { schoolName: "", gradeClass: "", minutes: 20 };

export const defaultMeta = (
  unitTitle: string,
  defaults: PaperDefaults = EMPTY_DEFAULTS,
): PaperMeta => ({
  ...defaults,
  teacherName: "",
  title: `${unitTitle} 단원평가`,
});

function readDefaultsRaw() {
  try {
    return window.localStorage.getItem(DEFAULTS_KEY) ?? "";
  } catch {
    return "";
  }
}

function parseDefaults(raw: string): PaperDefaults {
  try {
    const parsed = JSON.parse(raw) as Partial<PaperDefaults>;
    return {
      schoolName: typeof parsed.schoolName === "string" ? parsed.schoolName : "",
      gradeClass: typeof parsed.gradeClass === "string" ? parsed.gradeClass : "",
      minutes: typeof parsed.minutes === "number" ? parsed.minutes : 20,
    };
  } catch {
    return EMPTY_DEFAULTS;
  }
}

export function loadPaperDefaults() {
  if (typeof window === "undefined") return EMPTY_DEFAULTS;
  return parseDefaults(readDefaultsRaw());
}

export function usePaperDefaults() {
  const raw = useSyncExternalStore(subscribe, readDefaultsRaw, () => "");
  return useMemo(() => parseDefaults(raw), [raw]);
}

export function savePaperDefaults(defaults: PaperDefaults) {
  try {
    window.localStorage.setItem(DEFAULTS_KEY, JSON.stringify(defaults));
  } catch {
    return;
  }
  notify();
}

function readRaw() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parsePapers(raw: string): SavedPaper[] {
  try {
    const parsed = JSON.parse(raw) as SavedPaper[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function notify() {
  window.dispatchEvent(new Event(EVENT_NAME));
}

export function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(EVENT_NAME, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(EVENT_NAME, onStoreChange);
  };
}

export function usePapers() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  return parsePapers(raw);
}

export function usePaper(id: string) {
  const papers = usePapers();
  return papers.find((paper) => paper.id === id) ?? null;
}

export function loadPapers(): SavedPaper[] {
  if (typeof window === "undefined") return [];
  return parsePapers(readRaw());
}

export function savePapers(papers: SavedPaper[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(papers));
  notify();
}

export function upsertPaper(paper: SavedPaper) {
  const papers = loadPapers();
  const index = papers.findIndex((item) => item.id === paper.id);
  if (index >= 0) {
    papers[index] = paper;
  } else {
    papers.unshift(paper);
  }
  savePapers(papers);
  return paper;
}

export function getPaper(id: string) {
  return loadPapers().find((paper) => paper.id === id);
}

export function deletePaper(id: string) {
  savePapers(loadPapers().filter((paper) => paper.id !== id));
}

export function createPaperId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `paper-${Date.now()}`;
}
