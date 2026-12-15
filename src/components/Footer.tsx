import Link from "next/link";
import { Heart, Sparkles } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200/80 bg-slate-50/50 py-8 text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <span className="font-semibold text-slate-800 dark:text-slate-200">English Noob</span>
          <span>— 間違いを恐れず、自信をつけて話せるAI英語学習</span>
        </div>

        <div className="flex items-center gap-6">
          <Link href="/chat" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
            チャットを始める
          </Link>
          <Link href="/vocabulary" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
            マイ単語帳
          </Link>
        </div>

        <div className="flex items-center gap-1 text-slate-400">
          <span>Made with</span>
          <Heart className="h-3.5 w-3.5 fill-red-500 text-red-500" />
          <span>for English Learners</span>
        </div>
      </div>
    </footer>
  );
}
