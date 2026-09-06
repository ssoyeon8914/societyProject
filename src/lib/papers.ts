"use client";

import { useSyncExternalStore } from "react";
import type { PaperMeta, SavedPaper } from "@/lib/types";

const STORAGE_KEY = "sahoe-unit-papers-v1";
const EVENT_NAME = "sahoe-papers-changed";

export const defaultMeta = (unitTitle: string): PaperMeta => ({
  schoolName: "",
  gradeClass: "",
  teacherName: "",
  title: `${unitTitle} 단원평가`,
  minutes: 20,
});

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

function notify() {
  window.dispatchEvent(new Event(EVENT_NAME));
}

function subscribe(onStoreChange: () => void) {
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
