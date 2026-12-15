-- ==============================================================================
-- リアルタイム添削型 英語チャットWebアプリ (English Noob) Supabaseスキーマ定義
-- Supabaseダッシュボードの SQL Editor に貼り付けて「RUN」を実行してください。
-- ==============================================================================

-- 1. 単語帳テーブル (vocab_items)
CREATE TABLE IF NOT EXISTS vocab_items (
  id TEXT PRIMARY KEY,
  original TEXT NOT NULL,
  corrected TEXT NOT NULL,
  meaning TEXT NOT NULL,
  note TEXT,
  context_sentence TEXT NOT NULL,
  mastered BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  user_id TEXT
);

-- 2. チャット履歴テーブル (chat_messages)
CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  correction JSONB,
  suggested_replies JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  user_id TEXT
);

-- インデックス作成
CREATE INDEX IF NOT EXISTS idx_vocab_created_at ON vocab_items (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_vocab_mastered ON vocab_items (mastered);
CREATE INDEX IF NOT EXISTS idx_chat_created_at ON chat_messages (created_at ASC);

-- Row Level Security (RLS) の設定 (MVP用: 全ユーザー読み書き許可、本番認証連携時はauth.uid()で制御可能)
ALTER TABLE vocab_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read on vocab_items"
  ON vocab_items FOR SELECT USING (true);

CREATE POLICY "Allow public insert on vocab_items"
  ON vocab_items FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public update on vocab_items"
  ON vocab_items FOR UPDATE USING (true);

CREATE POLICY "Allow public delete on vocab_items"
  ON vocab_items FOR DELETE USING (true);

CREATE POLICY "Allow public read on chat_messages"
  ON chat_messages FOR SELECT USING (true);

CREATE POLICY "Allow public insert on chat_messages"
  ON chat_messages FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public delete on chat_messages"
  ON chat_messages FOR DELETE USING (true);
