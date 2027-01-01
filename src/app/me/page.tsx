import type { Metadata } from "next";
import { GrowthPage } from "@/components/learn/growth-page";

export const metadata: Metadata = { title: "나의 성장" };

export default function MePage() {
  return <GrowthPage />;
}
