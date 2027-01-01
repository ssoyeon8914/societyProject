import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getUnit } from "@/data/curriculum";
import { LearnApp } from "@/components/learn/learn-app";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ unitId: string }>;
}): Promise<Metadata> {
  const { unitId } = await params;
  return { title: `${getUnit(unitId)?.title ?? "단원"} 스테이지` };
}

export default async function LearnPage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;
  const unit = getUnit(unitId);
  if (!unit) notFound();
  return (
    <Suspense
      fallback={
        <div className="stu flex min-h-dvh items-center justify-center text-sm text-stu-sub">
          불러오는 중이에요.
        </div>
      }
    >
      <LearnApp unit={unit} />
    </Suspense>
  );
}
