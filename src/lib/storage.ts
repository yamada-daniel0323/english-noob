"use client";

import { ExtractedVocabItem, ChatMessage, StorageMode } from "@/types";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

const LOCAL_STORAGE_VOCAB_KEY = "english_noob_vocab_v1";
const LOCAL_STORAGE_CHAT_KEY = "english_noob_chat_v1";

// 初期モック単語データ（初回訪問時にも単語帳の良さをすぐ体感できるように設定）
const DEFAULT_INITIAL_VOCAB: ExtractedVocabItem[] = [
  {
    id: "sample-vocab-1",
    original: "nigth",
    corrected: "night",
    meaning: "夜、晩",
    note: "スペルミス (nigth → night)",
    contextSentence: "I had a great dinner last nigth.",
    mastered: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    id: "sample-vocab-2",
    original: "funny",
    corrected: "fun",
    meaning: "楽しい（funnyは「滑稽な」、funは「楽しい」）",
    note: "使い分けミス (funny → fun)",
    contextSentence: "The movie was so funny, I had a good time.",
    mastered: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
  {
    id: "sample-vocab-3",
    original: "I am agree",
    corrected: "I agree",
    meaning: "賛成です、同感です",
    note: "be動詞不要 (I am agree → I agree)",
    contextSentence: "I am agree with your opinion about learning English.",
    mastered: false,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
];

// 初期チャットメッセージ
export const DEFAULT_INITIAL_CHAT: ChatMessage[] = [
  {
    id: "msg-welcome-1",
    role: "assistant",
    content: "Hi there! Welcome to English Noob! 😊 I'm your friendly English tutor. Don't worry about making mistakes — let's have a fun conversation in simple English! What did you do yesterday?",
    createdAt: new Date().toISOString(),
    suggestedReplies: [
      "I stayed home and relaxed.",
      "I go to movie yesterday nigth.",
      "I ate delicious ramen!",
    ],
  },
];

// ストレージモード判定
export function getStorageMode(): StorageMode {
  return isSupabaseConfigured ? "supabase" : "local";
}

// ----------------------------------------------------
// 単語帳（Vocabulary）CRUD
// ----------------------------------------------------

export async function getVocabItems(): Promise<ExtractedVocabItem[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("vocab_items")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data) {
        return data.map((row) => ({
          id: row.id,
          original: row.original,
          corrected: row.corrected,
          meaning: row.meaning,
          note: row.note,
          contextSentence: row.context_sentence,
          mastered: Boolean(row.mastered),
          createdAt: row.created_at,
          userId: row.user_id,
        }));
      }
    } catch (e) {
      console.warn("Failed to fetch vocab from Supabase, falling back to LocalStorage", e);
    }
  }

  // LocalStorageフォールバック
  if (typeof window === "undefined") return DEFAULT_INITIAL_VOCAB;
  const raw = localStorage.getItem(LOCAL_STORAGE_VOCAB_KEY);
  if (!raw) {
    localStorage.setItem(LOCAL_STORAGE_VOCAB_KEY, JSON.stringify(DEFAULT_INITIAL_VOCAB));
    return DEFAULT_INITIAL_VOCAB;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return DEFAULT_INITIAL_VOCAB;
  }
}

export async function saveVocabItem(item: Omit<ExtractedVocabItem, "id" | "createdAt">): Promise<ExtractedVocabItem> {
  const newItem: ExtractedVocabItem = {
    ...item,
    id: `vocab-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    createdAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase.from("vocab_items").insert({
        id: newItem.id,
        original: newItem.original,
        corrected: newItem.corrected,
        meaning: newItem.meaning,
        note: newItem.note,
        context_sentence: newItem.contextSentence,
        mastered: newItem.mastered,
        created_at: newItem.createdAt,
      });
      if (error) throw error;
    } catch (e) {
      console.warn("Failed to save vocab to Supabase, falling back to LocalStorage", e);
    }
  }

  // LocalStorageにも常に保存
  if (typeof window !== "undefined") {
    const current = await getVocabItems();
    const updated = [newItem, ...current.filter((x) => x.id !== newItem.id)];
    localStorage.setItem(LOCAL_STORAGE_VOCAB_KEY, JSON.stringify(updated));
  }

  return newItem;
}

export async function toggleVocabMastered(id: string, currentStatus: boolean): Promise<boolean> {
  const nextStatus = !currentStatus;

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from("vocab_items")
        .update({ mastered: nextStatus })
        .eq("id", id);
    } catch (e) {
      console.warn("Failed to update in Supabase", e);
    }
  }

  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(LOCAL_STORAGE_VOCAB_KEY);
    if (raw) {
      const items: ExtractedVocabItem[] = JSON.parse(raw);
      const updated = items.map((it) => (it.id === id ? { ...it, mastered: nextStatus } : it));
      localStorage.setItem(LOCAL_STORAGE_VOCAB_KEY, JSON.stringify(updated));
    }
  }

  return nextStatus;
}

export async function deleteVocabItem(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from("vocab_items").delete().eq("id", id);
    } catch (e) {
      console.warn("Failed to delete from Supabase", e);
    }
  }

  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(LOCAL_STORAGE_VOCAB_KEY);
    if (raw) {
      const items: ExtractedVocabItem[] = JSON.parse(raw);
      const updated = items.filter((it) => it.id !== id);
      localStorage.setItem(LOCAL_STORAGE_VOCAB_KEY, JSON.stringify(updated));
    }
  }
}

// ----------------------------------------------------
// チャット履歴（Chat History）
// ----------------------------------------------------

export async function getChatMessages(): Promise<ChatMessage[]> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("chat_messages")
        .select("*")
        .order("created_at", { ascending: true });

      if (!error && data && data.length > 0) {
        return data.map((row) => ({
          id: row.id,
          role: row.role,
          content: row.content,
          correction: row.correction,
          suggestedReplies: row.suggested_replies,
          createdAt: row.created_at,
        }));
      }
    } catch (e) {
      console.warn("Failed to fetch chat messages from Supabase", e);
    }
  }

  if (typeof window === "undefined") return DEFAULT_INITIAL_CHAT;
  const raw = localStorage.getItem(LOCAL_STORAGE_CHAT_KEY);
  if (!raw) {
    localStorage.setItem(LOCAL_STORAGE_CHAT_KEY, JSON.stringify(DEFAULT_INITIAL_CHAT));
    return DEFAULT_INITIAL_CHAT;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return DEFAULT_INITIAL_CHAT;
  }
}

export async function saveChatMessage(msg: ChatMessage): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from("chat_messages").insert({
        id: msg.id,
        role: msg.role,
        content: msg.content,
        correction: msg.correction,
        suggested_replies: msg.suggestedReplies,
        created_at: msg.createdAt,
      });
    } catch (e) {
      console.warn("Failed to save chat to Supabase", e);
    }
  }

  if (typeof window !== "undefined") {
    const raw = localStorage.getItem(LOCAL_STORAGE_CHAT_KEY);
    const list: ChatMessage[] = raw ? JSON.parse(raw) : [];
    list.push(msg);
    localStorage.setItem(LOCAL_STORAGE_CHAT_KEY, JSON.stringify(list));
  }
}

export async function clearChatHistory(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    try {
      await supabase.from("chat_messages").delete().neq("id", "");
    } catch (e) {
      console.warn("Failed to clear Supabase chat", e);
    }
  }

  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_STORAGE_CHAT_KEY, JSON.stringify(DEFAULT_INITIAL_CHAT));
  }
}
