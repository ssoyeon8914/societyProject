import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { TeacherGate } from "@/components/teacher-gate";

// 교사 화면 공통 틀: 교사 머리말 + 입장 코드 문
export default function TeacherLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <div className="flex flex-1 flex-col">
        <TeacherGate>{children}</TeacherGate>
      </div>
      <SiteFooter />
    </>
  );
}
