import type { Metadata } from "next";
import { AdminPage } from "@/components/learn/admin-page";

export const metadata: Metadata = { title: "계정 관리", robots: { index: false } };

export default function Page() {
  return <AdminPage />;
}
