"use client";

import { useSyncExternalStore } from "react";
import { Square, Volume2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLevel } from "./level";

// 브라우저 음성 합성으로 읽어 준다. 한 번에 하나만 읽고, 지원하지 않는 브라우저에서는 버튼을 숨긴다.
let speakingId: string | null = null;
const listeners = new Set<() => void>();

function setSpeaking(id: string | null) {
  speakingId = id;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function supported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

// 이모지는 소리로 읽으면 어색해서 뺀다.
const stripEmoji = (text: string) => text.replace(/\p{Extended_Pictographic}|️/gu, "");

export function speak(id: string, text: string, rate = 1) {
  if (!supported()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(stripEmoji(text));
  utterance.lang = "ko-KR";
  const voice = synth.getVoices().find((item) => item.lang.toLowerCase().startsWith("ko"));
  if (voice) utterance.voice = voice;
  utterance.rate = rate;
  const done = () => {
    if (speakingId === id) setSpeaking(null);
  };
  utterance.onend = done;
  utterance.onerror = done;
  setSpeaking(id);
  synth.speak(utterance);
}

export function stopSpeaking() {
  if (supported()) window.speechSynthesis.cancel();
  if (speakingId !== null) setSpeaking(null);
}

export function SpeakButton({ id, text, className }: { id: string; text: string; className?: string }) {
  const canSpeak = useSyncExternalStore(subscribe, supported, () => false);
  const active = useSyncExternalStore(subscribe, () => speakingId, () => null) === id;
  const level = useLevel();
  if (!canSpeak) return null;
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        if (active) stopSpeaking();
        else speak(id, text, level === "el" ? 0.9 : 1);
      }}
      aria-label={active ? "읽기 멈추기" : "소리로 듣기"}
      aria-pressed={active}
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full border transition-colors",
        active
          ? "border-stu-pri bg-stu-pri text-white"
          : "border-stu-line bg-stu-surf text-stu-pri hover:border-stu-pri",
        className,
      )}
    >
      {active ? <Square className="size-3.5 fill-current" /> : <Volume2 className="size-4.5" />}
    </button>
  );
}
