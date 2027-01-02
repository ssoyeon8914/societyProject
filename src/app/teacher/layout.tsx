import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { TeacherGate } from "@/components/teacher-gate";

// 교사 화면 공통 틀: 교사 머리말 + 입장 코드 문. 색 규칙은 학생 화면(.stu)과 같다.
export default function TeacherLayout({ children }: { children: ReactNode }) {
  return (
    <div className="stu flex flex-1 flex-col">
      <SiteHeader />
      <div className="flex flex-1 flex-col">
        <TeacherGate>{children}</TeacherGate>
      </div>
      <SiteFooter />
    </div>
  );
}
