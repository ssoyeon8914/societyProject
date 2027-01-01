"use client";

import { useEffect } from "react";
import { startSync } from "@/lib/sync";

// 로그인한 기기에서 기록을 자동으로 맞춘다. 로그인하지 않았으면 서버를 부르지 않는다.
export function SyncRunner() {
  useEffect(() => startSync(), []);
  return null;
}
