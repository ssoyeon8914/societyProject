import type { Metadata } from "next";
import { StudyHome } from "@/components/learn/study-home";

export const metadata: Metadata = { title: "학생 공부방" };

export default function StudyPage() {
  return <StudyHome />;
}
