import { NextRequest, NextResponse } from "next/server";

// 頻出英単語のインメモリクイック辞書（即座に0msで返す用）
const COMMON_DICT: Record<string, string> = {
  the: "その",
  be: "〜である",
  to: "〜へ、〜すること",
  of: "〜の",
  and: "そして",
  a: "ひとつの",
  in: "〜の中に",
  that: "あれ、その",
  have: "持っている",
  i: "私",
  it: "それ",
  for: "〜のために",
  not: "〜ではない",
  on: "〜の上に",
  with: "〜と一緒に",
  he: "彼",
  as: "〜として",
  you: "あなた",
  do: "する",
  at: "〜で",
  this: "これ",
  but: "しかし",
  his: "彼の",
  by: "〜によって",
  from: "〜から",
  they: "彼ら",
  we: "私たち",
  say: "言う",
  her: "彼女の",
  she: "彼女",
  or: "または",
  an: "ひとつの",
  will: "〜だろう",
  my: "私の",
  one: "ひとつ",
  all: "すべての",
  would: "〜だろう",
  there: "そこに",
  their: "彼らの",
  what: "何",
  so: "とても、だから",
  up: "上へ",
  out: "外へ",
  if: "もし",
  about: "〜について",
  who: "誰",
  get: "得る、〜になる",
  which: "どれ",
  go: "行く",
  went: "行った",
  me: "私を",
  when: "〜のとき",
  make: "作る",
  can: "できる",
  like: "好き、〜のような",
  time: "時間、時",
  no: "いいえ",
  just: "ちょうど、ただ",
  him: "彼を",
  know: "知っている",
  take: "取る",
  people: "人々",
  into: "〜の中へ",
  year: "年",
  your: "あなたの",
  good: "良い",
  some: "いくつかの",
  could: "できた",
  them: "彼らを",
  see: "見る、会う",
  other: "他の",
  than: "〜よりも",
  then: "そのとき",
  now: "今",
  look: "見る",
  only: "ただ〜だけ",
  come: "来る",
  its: "その",
  over: "〜を越えて",
  think: "思う",
  also: "〜もまた",
  back: "後ろ、戻って",
  after: "〜の後に",
  use: "使う",
  two: "２つ",
  how: "どのように",
  our: "私たちの",
  work: "仕事、働く",
  first: "最初の",
  well: "上手に、ええと",
  way: "方法、道",
  even: "〜でさえ",
  new: "新しい",
  want: "欲しい",
  because: "なぜなら",
  any: "どんな",
  these: "これら",
  give: "与える",
  day: "日、昼",
  most: "最も",
  us: "私たちを",
  night: "夜、晩",
  fun: "楽しい、楽しみ",
  funny: "おかしな、滑稽な",
  movie: "映画",
  delicious: "とてもおいしい",
  tomorrow: "明日",
  yesterday: "昨日",
  today: "今日",
  watch: "見る、観賞する",
  watched: "見た",
  eat: "食べる",
  ate: "食べた",
  agree: "賛成する、同意する",
  tired: "疲れた",
  relax: "くつろぐ、リラックスする",
  interesting: "面白い、興味深い",
  great: "素晴らしい",
  amazing: "驚くほど素晴らしい",
  awesome: "最高な、すてきな",
  friend: "友達",
  friends: "友達たち",
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const word = searchParams.get("word");

  if (!word) {
    return NextResponse.json({ error: "Word is required" }, { status: 400 });
  }

  const cleanWord = word.toLowerCase().replace(/[^a-z0-9'-]/g, "").trim();
  if (!cleanWord) {
    return NextResponse.json({ word, translation: "" });
  }

  // 1. キャッシュ辞書をチェック
  if (COMMON_DICT[cleanWord]) {
    return NextResponse.json({ word: cleanWord, translation: COMMON_DICT[cleanWord] });
  }

  // 2. Google翻訳の公開エンドポイントでサクッと翻訳
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ja&dt=t&q=${encodeURIComponent(cleanWord)}`;
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (res.ok) {
      const data = await res.json();
      const translation = data?.[0]?.[0]?.[0] || "";
      if (translation) {
        return NextResponse.json({ word: cleanWord, translation });
      }
    }
  } catch (err) {
    console.warn("Translation fallback failed:", err);
  }

  return NextResponse.json({ word: cleanWord, translation: cleanWord });
}
