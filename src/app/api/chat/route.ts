import { NextRequest, NextResponse } from "next/server";
import { AIChatResponse } from "@/types";
import { generateMockAIResponse } from "@/lib/mockEngine";

async function getAvailableGeminiModels(apiKey: string): Promise<Array<{ model: string; version: string }>> {
  const versions = ["v1beta", "v1"];
  const found: Array<{ model: string; version: string }> = [];

  for (const ver of versions) {
    try {
      const listUrl = `https://generativelanguage.googleapis.com/${ver}/models?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(listUrl);
      if (res.ok) {
        const data = await res.json();
        const models = (data.models || [])
          .filter((m: any) => m.supportedGenerationMethods?.includes("generateContent"))
          .map((m: any) => m.name.replace(/^models\//, ""));

        for (const m of models) {
          if (!found.some((f) => f.model === m)) {
            found.push({ model: m, version: ver });
          }
        }
      }
    } catch {
      // ignore
    }
  }

  // 安定モデルを優先ソート: 2.0-flash > 1.5-flash > 1.5-pro > 2.5-flash
  const priority = [
    "gemini-2.0-flash",
    "gemini-1.5-flash-latest",
    "gemini-1.5-flash",
    "gemini-1.5-flash-8b",
    "gemini-1.5-pro",
    "gemini-2.0-flash-lite",
    "gemini-2.5-flash",
    "gemini-pro",
  ];

  return found.sort((a, b) => {
    const idxA = priority.findIndex((p) => a.model.includes(p));
    const idxB = priority.findIndex((p) => b.model.includes(p));
    const rankA = idxA === -1 ? 999 : idxA;
    const rankB = idxB === -1 ? 999 : idxB;
    return rankA - rankB;
  });
}

export async function POST(req: NextRequest) {
  try {
    const { message, history, settings } = await req.json();

    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const apiKey = (settings?.geminiApiKey && typeof settings.geminiApiKey === "string" && settings.geminiApiKey.trim() !== "")
      ? settings.geminiApiKey.trim()
      : process.env.GEMINI_API_KEY;

    const aiLevel = settings?.aiLevel || "beginner";
    const strictness = settings?.correctionStrictness || "balanced";

    // APIキーが指定されている場合
    if (apiKey && apiKey.trim() !== "") {
      const trimmedKey = apiKey.trim();

      let levelPrompt = "Use simple, clear English suitable for a beginner.";
      if (aiLevel === "intermediate") {
        levelPrompt = "Use natural, conversational English suitable for an intermediate learner.";
      } else if (aiLevel === "advanced") {
        levelPrompt = "Use rich, natural, expressive English for an advanced learner.";
      }

      let strictnessPrompt = "Correct spelling and clear grammar/tense errors with friendly explanations.";
      if (strictness === "strict") {
        strictnessPrompt = "Strictly check and correct all subtle unnatural phrasing, prepositions, and grammar mistakes.";
      } else if (strictness === "casual") {
        strictnessPrompt = "Only correct major errors that hinder communication; focus on encouraging conversation.";
      }

      const systemPrompt = `
You are a friendly AI English tutor for Japanese learners ("English Noob").
Level: ${levelPrompt}
Strictness: ${strictnessPrompt}

Rules:
1. Always converse in English matching the level above.
2. Carefully inspect the user's latest English input.
3. If there are errors (hasError: true):
   - Provide the corrected full sentence.
   - Break down each error into "points" (bullet points) containing:
     - "original": the incorrect word/phrase
     - "corrected": the corrected word/phrase
     - "type": "スペル" or "時制" or "文法" or "表現"
     - "explanation": concise 1-sentence Japanese explanation of why this was changed.
   - Extract the specific words/phrases that were wrong into "extractedItems", with original, corrected, meaning (Japanese meaning), and note.
4. If there are NO errors (hasError: false):
   - Praise the user briefly in Japanese in explanation.
   - points and extractedItems should be empty arrays [].
5. Provide 2-3 short, simple English "suggestedReplies" that the user can click to easily reply back.
6. IMPORTANT: Always provide a "nextTopic" object to guide the conversation to a DIFFERENT topic. The user is a beginner who needs direction. Crucially, the next topic must be about a DIFFERENT subject than what is currently being discussed — do NOT repeat or continue the same topic. For example: if talking about movies → suggest food or music; if talking about food → suggest hobbies or travel; if talking about hobbies → suggest family or weather. Choose naturally flowing transitions. Include:
   - "japaneseTopic": a friendly Japanese explanation of what to talk about next (1-2 sentences)
   - "englishQuestion": the English question version of the topic
   - "templateHint": a fill-in-the-blank English sentence template with [日本語ラベル] placeholders that the user can fill in (e.g. "I like [食べ物] because it's [形容詞].")

Return ONLY a valid JSON object with the following schema:
{
  "englishReply": "string (English response)",
  "wordGlossary": {
    "word": "Japanese translation"
  },
  "correction": {
    "hasError": boolean,
    "originalSentence": "string (user input)",
    "correctedSentence": "string (corrected user input)",
    "explanation": "string (optional short summary in Japanese)",
    "points": [
      {
        "original": "string (wrong part)",
        "corrected": "string (correct part)",
        "type": "string (e.g. スペル, 時制, 文法)",
        "explanation": "string (concise 1-sentence explanation)"
      }
    ],
    "extractedItems": [
      {
        "original": "string (wrong part)",
        "corrected": "string (correct part)",
        "meaning": "string (Japanese meaning)",
        "note": "string (short tip in Japanese)"
      }
    ]
  },
  "suggestedReplies": ["string", "string"],
  "nextTopic": {
    "japaneseTopic": "string (Japanese topic description)",
    "englishQuestion": "string (English question)",
    "templateHint": "string (fill-in-the-blank template)"
  }
}
`;

      const candidateModels = await getAvailableGeminiModels(trimmedKey);
      let lastError = "";

      // 安定モデルから順番にリクエストし、503等が出ても次のモデルで絶対にGeminiを試す！
      for (const item of candidateModels) {
        try {
          const url = `https://generativelanguage.googleapis.com/${item.version}/models/${item.model}:generateContent?key=${encodeURIComponent(trimmedKey)}`;
          
          const payload = {
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `${systemPrompt}\n\nRecent context: ${JSON.stringify(history || [])}\n\nLatest user input: "${message}"`,
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.7,
            },
          };

          const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });

          if (response.ok) {
            const data = await response.json();
            const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (candidateText) {
              const cleanedText = candidateText.replace(/^```json\s*/, "").replace(/\s*```$/, "").trim();
              const parsed = JSON.parse(cleanedText) as AIChatResponse;
              // 本物のGeminiから返答成功！
              return NextResponse.json({ ...parsed, modelUsed: item.model, isRealAI: true });
            }
          } else {
            const errBody = await response.text();
            lastError = `[${item.model}] HTTP ${response.status}: ${errBody}`;
            console.warn(`Gemini model ${item.model} failed, trying next model:`, response.status, errBody);
          }
        } catch (callErr: any) {
          lastError = callErr?.message || String(callErr);
        }
      }

      // すべてのモデルがGoogle側でダウンしている場合のみ通知つきモック
      console.error("All Gemini models exhausted. Error:", lastError);
      return NextResponse.json({
        ...generateMockAIResponse(message),
        isRealAI: false,
        apiErrorNotice: `Google Geminiサーバーが高負荷（503）のため一時的に接続できませんでした。(${lastError.slice(0, 120)})`,
      });
    }

    // キー未設定時のみモック
    const mockResponse = generateMockAIResponse(message);
    return NextResponse.json({ ...mockResponse, isRealAI: false });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
