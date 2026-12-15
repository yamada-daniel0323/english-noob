"use client";

import { useState, useEffect } from "react";
import {
  Settings as SettingsIcon,
  Key,
  Volume2,
  Trash2,
  CheckCircle2,
  Eye,
  EyeOff,
  Sparkles,
} from "lucide-react";
import { AppSettings } from "@/types";
import { getAppSettings, saveAppSettings, DEFAULT_SETTINGS } from "@/lib/settings";
import { clearChatHistory } from "@/lib/storage";
import { speakEnglishText } from "@/lib/speech";

export default function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [showApiKey, setShowApiKey] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [isTestingKey, setIsTestingKey] = useState(false);
  const [keyTestResult, setKeyTestResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    setSettings(getAppSettings());
  }, []);

  const testApiKeyConnection = async () => {
    if (!settings.geminiApiKey.trim()) return;
    setIsTestingKey(true);
    setKeyTestResult(null);

    try {
      const res = await fetch("/api/test-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: settings.geminiApiKey.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setKeyTestResult({ success: true, message: data.message });
      } else {
        setKeyTestResult({ success: false, message: data.error || "接続失敗" });
      }
    } catch (e: any) {
      setKeyTestResult({ success: false, message: e.message || "通信エラー" });
    } finally {
      setIsTestingKey(false);
    }
  };

  const handleChange = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    saveAppSettings(updated);
    triggerSaved();
  };

  const triggerSaved = () => {
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  // 音声テスト
  const testSpeech = () => {
    speakEnglishText("Hello! This is a clear native English voice.", settings);
  };

  // チャット履歴クリア
  const handleClearChat = async () => {
    if (confirm("チャット履歴をすべて削除してリセットしますか？")) {
      await clearChatHistory();
      setResetMessage("チャット履歴をリセットしました");
      setTimeout(() => setResetMessage(null), 3000);
    }
  };

  // 単語帳クリア
  const handleClearVocab = () => {
    if (confirm("ストックした単語帳データをすべて削除しますか？（元に戻せません）")) {
      localStorage.removeItem("english_noob_vocab_v1");
      setResetMessage("単語帳データをリセットしました");
      setTimeout(() => setResetMessage(null), 3000);
    }
  };

  return (
    <div className="flex-1 bg-slate-50/60 py-8 dark:bg-slate-950">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        {/* ヘッダー */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-5 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white dark:bg-white dark:text-slate-900">
              <SettingsIcon className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">設定</h1>
              <p className="text-xs text-slate-500">AIの動作、音声読み上げ、データ管理をカスタマイズします</p>
            </div>
          </div>

          {isSaved && (
            <div className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 animate-in fade-in">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>保存完了</span>
            </div>
          )}
        </div>

        {resetMessage && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3 text-xs font-semibold text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
            {resetMessage}
          </div>
        )}

        <div className="mt-6 space-y-6">
          {/* セクション1: 音声設定 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white">
                <Volume2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-sm font-bold">音声読み上げ設定</h2>
              </div>
              <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                <Sparkles className="h-3 w-3" />
                クリアなネイティブ音声（YouTube同等音質）
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              OSの機械音声（ナレーター）ではなく、YouTubeや動画と同じブラウザ標準オーディオでクリアな英語音声を再生します。
            </p>

            <div className="mt-5 space-y-4">
              {/* 読み上げ速度 */}
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">読み上げ速度</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">{settings.speechRate}x</span>
                </div>
                <div className="mt-2 flex gap-2">
                  {[0.8, 0.9, 1.0, 1.2].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => handleChange("speechRate", rate)}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                        settings.speechRate === rate
                          ? "bg-indigo-600 text-white shadow-xs"
                          : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {rate}x {rate === 0.9 && "(推奨)"}
                    </button>
                  ))}
                </div>
              </div>

              {/* テスト再生 */}
              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={settings.autoSpeakAiReplies}
                    onChange={(e) => handleChange("autoSpeakAiReplies", e.target.checked)}
                    className="h-4 w-4 rounded text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    AIが返答した時に自動で英語を読み上げる
                  </span>
                </label>

                <button
                  type="button"
                  onClick={testSpeech}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>音声をテスト</span>
                </button>
              </div>
            </div>
          </div>

          {/* セクション2: AI & API設定 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white">
              <Key className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-sm font-bold">AIエンジン & APIキー</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Google Gemini APIキーを入力すると、本物のAIによる対話と添削が利用できます。未入力時は無料スマートモックが動作します。
            </p>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Gemini API Key
              </label>
              <div className="mt-1.5 relative flex items-center">
                <input
                  type={showApiKey ? "text" : "password"}
                  value={settings.geminiApiKey}
                  onChange={(e) => {
                    handleChange("geminiApiKey", e.target.value);
                    setKeyTestResult(null);
                  }}
                  placeholder="AIzaSy... （空欄なら無料モックが動作します）"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-3.5 pr-10 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {/* APIテストボタンと結果表示 */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={isTestingKey || !settings.geminiApiKey.trim()}
                  onClick={testApiKeyConnection}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                  <span>{isTestingKey ? "接続テスト中..." : "APIキーの接続テスト"}</span>
                </button>

                <a
                  href="https://aistudio.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-indigo-600 underline hover:text-indigo-500 dark:text-indigo-400"
                >
                  Google AI Studio で無料キーを取得 →
                </a>
              </div>

              {keyTestResult && (
                <div
                  className={`mt-2.5 rounded-xl border p-2.5 text-xs font-medium leading-relaxed ${
                    keyTestResult.success
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                      : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                  }`}
                >
                  {keyTestResult.success ? "✅ " : "❌ "}
                  {keyTestResult.message}
                </div>
              )}
            </div>

            {/* AIレベル & 添削の厳しさ */}
            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2 dark:border-slate-800">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  会話の難易度
                </label>
                <select
                  value={settings.aiLevel}
                  onChange={(e) => handleChange("aiLevel", e.target.value as AppSettings["aiLevel"])}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="beginner">🌱 初心者（簡単な単語と短い文）</option>
                  <option value="intermediate">🌿 中級者（自然な日常会話）</option>
                  <option value="advanced">🌳 上級者（表現豊かで実践的な英語）</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  添削の厳しさ
                </label>
                <select
                  value={settings.correctionStrictness}
                  onChange={(e) => handleChange("correctionStrictness", e.target.value as AppSettings["correctionStrictness"])}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="balanced">⚖️ 標準（明らかなミスをやさしく解説）</option>
                  <option value="strict">🔍 厳格（不自然なニュアンスも細かくチェック）</option>
                  <option value="casual">💬 会話優先（通じればOK、大きなミスのみ）</option>
                </select>
              </div>
            </div>
          </div>

          {/* セクション3: データ管理 */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white">
              <Trash2 className="h-4 w-4 text-rose-500" />
              <h2 className="text-sm font-bold">データ管理</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              ブラウザに保存されている履歴や単語データをリセットできます。
            </p>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleClearChat}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                <span>チャット履歴を全削除</span>
              </button>

              <button
                type="button"
                onClick={handleClearVocab}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50/50 px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-100/70 dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-400"
              >
                <span>単語帳データを全削除</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
