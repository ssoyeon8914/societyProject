import type { Metadata } from "next";
import { ReviewPage } from "@/components/learn/review-page";

export const metadata: Metadata = { title: "오답 노트" };

export default function Review() {
  return <ReviewPage />;
}
