import { AIChatResponse } from "@/types";

interface RuleMatch {
  pattern: RegExp;
  originalWord: string;
  correctedWord: string;
  meaning: string;
  explanation: string;
  correctedSentenceTransformer: (input: string) => string;
}

const COMMON_ERROR_RULES: RuleMatch[] = [
  {
    pattern: /\bnigth\b/i,
    originalWord: "nigth",
    correctedWord: "night",
    meaning: "夜、晩",
    explanation: "「night」のスペルミスです。「gh」の順番に注意しましょう！",
    correctedSentenceTransformer: (s) => s.replace(/\bnigth\b/gi, "night"),
  },
  {
    pattern: /\bI\s+go\b.*\byesterday\b/i,
    originalWord: "I go",
    correctedWord: "I went",
    meaning: "〜へ行った（goの過去形）",
    explanation: "「yesterday（昨日）」という過去の出来事を話しているので、現在形の「go」ではなく過去形の「went」を使います。",
    correctedSentenceTransformer: (s) => s.replace(/\bI\s+go\b/gi, "I went"),
  },
  {
    pattern: /\bI\s+am\s+agree\b/i,
    originalWord: "I am agree",
    correctedWord: "I agree",
    meaning: "賛成する、同感である",
    explanation: "「agree」は一般動詞なので、be動詞（am）は不要です。「I agree」または「I agree with you」と言います。",
    correctedSentenceTransformer: (s) => s.replace(/\bI\s+am\s+agree\b/gi, "I agree"),
  },
  {
    pattern: /\b(he|she|it)\s+don't\b/i,
    originalWord: "don't",
    correctedWord: "doesn't",
    meaning: "〜しない（三人称単数現在）",
    explanation: "主語が三人称単数（he, she, it など）の否定文では「don't」ではなく「doesn't」を使います。",
    correctedSentenceTransformer: (s) => s.replace(/\bdon't\b/gi, "doesn't"),
  },
  {
    pattern: /\bvery\s+funny\b/i,
    originalWord: "funny",
    correctedWord: "fun",
    meaning: "楽しい（funnyは「滑稽な・笑える」、funは「楽しい」）",
    explanation: "「楽しかった」と伝えたい場合は「funny（おかしな、笑える）」ではなく「fun（楽しい）」を使います。",
    correctedSentenceTransformer: (s) => s.replace(/\bvery\s+funny\b/gi, "a lot of fun"),
  },
  {
    pattern: /\btomorow\b/i,
    originalWord: "tomorow",
    correctedWord: "tomorrow",
    meaning: "明日",
    explanation: "「tomorrow」のスペルは「r」が2つ（mが1つ、rが2つ）です。",
    correctedSentenceTransformer: (s) => s.replace(/\btomorow\b/gi, "tomorrow"),
  },
  {
    pattern: /\brecieved\b/i,
    originalWord: "recieved",
    correctedWord: "received",
    meaning: "受け取った（receiveの過去形）",
    explanation: "「receive」は「i」と「e」の順序が「ei」になります（i before e except after c の法則）。",
    correctedSentenceTransformer: (s) => s.replace(/\brecieved\b/gi, "received"),
  },
  {
    pattern: /\blook\s+forward\s+to\s+meet\b/i,
    originalWord: "look forward to meet",
    correctedWord: "look forward to meeting",
    meaning: "〜に会うのを楽しみに待つ",
    explanation: "「look forward to」の「to」は前置詞なので、後ろには動名詞（〜ing）の「meeting」が続きます。",
    correctedSentenceTransformer: (s) => s.replace(/look\s+forward\s+to\s+meet/gi, "look forward to meeting"),
  },
  {
    pattern: /\buntill\b/i,
    originalWord: "untill",
    correctedWord: "until",
    meaning: "〜まで（ずっと）",
    explanation: "「until」の語尾の「l」は1つです（tillなら2つですがuntilは1つ）。",
    correctedSentenceTransformer: (s) => s.replace(/\buntill\b/gi, "until"),
  },
  {
    pattern: /\binformations\b/i,
    originalWord: "informations",
    correctedWord: "information",
    meaning: "情報（不可算名詞）",
    explanation: "「information」は数えられない名詞（不可算名詞）なので複数形の「-s」はつきません。",
    correctedSentenceTransformer: (s) => s.replace(/\binformations\b/gi, "information"),
  },
];

// 返答文のバリエーション
const BOT_CONVERSATION_RESPONSES = [
  {
    condition: (text: string) => /hello|hi|hey/i.test(text),
    reply: "Hello! It's so nice to meet you. How is your day going so far?",
    suggested: ["My day is going great, thank you!", "I am a little tired today.", "I'm excited to practice English!"],
    // 挨拶のあとは「旅行・行きたい場所」の話題へ
    nextTopic: {
      japaneseTopic: "もし海外旅行に行けるなら、どこに行きたい？理由も一緒に教えて！",
      englishQuestion: "If you could travel anywhere in the world, where would you go and why?",
      templateHint: "I want to go to [場所] because I want to [やりたいこと].",
    },
  },
  {
    condition: (text: string) => /movie|cinema|film/i.test(text),
    reply: "I love movies! What kind of movie was it? Would you recommend it to a friend?",
    suggested: ["It was an action movie!", "It was a comedy and really funny.", "I didn't like it very much."],
    // 映画の話のあとは「好きな食べ物」の話題へ（映画とは別テーマ）
    nextTopic: {
      japaneseTopic: "話は変わって…好きな食べ物や最近食べたおいしいものを教えて！",
      englishQuestion: "What is your favorite food? Or what delicious thing did you eat recently?",
      templateHint: "My favorite food is [食べ物]. I ate [料理名] recently and it was [感想].",
    },
  },
  {
    condition: (text: string) => /yesterday|weekend|last\s+(week|month)/i.test(text),
    reply: "That sounds like an interesting time! Did you spend it alone or with friends and family?",
    suggested: ["I hung out with my friends.", "I just relaxed at home.", "I went out for some delicious food."],
    // 過去の出来事のあとは「趣味・好きなこと」の話題へ
    nextTopic: {
      japaneseTopic: "普段はどんな趣味がある？最近ハマっていることは何ですか？",
      englishQuestion: "What are your hobbies? Is there anything you have been really into lately?",
      templateHint: "My hobby is [趣味]. I do it [頻度] and I really enjoy [好きなポイント].",
    },
  },
  {
    condition: (text: string) => /eat|food|dinner|lunch|breakfast|restaurant/i.test(text),
    reply: "Yum, that makes me hungry! What is your favorite type of food to eat?",
    suggested: ["I love Japanese ramen the best.", "Italian pasta and pizza are my favorites.", "I really enjoy spicy food."],
    // 食べ物の話のあとは「音楽・エンタメ」の話題へ
    nextTopic: {
      japaneseTopic: "話は変わって…好きな音楽や最近よく聴いているアーティストはいる？",
      englishQuestion: "What kind of music do you like? Who is your favorite artist or band?",
      templateHint: "I like [ジャンル] music. My favorite artist is [歌手名] because [理由].",
    },
  },
  {
    condition: (text: string) => /hobby|like|enjoy|music|game/i.test(text),
    reply: "That sounds awesome! How long have you been interested in that?",
    suggested: ["I've loved it since I was a kid.", "I just started it recently.", "About two or three years."],
    // 趣味の話のあとは「家族・ペット」の話題へ
    nextTopic: {
      japaneseTopic: "ペットを飼ってる？または家族のことを少し教えて！",
      englishQuestion: "Do you have any pets? Tell me a little about your family!",
      templateHint: "I have [ペット/家族] / I live with [誰]. My favorite family member is [人] because [理由].",
    },
  },
];

// 初回ウェルカム用やデフォルトのお題プール
const TOPIC_POOL = [
  {
    japaneseTopic: "自己紹介をしてみよう！名前、住んでいる場所、好きなことを教えて！",
    englishQuestion: "Tell me about yourself! What is your name and what do you like?",
    templateHint: "My name is [名前]. I live in [場所]. I like [好きなこと].",
  },
  {
    japaneseTopic: "好きな食べ物や昨日食べたものを教えて！",
    englishQuestion: "What is your favorite food? What did you eat yesterday?",
    templateHint: "My favorite food is [食べ物]. Yesterday I ate [食べたもの].",
  },
  {
    japaneseTopic: "最近ハマっていることは何ですか？",
    englishQuestion: "What are you into these days? Do you have any hobbies?",
    templateHint: "I am into [趣味/ハマっていること]. I do it [頻度] a week.",
  },
  {
    japaneseTopic: "今日の天気はどうですか？好きな季節はいつ？",
    englishQuestion: "How is the weather today? What is your favorite season?",
    templateHint: "Today the weather is [天気]. My favorite season is [季節] because [理由].",
  },
  {
    japaneseTopic: "もし海外旅行に行けるなら、どこに行きたい？",
    englishQuestion: "If you could travel anywhere, where would you go?",
    templateHint: "I want to go to [場所] because I want to [やりたいこと].",
  },
  {
    japaneseTopic: "昨日は何をしましたか？楽しかった？",
    englishQuestion: "What did you do yesterday? Did you have fun?",
    templateHint: "Yesterday I [動詞の過去形]. It was [形容詞].",
  },
  {
    japaneseTopic: "好きな音楽や歌手について教えて！",
    englishQuestion: "What kind of music do you like? Who is your favorite artist?",
    templateHint: "I like [ジャンル] music. My favorite artist is [歌手名].",
  },
  {
    japaneseTopic: "ペットを飼っていますか？好きな動物は？",
    englishQuestion: "Do you have any pets? What is your favorite animal?",
    templateHint: "I have [ペット] / I don't have a pet. My favorite animal is [動物] because [理由].",
  },
];

// 除外キーワードを含む話題を避けてランダム選択
export function getRandomTopic(excludeKeywords: string[] = []) {
  const candidates = excludeKeywords.length > 0
    ? TOPIC_POOL.filter(
        (t) => !excludeKeywords.some((kw) =>
          t.japaneseTopic.includes(kw) || t.englishQuestion.toLowerCase().includes(kw.toLowerCase())
        )
      )
    : TOPIC_POOL;
  const pool = candidates.length > 0 ? candidates : TOPIC_POOL;
  return pool[Math.floor(Math.random() * pool.length)];
}

export function generateMockAIResponse(userInput: string): AIChatResponse {
  const trimmed = userInput.trim();
  
  // 1. エラー検知の評価
  const matchedRules: RuleMatch[] = [];
  let correctedSentence = trimmed;

  for (const rule of COMMON_ERROR_RULES) {
    if (rule.pattern.test(trimmed)) {
      matchedRules.push(rule);
      correctedSentence = rule.correctedSentenceTransformer(correctedSentence);
    }
  }

  // 2. 返答の選定
  let englishReply = "That's great! Tell me more about that. What do you like most about it?";
  let suggestedReplies = ["I really enjoy it!", "It's a bit challenging for me.", "What about you?"];
  let nextTopic = getRandomTopic();

  for (const item of BOT_CONVERSATION_RESPONSES) {
    if (item.condition(trimmed)) {
      englishReply = item.reply;
      suggestedReplies = item.suggested;
      nextTopic = item.nextTopic;
      break;
    }
  }

  // 3. 添削データの組み立て
  if (matchedRules.length > 0) {
    const points = matchedRules.map((r) => ({
      original: r.originalWord,
      corrected: r.correctedWord,
      explanation: r.explanation,
    }));
    const extractedItems = matchedRules.map((r) => ({
      original: r.originalWord,
      corrected: r.correctedWord,
      meaning: r.meaning,
      note: `修正: ${r.originalWord} → ${r.correctedWord}`,
    }));

    return {
      englishReply,
      correction: {
        hasError: true,
        originalSentence: trimmed,
        correctedSentence,
        points,
        extractedItems,
      },
      suggestedReplies,
      nextTopic,
    };
  }

  // エラーがない場合
  return {
    englishReply,
    correction: {
      hasError: false,
      originalSentence: trimmed,
      correctedSentence: trimmed,
      points: [],
      explanation: "文法やスペルのミスは見当たりませんでした！自然な英語で素晴らしいです👏",
      extractedItems: [],
    },
    suggestedReplies,
    nextTopic,
  };
}
