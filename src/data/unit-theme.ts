import type { CSSProperties } from "react";
import { getUnitsByGrade } from "@/data/curriculum";
import type { Grade, Unit } from "@/lib/types";

// 단원 색: 학년마다 단원 순서대로 같은 여섯 색을 쓴다(한 학년은 최대 6개 단원이라 겹치지 않는다).
// tint는 글자가 올라가는 옅은 바탕, fill은 그림 바탕, deep은 차분한 화면의 왼쪽 색 띠.
export const UNIT_COLORS = [
  { tint: "#ffdccb", fill: "#ffb592", deep: "#e9855c" },
  { tint: "#d3eaf8", fill: "#a9d8f0", deep: "#5aa3cc" },
  { tint: "#ffebb0", fill: "#ffe08a", deep: "#dcaa2c" },
  { tint: "#e5defa", fill: "#cfc3f5", deep: "#8d7bd0" },
  { tint: "#d2f1dd", fill: "#bdebd0", deep: "#4fae78" },
  { tint: "#fcdde4", fill: "#fbd0d9", deep: "#dd7f95" },
] as const;

export function unitColor(unit: Unit) {
  const order = getUnitsByGrade(unit.grade as Grade).findIndex((item) => item.id === unit.id);
  return UNIT_COLORS[Math.max(0, order) % UNIT_COLORS.length];
}

// 이 스타일을 준 요소 안에서 .unit-tint, .unit-band가 그 단원 색이 된다(globals.css).
export function unitStyle(unit: Unit) {
  const { tint, deep } = unitColor(unit);
  return { "--unit-tint": tint, "--unit-deep": deep } as CSSProperties;
}
