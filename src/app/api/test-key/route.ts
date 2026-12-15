import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { apiKey } = await req.json();

    if (!apiKey || typeof apiKey !== "string" || !apiKey.trim()) {
      return NextResponse.json({ success: false, error: "APIキーが入力されていません" });
    }

    const trimmedKey = apiKey.trim();

    // 1. まず ListModels を呼び出して、このAPIキーで使えるモデル一覧を取得
    const apiVersions = ["v1beta", "v1"];
    let availableModels: string[] = [];
    let detectedVersion = "v1beta";

    for (const ver of apiVersions) {
      const listUrl = `https://generativelanguage.googleapis.com/${ver}/models?key=${encodeURIComponent(trimmedKey)}`;
      const listRes = await fetch(listUrl);
      if (listRes.ok) {
        const listData = await listRes.json();
        const models = (listData.models || [])
          .filter((m: any) => m.supportedGenerationMethods?.includes("generateContent"))
          .map((m: any) => m.name.replace(/^models\//, ""));
        if (models.length > 0) {
          availableModels = models;
          detectedVersion = ver;
          break;
        }
      }
    }

    if (availableModels.length === 0) {
      // ListModels自体が失敗したかモデルがない場合
      return NextResponse.json({
        success: false,
        error: "利用可能なGeminiモデルが見つかりませんでした。APIキーが正しいかご確認ください。",
      });
    }

    // 2. 利用可能なモデルの中から最適なモデルを選定
    const preferredOrder = [
      "gemini-2.0-flash",
      "gemini-2.5-flash",
      "gemini-1.5-flash",
      "gemini-1.5-flash-latest",
      "gemini-1.5-pro",
      "gemini-pro",
    ];

    let targetModel = availableModels.find((m) =>
      preferredOrder.some((p) => m.includes(p))
    ) || availableModels[0];

    // 3. 選定したモデルで簡単な疎通テスト
    const testUrl = `https://generativelanguage.googleapis.com/${detectedVersion}/models/${targetModel}:generateContent?key=${encodeURIComponent(trimmedKey)}`;
    const testRes = await fetch(testUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: "Hi" }] }],
      }),
    });

    if (testRes.ok) {
      return NextResponse.json({
        success: true,
        message: `接続成功！モデル「${targetModel}」(${detectedVersion}) が利用可能です。（他利用可能: ${availableModels.slice(0, 3).join(", ")}）`,
        availableModels,
      });
    } else {
      const errText = await testRes.text();
      return NextResponse.json({
        success: false,
        error: `テスト呼び出し失敗 (${testRes.status}): ${errText}`,
      });
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || "通信エラー" });
  }
}
