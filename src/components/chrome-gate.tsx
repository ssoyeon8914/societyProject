"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

// 학생 학습 화면(/learn)에서는 교사용 머리말·바닥글을 숨겨 문제에만 집중하게 한다.
export function ChromeGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (/\/learn\/?$/.test(pathname)) return null;
  return children;
}
