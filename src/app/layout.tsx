import type { Metadata } from "next";
import { Noto_Sans_KR, Noto_Serif_KR } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { ChromeGate } from "@/components/chrome-gate";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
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
  title: {
    default: "초등 사회 단원평가 준비실",
    template: "%s · 초등 사회 단원평가 준비실",
  },
  description:
    "2022 개정 교육과정 초등 사회 3~6학년 단원별로 단원평가를 구성하고, 미리보기·정답지·연습 풀이를 준비합니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${sans.variable} ${serif.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground">
        <TooltipProvider>
          <ChromeGate>
            <SiteHeader />
          </ChromeGate>
          <div className="flex flex-1 flex-col">{children}</div>
          <ChromeGate>
            <SiteFooter />
          </ChromeGate>
          <Toaster />
        </TooltipProvider>
      </body>
    </html>
  );
}
