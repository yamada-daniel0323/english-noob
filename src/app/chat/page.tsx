"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Send,
  RotateCcw,
  BookOpen,
  Volume2,
  BookmarkCheck,
  Loader2,
  Settings,
  Sparkles,
  CheckCircle2,
  Award,
  AlertCircle,
  Lightbulb,
  MessageCircleQuestion,
  PenLine,
} from "lucide-react";
import { ChatMessage, ExtractedVocabItem, TopicPrompt } from "@/types";
import {
  getChatMessages,
  saveChatMessage,
  clearChatHistory,
  getVocabItems,
  saveVocabItem,
} from "@/lib/storage";
import { getAppSettings } from "@/lib/settings";
import { speakEnglishText } from "@/lib/speech";
import { HoverWordText } from "@/components/HoverWord";
import { getRandomTopic } from "@/lib/mockEngine";

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [allVocab, setAllVocab] = useState<ExtractedVocabItem[]>([]);
  const [recentVocab, setRecentVocab] = useState<ExtractedVocabItem[]>([]);
  const [recentNewWords, setRecentNewWords] = useState<string[]>([]);
  const [notification, setNotification] = useState<string | null>(null);
  const [welcomeTopic, setWelcomeTopic] = useState<TopicPrompt | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const loadedMsgs = await getChatMessages();
    setMessages(loadedMsgs);
    const loadedVocab = await getVocabItems();
    setAllVocab(loadedVocab);
    setRecentVocab(loadedVocab.slice(0, 6));

    // 初回（メッセージが0件の場合）ウェルカムお題を表示
    if (loadedMsgs.length === 0) {
      setWelcomeTopic(getRandomTopic());
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const speakText = (text: string) => {
    speakEnglishText(text, getAppSettings());
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend ?? inputText).trim();
    if (!text || isLoading) return;

    setInputText("");
    // 初回お題は送信したら非表示に
    setWelcomeTopic(null);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    await saveChatMessage(userMsg);

    setIsLoading(true);

    try {
      const currentSettings = getAppSettings();
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: messages.slice(-4).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          settings: currentSettings,
        }),
      });

      if (!response.ok) throw new Error("応答の取得に失敗しました");

      const data = await response.json();

      if (data.apiErrorNotice) {
        showNotification(data.apiErrorNotice);
      }

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: data.englishReply,
        createdAt: new Date().toISOString(),
        correction: data.correction,
        suggestedReplies: data.suggestedReplies,
        nextTopic: data.nextTopic,
        wordGlossary: data.wordGlossary,
        modelUsed: data.modelUsed,
        isRealAI: data.isRealAI,
      };

      setMessages((prev) => [...prev, aiMsg]);
      await saveChatMessage(aiMsg);

      if (currentSettings.autoSpeakAiReplies) {
        speakText(data.englishReply);
      }

      // 今回の返答で新出・抽出された単語の処理
      const newExtractedWords: string[] = [];
      if (data.correction?.hasError && data.correction.extractedItems?.length > 0) {
        let addedCount = 0;
        for (const item of data.correction.extractedItems) {
          await saveVocabItem({
            original: item.original,
            corrected: item.corrected,
            meaning: item.meaning,
            note: item.note,
            contextSentence: text,
            mastered: false,
          });
          newExtractedWords.push(item.corrected);
          addedCount++;
        }

        const updatedVocab = await getVocabItems();
        setAllVocab(updatedVocab);
        setRecentVocab(updatedVocab.slice(0, 6));
        setRecentNewWords(newExtractedWords);

        showNotification(
          `「${data.correction.extractedItems[0].corrected}」など ${addedCount}件を単語帳に追加しました`
        );
      }
    } catch (err) {
      console.error(err);
      const fallbackAiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: "Sorry, I had trouble answering. Could you try saying that again?",
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, fallbackAiMsg]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 4000);
  };

  const handleResetChat = async () => {
    if (confirm("チャット履歴をリセットしますか？")) {
      await clearChatHistory();
      setMessages([]);
      setWelcomeTopic(getRandomTopic());
    }
  };

  const refreshVocabList = async () => {
    const list = await getVocabItems();
    setAllVocab(list);
    setRecentVocab(list.slice(0, 6));
  };

  const handleTopicTemplateClick = (template: string) => {
    setInputText(template);
    inputRef.current?.focus();
  };

  const quickTestExamples = [
    { label: "スペルミス", text: "I watched movie last nigth." },
    { label: "時制ミス", text: "I go to library yesterday." },
    { label: "表現ミス", text: "I am agree with you!" },
  ];

  // お題カードのレンダリング
  const renderTopicCard = (topic: TopicPrompt, isWelcome: boolean = false) => (
    <div
      className={`rounded-2xl border p-4 sm:p-5 transition-all ${
        isWelcome
          ? "border-indigo-200/80 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/60 shadow-sm dark:border-indigo-900/50 dark:from-indigo-950/30 dark:via-slate-950 dark:to-violet-950/20"
          : "border-slate-200/80 bg-gradient-to-br from-slate-50/80 via-white to-sky-50/40 dark:border-slate-800 dark:from-slate-950/60 dark:via-slate-950 dark:to-sky-950/20"
      }`}
    >
      {isWelcome && (
        <div className="flex items-center gap-2 mb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white dark:bg-indigo-500">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <span className="text-sm font-bold text-indigo-900 dark:text-indigo-200">
              英語チャットへようこそ！ 🎉
            </span>
            <p className="text-[11px] text-indigo-600/70 dark:text-indigo-400/70">
              AIがお題を出すのでそれに答えてみよう
            </p>
          </div>
        </div>
      )}

      <div className="flex items-start gap-3">
        <div className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
          isWelcome
            ? "bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400"
            : "bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400"
        }`}>
          <MessageCircleQuestion className="h-3.5 w-3.5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${
              isWelcome
                ? "text-indigo-500 dark:text-indigo-400"
                : "text-sky-500 dark:text-sky-400"
            }`}>
              {isWelcome ? "最初のお題" : "次のお題"}
            </span>
          </div>

          {/* 日本語のお題説明 */}
          <p className="text-sm font-bold text-slate-900 dark:text-white leading-relaxed">
            {topic.japaneseTopic}
          </p>

          {/* 英語の質問 */}
          <div className="mt-2 flex items-start gap-2 rounded-xl border border-slate-200/80 bg-white/80 p-3 dark:border-slate-800 dark:bg-slate-900/60">
            <Lightbulb className="h-3.5 w-3.5 mt-0.5 shrink-0 text-amber-500" />
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-0.5">
                AIの質問:
              </p>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                {topic.englishQuestion}
              </p>
            </div>
          </div>

          {/* 穴埋めテンプレート */}
          {topic.templateHint && (
            <button
              onClick={() => handleTopicTemplateClick(topic.templateHint!)}
              className="mt-2.5 group flex items-start gap-2 w-full text-left rounded-xl border border-dashed border-slate-300/80 bg-slate-50/60 p-3 hover:border-indigo-400/80 hover:bg-indigo-50/40 dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-indigo-600/60 dark:hover:bg-indigo-950/20 transition-all"
            >
              <PenLine className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-400 group-hover:text-indigo-500 transition-colors" />
              <div>
                <p className="text-[11px] font-semibold text-slate-400 group-hover:text-indigo-500 transition-colors mb-0.5">
                  テンプレートヒント（タップで入力欄にコピー）:
                </p>
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300 leading-relaxed font-mono">
                  {topic.templateHint}
                </p>
              </div>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-1 flex-col bg-slate-50/60 dark:bg-slate-950">
      {/* ストック通知トースト */}
      {notification && (
        <div className="sticky top-14 z-30 flex items-center justify-center bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-md dark:bg-slate-800">
          <BookmarkCheck className="mr-2 h-4 w-4 text-emerald-400" />
          <span>{notification}</span>
          <Link href="/vocabulary" className="ml-4 underline hover:opacity-80">
            単語帳を見る →
          </Link>
        </div>
      )}

      {/* 横幅を広げたゆったりレイアウト (max-w-7xl) */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 px-3 sm:px-6 py-4">
        <div className="flex flex-1 gap-6">
          {/* メインチャット */}
          <div className="flex flex-1 flex-col rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
            {/* ヘッダー（カラー凡例つき） */}
            <div className="flex h-14 items-center justify-between border-b border-slate-100 px-5 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-900 dark:bg-slate-100" />
                  <span className="font-bold text-base text-slate-900 dark:text-white">
                    AI English Tutor
                  </span>
                </div>

                {/* 単語の色分け凡例 */}
                <div className="hidden md:flex items-center gap-3 text-xs border-l border-slate-200 dark:border-slate-800 pl-3">
                  <span className="flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    習得済み
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    要復習（ミス）
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-sky-700 dark:text-sky-400">
                    <span className="h-2 w-2 rounded-full bg-sky-500" />
                    新出単語
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleResetChat}
                  title="チャットをリセット"
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <Link
                  href="/settings"
                  title="設定"
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
                >
                  <Settings className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* タイムライン */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
              {/* 初回ウェルカムお題（メッセージ0件時） */}
              {welcomeTopic && messages.length === 0 && (
                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                  {renderTopicCard(welcomeTopic, true)}
                </div>
              )}

              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                  >
                    {isUser ? (
                      /* ユーザー発言 */
                      <div className="max-w-[90%] sm:max-w-2xl rounded-2xl rounded-tr-xs bg-slate-900 px-5 py-3.5 text-white shadow-2xs dark:bg-slate-100 dark:text-slate-900">
                        <p className="text-base sm:text-lg leading-relaxed font-medium">
                          {msg.content}
                        </p>
                      </div>
                    ) : (
                      /* AI返答 & 添削 */
                      <div className="w-full max-w-3xl space-y-3">
                        <div className="flex items-center gap-2 px-1 text-xs">
                          {msg.isRealAI ? (
                            <span className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                              <Sparkles className="h-3.5 w-3.5 text-slate-500" />
                              Gemini AI ({msg.modelUsed || "2.0-flash"})
                            </span>
                          ) : (
                            <span className="text-slate-400">
                              オフラインモック応答
                            </span>
                          )}
                        </div>

                        {/* 英語返信カード（単語ステータスカラー反映！） */}
                        <div className="rounded-2xl rounded-tl-xs border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-950">
                          <div className="flex items-start justify-between gap-3">
                            <div className="text-base sm:text-lg leading-relaxed text-slate-900 dark:text-slate-100 font-medium">
                              <HoverWordText
                                text={msg.content}
                                glossary={msg.wordGlossary}
                                vocabList={allVocab}
                                newWords={recentNewWords}
                                onAddedToVocab={refreshVocabList}
                              />
                            </div>
                            <button
                              onClick={() => speakText(msg.content)}
                              title="発音を聞く"
                              className="shrink-0 p-2 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg dark:hover:text-slate-200 dark:hover:bg-slate-900 transition-colors"
                            >
                              <Volume2 className="h-5 w-5" />
                            </button>
                          </div>
                        </div>

                        {/* 添削カード */}
                        {msg.correction && (
                          <div
                            className={`rounded-2xl border p-4 sm:p-5 text-sm sm:text-base transition-all ${
                              msg.correction.hasError
                                ? "border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/70"
                                : "border-slate-200 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-950/40"
                            }`}
                          >
                            <div className="flex items-center justify-between font-bold text-slate-900 dark:text-slate-100 pb-2 border-b border-slate-200/80 dark:border-slate-800">
                              <span className="flex items-center gap-2">
                                {msg.correction.hasError ? (
                                  <>
                                    <span className="h-2 w-2 rounded-full bg-slate-900 dark:bg-slate-100" />
                                    <span>添削チェックポイント</span>
                                  </>
                                ) : (
                                  <>
                                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                    <span>ノーミスです！自然な英語です👏</span>
                                  </>
                                )}
                              </span>

                              {msg.correction.hasError && (
                                <span className="rounded bg-slate-200/70 dark:bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                                  {msg.correction.points?.length || 1} 箇所
                                </span>
                              )}
                            </div>

                            {msg.correction.hasError && (
                              <div className="mt-3 space-y-3">
                                {/* 正しい全体の英文 */}
                                <div className="flex items-start gap-3 rounded-xl border border-slate-200/90 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
                                  <span className="text-xs font-bold text-slate-400 shrink-0 pt-0.5">
                                    正しい文:
                                  </span>
                                  <div className="font-semibold text-slate-900 dark:text-white flex-1 leading-relaxed">
                                    <HoverWordText
                                      text={msg.correction.correctedSentence}
                                      glossary={msg.wordGlossary}
                                      vocabList={allVocab}
                                      newWords={recentNewWords}
                                      onAddedToVocab={refreshVocabList}
                                    />
                                  </div>
                                  <button
                                    onClick={() => speakText(msg.correction!.correctedSentence)}
                                    className="text-slate-400 hover:text-slate-800 p-1"
                                    title="正しい英文を発音"
                                  >
                                    <Volume2 className="h-4 w-4" />
                                  </button>
                                </div>

                                {/* 間違えた箇所の「箇条書き」リスト */}
                                <div className="space-y-2 pt-1">
                                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                    間違いの内訳:
                                  </span>

                                  {msg.correction.points && msg.correction.points.length > 0 ? (
                                    <div className="divide-y divide-slate-200/60 dark:divide-slate-800 rounded-xl border border-slate-200/60 bg-white dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
                                      {msg.correction.points.map((pt, pIdx) => (
                                        <div
                                          key={pIdx}
                                          className="p-3 text-xs sm:text-sm flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between"
                                        >
                                          <div className="flex items-center gap-2 font-medium">
                                            {pt.type && (
                                              <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                                                {pt.type}
                                              </span>
                                            )}
                                            <span className="line-through text-rose-500 font-semibold">
                                              {pt.original}
                                            </span>
                                            <span className="text-slate-400">→</span>
                                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                              {pt.corrected}
                                            </span>
                                          </div>

                                          <div className="text-slate-600 dark:text-slate-400 sm:text-right pl-1 sm:pl-4">
                                            {pt.explanation}
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  ) : (
                                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                                      {msg.correction.explanation}
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}

                            {!msg.correction.hasError && msg.correction.explanation && (
                              <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                                {msg.correction.explanation}
                              </p>
                            )}
                          </div>
                        )}

                        {/* 返答候補チップ */}
                        {msg.suggestedReplies && msg.suggestedReplies.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            <span className="text-xs font-semibold text-slate-400 self-center mr-1">
                              返信のヒント:
                            </span>
                            {msg.suggestedReplies.map((replyText, idx) => (
                              <button
                                key={idx}
                                onClick={() => handleSendMessage(replyText)}
                                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs sm:text-sm font-medium text-slate-700 hover:border-slate-400 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                              >
                                {replyText}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* 次のお題カード */}
                        {msg.nextTopic && (
                          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 mt-2">
                            {renderTopicCard(msg.nextTopic)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-center gap-2 text-sm text-slate-400 py-2">
                  <Loader2 className="h-4 w-4 animate-spin text-slate-600" />
                  <span>AIが添削＆返答中...</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* お試し例文 */}
            <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-2 flex items-center gap-2 overflow-x-auto text-xs dark:border-slate-800 dark:bg-slate-900/50">
              <span className="shrink-0 font-semibold text-slate-400">お試し例文:</span>
              {quickTestExamples.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => setInputText(ex.text)}
                  className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-slate-700 hover:border-slate-400 hover:text-slate-900 border border-slate-200 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 font-medium transition-colors"
                >
                  <span className="text-slate-500 font-bold mr-1">[{ex.label}]</span>
                  {ex.text}
                </button>
              ))}
            </div>

            {/* 入力欄 */}
            <div className="border-t border-slate-100 p-4 dark:border-slate-800">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-3"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="英語でメッセージを入力（例: I went to the park today.）"
                  disabled={isLoading}
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 text-base sm:text-lg text-slate-900 focus:border-slate-400 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim() || isLoading}
                  className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm transition-all hover:bg-slate-800 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"
                  title="送信"
                >
                  <Send className="h-5 w-5" />
                </button>
              </form>
            </div>
          </div>

          {/* PC用サイドバー（単語ステータスカラーバッジ付き） */}
          <aside className="hidden w-72 shrink-0 flex-col gap-4 lg:flex">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-sm font-bold text-slate-900 dark:text-white">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-slate-700 dark:text-slate-300" />
                  <span>ストックした単語</span>
                </div>
                <Link
                  href="/vocabulary"
                  className="text-xs font-semibold text-slate-600 hover:underline dark:text-slate-400"
                >
                  すべて見る →
                </Link>
              </div>

              <p className="mt-1 text-xs text-slate-400">
                チャットでミスした単語やホバーから追加した単語
              </p>

              <div className="mt-4 space-y-2.5">
                {recentVocab.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-400">
                    まだ単語はありません
                  </p>
                ) : (
                  recentVocab.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3 text-sm transition-colors ${
                        item.mastered
                          ? "border-emerald-200/70 bg-emerald-50/30 dark:border-emerald-950 dark:bg-emerald-950/20"
                          : "border-amber-200/70 bg-amber-50/20 dark:border-amber-950 dark:bg-amber-950/20"
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                        <span className={item.mastered ? "text-emerald-700 dark:text-emerald-400" : "text-amber-800 dark:text-amber-300"}>
                          {item.corrected}
                        </span>
                        {item.mastered ? (
                          <span className="flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                            <Award className="h-2.5 w-2.5" />
                            <span>習得済み</span>
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                            <AlertCircle className="h-2.5 w-2.5" />
                            <span>要復習</span>
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-1">
                        {item.meaning}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* カラーガイドのミニカード */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900 space-y-2">
              <span className="font-bold text-slate-900 dark:text-white block">
                🎨 単語のステータス色
              </span>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">エメラルド:</span>
                  <span className="text-slate-500">覚えた！習得済みの単語</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                  <span className="font-semibold text-amber-700 dark:text-amber-400">アンバー:</span>
                  <span className="text-slate-500">チャットで間違えた要復習単語</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-sky-500 shrink-0" />
                  <span className="font-semibold text-sky-700 dark:text-sky-400">スカイ:</span>
                  <span className="text-slate-500">今回新しく登場した単語</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
