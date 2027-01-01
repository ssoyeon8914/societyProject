import type { Metadata } from "next";
import { LoginPage } from "@/components/learn/login-page";

export const metadata: Metadata = { title: "로그인", robots: { index: false } };

export default function Page() {
  return <LoginPage />;
}
