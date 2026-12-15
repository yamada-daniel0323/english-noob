"use client";

import { AppSettings } from "@/types";

let currentAudio: HTMLAudioElement | null = null;

export function speakEnglishText(text: string, settings?: AppSettings | null): void {
  if (typeof window === "undefined") return;

  const trimmed = text.trim();
  if (!trimmed) return;

  // 既存の再生があれば停止
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  // 1. YouTubeや動画と同じHTML5 Audioを使って、自然なネイティブ音声を再生
  const audioUrl = `/api/tts?text=${encodeURIComponent(trimmed)}`;
  const audio = new Audio(audioUrl);
  currentAudio = audio;

  // 速度設定の反映
  if (settings?.speechRate) {
    audio.playbackRate = settings.speechRate;
  }

  audio.play().catch((err) => {
    console.warn("HTML Audio play failed, falling back to Web Speech API:", err);

    // フォールバック: 万一ネットワークが不通の場合はブラウザのSpeechSynthesis
    if ("speechSynthesis" in window) {
      const utterance = new SpeechSynthesisUtterance(trimmed);
      utterance.lang = settings?.accent || "en-US";
      utterance.rate = settings?.speechRate || 0.9;
      window.speechSynthesis.speak(utterance);
    }
  });
}
