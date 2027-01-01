import type { MetadataRoute } from "next";

// 정적 배포에서도 빌드할 때 한 번 만들어 out/manifest.webmanifest로 나간다.
export const dynamic = "force-static";

/** 홈 화면에 설치하는 웹앱 정보(PWA). 학생 홈에서 시작한다. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "사회 탐험 · 초등 사회",
    short_name: "사회 탐험",
    description: "초등 사회 3~6학년 스테이지 학습과 단원 평가",
    lang: "ko",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f5f7fb",
    theme_color: "#2f6fed",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
