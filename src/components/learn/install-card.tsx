"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { promptInstall, useInstallState } from "@/lib/pwa";
import { cn } from "@/lib/utils";
import { btnClass, Row } from "./ui";

// 홈 화면 설치 안내: 설치하면 앱처럼 열리고, 한 번 열어 둔 화면은 인터넷이 없어도 열린다.
export function InstallRow() {
  const { standalone, canPrompt, ios } = useInstallState();
  const [message, setMessage] = useState("");
  return (
    <Row className="flex flex-col gap-1">
      <h3 className="text-[15px] font-bold">앱으로 설치</h3>
      {standalone ? (
        <p className="text-sm text-stu-sub">홈 화면에 설치된 앱으로 열고 있어요.</p>
      ) : (
        <>
          <p className="text-[12.5px] leading-[1.5] text-stu-sub">
            홈 화면에 설치하면 앱처럼 바로 열리고, 인터넷이 없어도 공부할 수 있어요.
          </p>
          {canPrompt ? (
            <button
              type="button"
              className={cn(btnClass("secondary"), "mt-1.5 min-h-10 text-sm")}
              onClick={async () => {
                const outcome = await promptInstall();
                setMessage(outcome === "accepted" ? "설치했어요! 홈 화면에서 열어 보세요." : "다음에 설치해도 돼요.");
              }}
            >
              <Download className="size-4" />
              홈 화면에 설치하기
            </button>
          ) : ios ? (
            <ol className="list-decimal pl-5 text-[13.5px] leading-6">
              <li>사파리 아래(또는 위)의 <b>공유 버튼(□↑)</b>을 눌러요.</li>
              <li><b>홈 화면에 추가</b>를 골라요.</li>
            </ol>
          ) : (
            <p className="text-[13.5px] leading-6">브라우저 메뉴(⋮)에서 <b>앱 설치</b> 또는 <b>홈 화면에 추가</b>를 골라요.</p>
          )}
          {message ? <p className="text-[12.5px]">{message}</p> : null}
        </>
      )}
    </Row>
  );
}
