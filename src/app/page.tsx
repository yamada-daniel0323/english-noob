import Link from "next/link";
import { MessageSquare, BookOpen, ArrowRight, Sparkles, Check } from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 sm:py-24">
      <div className="w-full max-w-2xl text-center">
        {/* ミニマルバッジ */}
        <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <Sparkles className="h-3.5 w-3.5 text-slate-700 dark:text-slate-300" />
          <span>リアルタイム添削 AIチャット</span>
        </div>

        {/* メインコピー: 彩度ではなく明度・コントラストで表現 */}
        <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white leading-tight">
          英語は間違えて覚える。
          <br />
          <span className="text-slate-600 dark:text-slate-400 font-bold">
            その場で直して、自動で単語帳へ。
          </span>
        </h1>

        <p className="mt-4 text-sm text-slate-600 sm:text-base dark:text-slate-400 leading-relaxed max-w-lg mx-auto">
          AIと英語でチャットしながら、ミスした箇所だけ箇条書きで分かりやすく解説。
          間違えた単語は自動で単語帳にストックされます。
        </p>

        {/* アクションボタン: モノトーン */}
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/chat"
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 sm:w-auto"
          >
            <MessageSquare className="h-4 w-4" />
            <span>チャットを始める</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            href="/vocabulary"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:w-auto"
          >
            <BookOpen className="h-4 w-4 text-slate-500" />
            <span>マイ単語帳を見る</span>
          </Link>
        </div>

        {/* 特徴 3点: 彩度を抑えたコントラスト */}
        <div className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-3 text-left text-xs">
          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-slate-700 dark:text-slate-300" />
              <span>箇条書き添削</span>
            </div>
            <p className="mt-1 text-slate-500">ミスした箇所を箇条書きでパッと直感的に解説。</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-slate-700 dark:text-slate-300" />
              <span>自動ストック</span>
            </div>
            <p className="mt-1 text-slate-500">間違えた単語と文章をノート要らずで自動保存。</p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
            <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5 text-slate-700 dark:text-slate-300" />
              <span>単語ホバー辞書</span>
            </div>
            <p className="mt-1 text-slate-500">カーソルを合わせるだけで日本語訳と発音を確認。</p>
          </div>
        </div>
      </div>
    </div>
  );
}
