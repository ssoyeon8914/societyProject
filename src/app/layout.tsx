import type { Metadata } from "next";
import { Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { PwaRegister } from "@/components/pwa-register";
import { SyncRunner } from "@/components/sync-runner";
import "./globals.css";

const sans = Noto_Sans_KR({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const serif = Noto_Serif_KR({
  variable: "--font-exam-face",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  appleWebApp: { capable: true, title: "사회 탐험", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
  title: {
    default: "사회 탐험 · 초등 사회",
    template: "%s · 사회 탐험",
  },
  description:
    "2022 개정 교육과정 초등 사회 3~6학년 단원별로 스테이지 학습과 단원 평가를 하고, 선생님은 평가지·정답지를 준비합니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${sans.variable} ${serif.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <TooltipProvider>
          <div className="flex flex-1 flex-col">{children}</div>
          <Toaster />
          <PwaRegister />
          <SyncRunner />
        </TooltipProvider>
      </body>
    </html>
  );
}
