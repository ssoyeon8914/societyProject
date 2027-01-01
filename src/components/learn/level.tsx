"use client";

import { createContext, useContext } from "react";
import type { Level } from "@/lib/progress";

// 학생 화면 테마(el: 초등·밝게, hs: 중고등·차분하게). 캐릭터·별·지도·말투가 달라진다.
export const LevelContext = createContext<Level>("el");

export function useLevel() {
  return useContext(LevelContext);
}
