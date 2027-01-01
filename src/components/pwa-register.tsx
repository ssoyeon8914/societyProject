"use client";

import { useEffect } from "react";
import { listenForInstall } from "@/lib/pwa";

// 서비스 워커를 등록하고 설치 창 이벤트를 받아 둔다(배포 빌드에서만).
export function PwaRegister() {
  useEffect(() => {
    listenForInstall();
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);
  return null;
}
