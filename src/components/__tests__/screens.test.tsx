// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StepBar } from "@/components/learn/ui";
import { QuestionFigure } from "@/components/question-figure";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("진행 막대(StepBar)", () => {
  it("푼 문제 수를 읽어 주고, 결과마다 칸 색을 달리한다", () => {
    render(<StepBar results={["first", "hint", "miss", null, null]} current={3} />);
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("3");
    expect(bar.getAttribute("aria-label")).toBe("5문제 중 3문제 풀었어요");
    const cells = Array.from(bar.children).map((cell) => cell.className);
    expect(cells[0]).toContain("bg-stu-ok");
    expect(cells[1]).toContain("bg-stu-pri");
    expect(cells[2]).toContain("bg-stu-rev");
    expect(cells[3]).toContain("bg-stu-ink");
    expect(cells[4]).toContain("bg-stu-pri-100");
  });
});

describe("문항 그림", () => {
  it("그림이 있는 문항만 그림을 그린다", () => {
    const { container, rerender } = render(<QuestionFigure questionId="g5-02-q10" />);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("월평균 기온");
    rerender(<QuestionFigure questionId="g5-02-q01" />);
    expect(container.querySelector("figure")).toBeNull();
  });
});

async function sha256(text: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function renderGate() {
  vi.stubEnv("NEXT_PUBLIC_TEACHER_CODE_SHA256", await sha256("test-code"));
  const { TeacherGate } = await import("@/components/teacher-gate");
  render(
    <TeacherGate>
      <p>교사 화면 내용</p>
    </TeacherGate>,
  );
}

describe("교사 화면 문(TeacherGate)", () => {
  it("틀린 코드는 막고 알려 준다", async () => {
    await renderGate();
    fireEvent.change(screen.getByLabelText("입장 코드"), { target: { value: "wrong" } });
    fireEvent.click(screen.getByRole("button", { name: "들어가기" }));
    expect(await screen.findByText("입장 코드가 맞지 않아요.")).toBeTruthy();
    expect(screen.queryByText("교사 화면 내용")).toBeNull();
  });

  it("맞는 코드면 내용을 보여 주고 세션에 기억한다", async () => {
    await renderGate();
    fireEvent.change(screen.getByLabelText("입장 코드"), { target: { value: " test-code " } });
    fireEvent.click(screen.getByRole("button", { name: "들어가기" }));
    expect(await screen.findByText("교사 화면 내용")).toBeTruthy();
    expect(window.sessionStorage.getItem("sahoe-teacher-ok")).toBe("1");
  });
});
