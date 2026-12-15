"use client";

import { useState } from "react";
import { Volume2, Plus, Check, Award, AlertCircle, Sparkles } from "lucide-react";
import { speakEnglishText } from "@/lib/speech";
import { saveVocabItem } from "@/lib/storage";
import { ExtractedVocabItem } from "@/types";

export type WordStatus = "mastered" | "review" | "new" | "normal";

interface HoverWordProps {
  text: string;
  glossary?: Record<string, string>;
  vocabList?: ExtractedVocabItem[];
  newWords?: string[]; // 今回新しくストックされた単語
  className?: string;
  onAddedToVocab?: (word: string) => void;
}

const translationCache: Record<string, string> = {};

export function HoverWordText({
  text,
  glossary = {},
  vocabList = [],
  newWords = [],
  className = "",
  onAddedToVocab,
}: HoverWordProps) {
  // 単語と記号に分割
  const tokens = text.split(/([a-zA-Z0-9'-]+|\s+|[^\w\s])/g).filter(Boolean);

  // 単語ステータスマップの作成
  const statusMap = new Map<string, WordStatus>();
  const normalizedNewWords = new Set(newWords.map((w) => w.toLowerCase().trim()));

  for (const item of vocabList) {
    const key = item.corrected.toLowerCase().trim();
    if (item.mastered) {
      statusMap.set(key, "mastered");
    } else {
      statusMap.set(key, "review");
    }
  }

  for (const nw of normalizedNewWords) {
    if (!statusMap.has(nw) || statusMap.get(nw) === "review") {
      statusMap.set(nw, "new");
    }
  }

  return (
    <span className={`inline leading-relaxed ${className}`}>
      {tokens.map((token, idx) => {
        const isWord = /^[a-zA-Z0-9'-]+$/.test(token) && token.length > 1;
        if (!isWord) {
          return <span key={idx}>{token}</span>;
        }

        const cleanToken = token.toLowerCase().replace(/[^a-z0-9'-]/g, "");
        const status = statusMap.get(cleanToken) || "normal";

        return (
          <SingleWord
            key={idx}
            word={token}
            status={status}
            glossary={glossary}
            contextSentence={text}
            onAddedToVocab={onAddedToVocab}
          />
        );
      })}
    </span>
  );
}

function SingleWord({
  word,
  status,
  glossary,
  contextSentence,
  onAddedToVocab,
}: {
  word: string;
  status: WordStatus;
  glossary: Record<string, string>;
  contextSentence: string;
  onAddedToVocab?: (word: string) => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [translation, setTranslation] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  const cleanWord = word.toLowerCase().replace(/[^a-z0-9'-]/g, "");

  const handleMouseEnter = async () => {
    setIsHovered(true);

    if (glossary && (glossary[cleanWord] || glossary[word])) {
      setTranslation(glossary[cleanWord] || glossary[word]);
      return;
    }

    if (translationCache[cleanWord]) {
      setTranslation(translationCache[cleanWord]);
      return;
    }

    if (!translation && !isLoading) {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/translate-word?word=${encodeURIComponent(cleanWord)}`);
        if (res.ok) {
          const data = await res.json();
          if (data.translation) {
            translationCache[cleanWord] = data.translation;
            setTranslation(data.translation);
          }
        }
      } catch {
        // ignore
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
  };

  const handleSpeak = (e: React.MouseEvent) => {
    e.stopPropagation();
    speakEnglishText(word);
  };

  const handleAddToVocab = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!translation || isAdded) return;

    await saveVocabItem({
      corrected: word,
      original: word,
      meaning: translation,
      contextSentence: contextSentence,
      note: "チャットから単語登録",
      mastered: false,
    });

    setIsAdded(true);
    if (onAddedToVocab) {
      onAddedToVocab(word);
    }
    setTimeout(() => setIsAdded(false), 3000);
  };

  // ステータスに応じた色付けスタイル
  let statusClass = "cursor-pointer rounded-xs transition-colors ";
  let statusBadge = null;

  if (status === "mastered") {
    // 習得済み: エメラルドグリーン
    statusClass += "text-emerald-700 dark:text-emerald-400 font-semibold underline decoration-emerald-500/50 decoration-2 underline-offset-4 hover:bg-emerald-50 dark:hover:bg-emerald-950/40";
    statusBadge = (
      <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-950/70 border border-emerald-800/60 px-1.5 py-0.2 rounded">
        <Award className="h-3 w-3 text-emerald-400" />
        <span>習得済み</span>
      </span>
    );
  } else if (status === "review") {
    // 間違えた単語 / 要復習: アンバー/コーラル
    statusClass += "text-amber-700 dark:text-amber-400 font-semibold underline decoration-amber-500/60 decoration-2 underline-offset-4 hover:bg-amber-50 dark:hover:bg-amber-950/40";
    statusBadge = (
      <span className="flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-950/70 border border-amber-800/60 px-1.5 py-0.2 rounded">
        <AlertCircle className="h-3 w-3 text-amber-400" />
        <span>要復習（ミス）</span>
      </span>
    );
  } else if (status === "new") {
    // 新出単語: スカイブルー
    statusClass += "text-sky-700 dark:text-sky-400 font-semibold underline decoration-sky-500/60 decoration-2 underline-offset-4 hover:bg-sky-50 dark:hover:bg-sky-950/40";
    statusBadge = (
      <span className="flex items-center gap-1 text-[10px] font-bold text-sky-400 bg-sky-950/70 border border-sky-800/60 px-1.5 py-0.2 rounded">
        <Sparkles className="h-3 w-3 text-sky-400" />
        <span>新出単語</span>
      </span>
    );
  } else {
    // 通常単語: モノトーン
    statusClass += "hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100 decoration-slate-300 hover:underline underline-offset-4 decoration-dotted";
  }

  return (
    <span
      className="relative inline-block group"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <span className={statusClass}>
        {word}
      </span>

      {/* ホバーポップアップ */}
      {isHovered && (
        <span
          className="absolute bottom-full left-1/2 z-50 mb-1.5 -translate-x-1/2 transform rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-white shadow-xl backdrop-blur-md dark:border-slate-600 dark:bg-slate-800 animate-in fade-in zoom-in-95 pointer-events-auto min-w-[140px] max-w-[220px]"
        >
          {/* 上部: 単語、発音、ステータスバッジ */}
          <span className="flex items-center justify-between gap-1.5 border-b border-slate-700/80 pb-1.5">
            <span className="flex items-center gap-1">
              <span className="font-bold text-xs text-white">{word}</span>
              <button
                onClick={handleSpeak}
                className="p-0.5 text-slate-300 hover:text-white"
                title="発音を聞く"
              >
                <Volume2 className="h-3 w-3" />
              </button>
            </span>
            {statusBadge}
          </span>

          {/* 日本語訳 */}
          <span className="mt-1.5 block text-xs font-semibold text-emerald-300 leading-tight">
            {isLoading ? "翻訳中..." : translation || "意味を検索中..."}
          </span>

          {/* 単語帳に追加ボタン */}
          {status !== "mastered" && translation && (
            <button
              onClick={handleAddToVocab}
              className="mt-2 flex w-full items-center justify-center gap-1 rounded-md bg-slate-800 border border-slate-700 py-1 text-[10px] font-bold text-slate-200 hover:bg-slate-700 hover:text-white transition-colors"
            >
              {isAdded ? (
                <>
                  <Check className="h-2.5 w-2.5 text-emerald-400" />
                  <span className="text-emerald-300">追加しました！</span>
                </>
              ) : status === "review" ? (
                <>
                  <Check className="h-2.5 w-2.5 text-amber-400" />
                  <span>単語帳に保存済み</span>
                </>
              ) : (
                <>
                  <Plus className="h-2.5 w-2.5" />
                  <span>単語帳に追加</span>
                </>
              )}
            </button>
          )}

          {/* 吹き出し矢印 */}
          <span className="absolute -bottom-1 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-slate-900 border-r border-b border-slate-700 dark:bg-slate-800 dark:border-slate-600" />
        </span>
      )}
    </span>
  );
}
