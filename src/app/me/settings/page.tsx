import type { Metadata } from "next";
import { SettingsPage } from "@/components/learn/settings-page";

export const metadata: Metadata = { title: "설정" };

export default function MeSettingsPage() {
  return <SettingsPage />;
}
