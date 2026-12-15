"use client";

import { AppSettings } from "@/types";

const SETTINGS_STORAGE_KEY = "english_noob_settings_v1";

export const DEFAULT_SETTINGS: AppSettings = {
  geminiApiKey: "",
  aiLevel: "beginner",
  correctionStrictness: "balanced",
  speechRate: 0.9,
  autoSpeakAiReplies: false,
  accent: "en-US",
};

export function getAppSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
  if (!raw) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveAppSettings(settings: AppSettings): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}
