# English Noob (リアルタイム添削型 英語チャットWebアプリ MVP)

英語初心者〜中級者が間違いを恐れず、AIと楽しくチャットしながら自然に英語を身につけられるWebアプリケーションです。

---

## 🌟 主な特徴・機能

1. **AIリアルタイム添削チャット (`/chat`)**
   - 英語の会話を楽しみながら、スペルミスや文法ミス・不自然な表現があった場合のみ、**「修正前（🛑）」「修正後（👉）」「日本語ワンポイント解説」**をカード形式でわかりやすく表示。
   - 発音音声再生機能（Web Speech API）付き。
   - 迷わず返信できるクイック返信チップ付き。
   - PCでは画面右側に「最近ストックした単語」がリアルタイム表示。

2. **間違えた単語の自動ストック & マイ単語帳 (`/vocabulary`)**
   - チャットでミスした単語・フレーズが自動的に単語帳にストック。
   - 正しい単語、間違えた時の実際の文脈文章、日本語解説を保持。
   - **「覚えた！」チェック機能**: チェックを入れると達成アニメーション（紙吹雪）とともに習得率プログレスバーが更新。
   - 日付順・アルファベット順ソート、検索、フィルタ、手動追加機能。

3. **Supabase & LocalStorage ハイブリッドストレージ**
   - Supabaseの接続情報（URL・Anon Key）があれば自動でクラウドDBに保存・同期。
   - 未設定の場合でもブラウザの LocalStorage で即座に全機能が動作。

4. **ハイブリッドAIエンジン**
   - `GEMINI_API_KEY` を設定すれば **Google Gemini API** による高精度なリアルタイム対話・添削に自動昇格。
   - 未設定時は組み込みのスマートモックエンジンが動作し、一般的な英語学習者のエラーを高精度に添削。

---

## 🚀 クイックスタート

### 1. 開発サーバーの起動

```bash
npm run dev
```

ブラウザで `http://localhost:3000` を開きます。

### 2. 環境設定（オプション）

SupabaseやGemini APIを連携する場合、`.env.example` をコピーして `.env.local` を作成します。

```bash
cp .env.example .env.local
```

#### Supabaseの接続
1. [Supabase](https://supabase.com/) でプロジェクトを作成。
2. Supabaseダッシュボードの「SQL Editor」を開き、本リポジトリの `supabase/schema.sql` を貼り付けて「RUN」を実行。
3. `.env.local` に以下を設定：
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

#### Google Gemini APIの接続 (無料枠あり)
1. [Google AI Studio](https://aistudio.google.com/) からAPIキーを発行。
2. `.env.local` に以下を設定：
   ```env
   GEMINI_API_KEY=your-gemini-api-key
   ```

---

## 🛠 技術スタック

- **フレームワーク**: Next.js 16 (App Router) + React 19 + TypeScript
- **スタイリング**: Tailwind CSS v4
- **アイコン & UI**: Lucide React, Canvas Confetti
- **バックエンド/DB**: Supabase (PostgreSQL) + LocalStorage フォールバック
- **AIエンジン**: Google Gemini API (無料枠対応) / Smart Fallback Engine
