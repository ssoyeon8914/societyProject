import { UNITS } from "@/data/curriculum";
import type { ReactNode } from "react";

export function generateStaticParams() {
  return UNITS.map((unit) => ({ unitId: unit.id }));
}

export default function UnitLayout({ children }: { children: ReactNode }) {
  return children;
}
