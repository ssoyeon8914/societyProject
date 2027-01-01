"use client";

import { useMemo, useSyncExternalStore } from "react";
import { notify, subscribe } from "@/lib/papers";
import type { Question, QuestionType } from "@/lib/types";

// 선생님이 직접 추가한 문항. 이 기기의 브라우저에만 저장된다.
const STORAGE_KEY = "sahoe-custom-questions-v1";

export const CUSTOM_POINTS: Record<QuestionType, number> = {
  choice: 5,
  ox: 4,
  short: 8,
};

export function isCustomQuestion(id: string) {
  return id.startsWith("custom-");
}

function readRaw() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(raw: string): Question[] {
  try {
    const parsed = JSON.parse(raw) as Question[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function useCustomQuestions(unitId?: string) {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "[]");
  return useMemo(() => {
    const all = parse(raw);
    return unitId ? all.filter((question) => question.unitId === unitId) : all;
  }, [raw, unitId]);
}

function save(questions: Question[]) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(questions));
  notify();
}

export function upsertCustomQuestion(question: Question) {
  const all = parse(readRaw());
  const index = all.findIndex((item) => item.id === question.id);
  if (index >= 0) all[index] = question;
  else all.push(question);
  save(all);
}

export function deleteCustomQuestion(id: string) {
  save(parse(readRaw()).filter((question) => question.id !== id));
}

export function createCustomQuestionId() {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Date.now().toString(36);
  return `custom-${random}`;
}
