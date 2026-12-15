"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  BookOpen,
  Search,
  CheckCircle2,
  Volume2,
  Trash2,
  Plus,
  MessageSquare,
  ChevronDown,
} from "lucide-react";
import { ExtractedVocabItem, AppSettings } from "@/types";
import {
  getVocabItems,
  toggleVocabMastered,
  deleteVocabItem,
  saveVocabItem,
} from "@/lib/storage";
import { getAppSettings } from "@/lib/settings";
import { speakEnglishText } from "@/lib/speech";

type SortOption = "date_desc" | "date_asc" | "alpha_asc" | "alpha_desc";
type FilterOption = "all" | "learning" | "mastered";

export default function VocabularyPage() {
  const [items, setItems] = useState<ExtractedVocabItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("date_desc");
  const [filterBy, setFilterBy] = useState<FilterOption>("all");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [settings, setSettings] = useState<AppSettings | null>(null);

  // フォーム用
  const [newCorrected, setNewCorrected] = useState("");
  const [newOriginal, setNewOriginal] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [newContext, setNewContext] = useState("");

  useEffect(() => {
    loadVocab();
    setSettings(getAppSettings());
  }, []);

  const loadVocab = async () => {
    const list = await getVocabItems();
    setItems(list);
  };

  const speakText = (text: string) => {
    speakEnglishText(text, settings);
  };

  const handleToggleMastered = async (item: ExtractedVocabItem) => {
    const nextStatus = await toggleVocabMastered(item.id, item.mastered);
    setItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, mastered: nextStatus } : it))
    );

    if (nextStatus) {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.8 },
      });
    }
  };

  const handleDelete = async (id: string, word: string) => {
    if (confirm(`「${word}」を単語帳から削除しますか？`)) {
      await deleteVocabItem(id);
      setItems((prev) => prev.filter((it) => it.id !== id));
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCorrected.trim() || !newMeaning.trim()) return;

    await saveVocabItem({
      corrected: newCorrected.trim(),
      original: newOriginal.trim() || newCorrected.trim(),
      meaning: newMeaning.trim(),
      contextSentence: newContext.trim() || "手動登録した単語",
      note: "手動追加",
      mastered: false,
    });

    setNewCorrected("");
    setNewOriginal("");
    setNewMeaning("");
    setNewContext("");
    setIsAddModalOpen(false);
    await loadVocab();
  };

  const filteredAndSortedItems = items
    .filter((item) => {
      if (filterBy === "learning" && item.mastered) return false;
      if (filterBy === "mastered" && !item.mastered) return false;

      if (!searchQuery.trim()) return true;
      const query = searchQuery.toLowerCase();
      return (
        item.corrected.toLowerCase().includes(query) ||
        item.original.toLowerCase().includes(query) ||
        item.meaning.toLowerCase().includes(query) ||
        item.contextSentence.toLowerCase().includes(query)
      );
    })
    .sort((a, b) => {
      if (sortBy === "date_desc") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === "date_asc") {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === "alpha_asc") return a.corrected.localeCompare(b.corrected);
      if (sortBy === "alpha_desc") return b.corrected.localeCompare(a.corrected);
      return 0;
    });

  const totalCount = items.length;
  const masteredCount = items.filter((it) => it.mastered).length;
  const progressPercent = totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0;

  return (
    <div className="flex-1 bg-slate-50/50 py-8 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        {/* ヘッダー */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                マイ単語帳
              </h1>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {totalCount} 語ストック
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500">チャットで間違えた単語やホバーから追加した単語をここで復習できます</p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              <Plus className="h-4 w-4" />
              <span>単語を手動追加</span>
            </button>

            <Link
              href="/chat"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
              <span>チャットへ行く</span>
            </Link>
          </div>
        </div>

        {/* 進捗バー（ミニマル） */}
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <span>進捗: <strong className="text-slate-900 dark:text-white">{masteredCount}</strong> / {totalCount} 語 達成</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <span className="font-semibold text-emerald-600">{progressPercent}%</span>
        </div>

        {/* コントロール（検索・フィルタ・ソート） */}
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="単語や意味で検索..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-slate-200 bg-white p-0.5 text-xs dark:border-slate-800 dark:bg-slate-900">
              <button
                onClick={() => setFilterBy("all")}
                className={`rounded-lg px-2.5 py-1 ${
                  filterBy === "all" ? "bg-slate-100 font-bold text-slate-900 dark:bg-slate-800 dark:text-white" : "text-slate-500"
                }`}
              >
                すべて
              </button>
              <button
                onClick={() => setFilterBy("learning")}
                className={`rounded-lg px-2.5 py-1 ${
                  filterBy === "learning" ? "bg-slate-100 font-bold text-slate-900 dark:bg-slate-800 dark:text-white" : "text-slate-500"
                }`}
              >
                要復習
              </button>
              <button
                onClick={() => setFilterBy("mastered")}
                className={`rounded-lg px-2.5 py-1 ${
                  filterBy === "mastered" ? "bg-slate-100 font-bold text-slate-900 dark:bg-slate-800 dark:text-white" : "text-slate-500"
                }`}
              >
                覚えた
              </button>
            </div>

            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="並び順"
                className="appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-7 text-xs text-slate-700 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
              >
                <option value="date_desc">新しい順</option>
                <option value="date_asc">古い順</option>
                <option value="alpha_asc">アルファベット順</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
            </div>
          </div>
        </div>

        {/* 単語一覧リスト */}
        <div className="mt-5 space-y-2.5">
          {filteredAndSortedItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center text-xs text-slate-400 dark:border-slate-800 dark:bg-slate-900">
              該当する単語がありません
            </div>
          ) : (
            filteredAndSortedItems.map((item) => (
              <div
                key={item.id}
                className={`flex flex-col gap-2 rounded-xl border p-4 transition-all sm:flex-row sm:items-center sm:justify-between shadow-2xs ${
                  item.mastered
                    ? "border-slate-200 border-l-4 border-l-emerald-500 bg-white/90 dark:border-slate-800 dark:bg-slate-900/90"
                    : "border-slate-200 border-l-4 border-l-amber-500 bg-white dark:border-slate-800 dark:bg-slate-900"
                }`}
              >
                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className={`text-lg sm:text-xl font-black ${item.mastered ? "text-emerald-700 dark:text-emerald-400" : "text-slate-900 dark:text-white"}`}>
                      {item.corrected}
                    </span>
                    <button
                      onClick={() => speakText(item.corrected)}
                      className="text-slate-400 hover:text-slate-700 p-1 rounded-md"
                      title="発音を聞く"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>

                    {item.mastered ? (
                      <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        ✓ 習得済み
                      </span>
                    ) : (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                        要復習
                      </span>
                    )}

                    {item.original && item.original !== item.corrected && (
                      <span className="text-xs text-rose-500 font-medium">
                        (ミス時: {item.original})
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{item.meaning}</p>
                  
                  {item.contextSentence && (
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 italic">
                      &ldquo;{item.contextSentence}&rdquo;
                    </p>
                  )}
                </div>

                {/* 右側アクション */}
                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs sm:text-sm select-none">
                    <input
                      type="checkbox"
                      checked={item.mastered}
                      onChange={() => handleToggleMastered(item)}
                      className="h-4 w-4 rounded text-emerald-600 cursor-pointer"
                    />
                    <span className={item.mastered ? "font-bold text-emerald-600" : "text-slate-500"}>
                      {item.mastered ? "覚えた！" : "覚えたらチェック"}
                    </span>
                  </label>

                  <button
                    onClick={() => handleDelete(item.id, item.corrected)}
                    className="text-slate-300 hover:text-rose-500 p-1"
                    title="削除"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 手動追加モーダル */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">単語を手動追加</h3>
            <form onSubmit={handleAddSubmit} className="mt-3 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">正しい単語</label>
                <input
                  type="text"
                  required
                  placeholder="例: night"
                  value={newCorrected}
                  onChange={(e) => setNewCorrected(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">間違えた形（任意）</label>
                <input
                  type="text"
                  placeholder="例: nigth"
                  value={newOriginal}
                  onChange={(e) => setNewOriginal(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">日本語の意味</label>
                <input
                  type="text"
                  required
                  placeholder="例: 夜、晩"
                  value={newMeaning}
                  onChange={(e) => setNewMeaning(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400">例文（任意）</label>
                <input
                  type="text"
                  placeholder="例: I had a great dinner last night."
                  value={newContext}
                  onChange={(e) => setNewContext(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-400"
                >
                  キャンセル
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  追加
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
