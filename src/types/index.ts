export interface ExtractedVocabItem {
  id: string;
  original: string; // ユーザーが間違えた単語・表現
  corrected: string; // 正しい形
  meaning: string; // 日本語の意味・解説
  note?: string; // 補足メモ
  contextSentence: string; // 間違えてしまった時の文脈・文章
  mastered: boolean; // 「覚えた！」チェック状態
  createdAt: string; // ISO日付文字列
  userId?: string;
}

export interface CorrectionPoint {
  original: string; // 間違えた部分 (例: "nigth")
  corrected: string; // 正しい形 (例: "night")
  type?: string; // "スペル" | "時制" | "文法" | "表現" など
  explanation: string; // 簡潔な解説
}

export interface CorrectionDetail {
  hasError: boolean;
  originalSentence: string;
  correctedSentence: string;
  explanation?: string;
  points: CorrectionPoint[]; // 箇条書き添削ポイント
  extractedItems: Array<{
    original: string;
    corrected: string;
    meaning: string;
    note?: string;
  }>;
}

export interface TopicPrompt {
  japaneseTopic: string; // 日本語のお題 (例: "好きな食べ物や昨日食べたものを教えて！")
  englishQuestion: string; // 英語の問いかけ (例: "What is your favorite food?")
  templateHint?: string; // 穴埋めヒント (例: "I like [食べ物] because it's delicious.")
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string; // 英語メッセージ
  createdAt: string;
  correction?: CorrectionDetail;
  suggestedReplies?: string[];
  nextTopic?: TopicPrompt; // 次のお題・質問
  modelUsed?: string;
  isRealAI?: boolean;
  wordGlossary?: Record<string, string>;
}

export interface AIChatResponse {
  englishReply: string;
  correction?: CorrectionDetail;
  suggestedReplies?: string[];
  nextTopic?: TopicPrompt; // 次のお題・質問
  wordGlossary?: Record<string, string>;
  modelUsed?: string;
  isRealAI?: boolean;
}

export type StorageMode = "local" | "supabase";

export interface AppSettings {
  geminiApiKey: string;
  aiLevel: "beginner" | "intermediate" | "advanced"; // 学習レベル
  correctionStrictness: "strict" | "balanced" | "casual"; // 添削の厳しさ
  speechRate: number; // 読み上げ速度 (0.8 - 1.2)
  autoSpeakAiReplies: boolean; // 返信時に自動読み上げ
  accent: "en-US" | "en-GB"; // アクセント
  voiceURI?: string;
}
