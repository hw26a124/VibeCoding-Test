import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());

// Lazy-loaded Google Gen AI client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key.includes("MY_GEMINI_API_KEY")) {
      throw new Error("GEMINI_API_KEY is not configured or holds a placeholder value.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// REST API for Gemini Commentary
app.post("/api/commentary", async (req, res) => {
  const { laundryType, distance, maxHeight, initialSpeed, spinCount, landingType, windSpeed, windDirection, launchMoisture } = req.body;

  try {
    const client = getGeminiClient();
    const moistureVal = launchMoisture !== undefined ? Number(launchMoisture) : 100;
    const prompt = `洗濯物遠投選手権（ランドリー・トス・グランプリ）の爆笑実況コメンタリーを実況アナウンサー風のテンションで3〜4文程度で作成してください。
以下の飛行データに基づき、ドラマチックかつ、お茶目で笑える日本語の文章にしてください。

【飛行データ】
開発種目（洗濯物の種類）：${laundryType}
投擲時の洗濯物水分量：${moistureVal}% ${moistureVal <= 30 ? '（回しすぎによりカラカラに乾ききって、カサカサの超軽量状態です！）' : '（良好な脱水具合です）'}
最終飛距離：${Number(distance).toFixed(2)}メートル
最高到達高度：${Number(maxHeight).toFixed(2)}メートル
投げ出し初速：${Number(initialSpeed).toFixed(2)} m/s
回転チャージ数（振り回した回数）：${spinCount}回転
着地場所・運命：${landingType}
風況：風速 ${windSpeed}m/s (${windDirection === 'tai' ? '追い風' : windDirection === 'head' ? '向かい風' : '無風'})

【実況のルール】
1. 熱狂的でドラマチック、スポーツ中継のようなプロの実況アナの語り口（「さあ投げました！」「なんということでしょう！」など）。
2. 洗濯物の特性（濡れた布団は重い、靴下は軽いなど）、水分量にまつわる笑える描写（回しすぎて水分量 ${moistureVal}% までカラカラに乾いてしまい、フワフワになって失速したことなど）、または着地場所にまつわるお茶目なツッコミを1箇所必ず盛り込むこと。
3. 3〜4文で簡潔にまとめること（150字程度）。マークダウンの太字などは使わず、普通のテキスト（改行はOK）で返却してください。`;

    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        temperature: 0.95,
        maxOutputTokens: 250,
      }
    });

    const commentary = response.text || "通信エラーかもしれませんが、信じられないほどの奇跡の投擲でした！";
    res.json({ commentary });
  } catch (err: any) {
    console.error("Gemini Commentary Error:", err);
    // Graceful fallback description when API key is missing or offline, preventing the app from being unusable
    const windText = windDirection === 'tai' ? '強烈な追い風' : windDirection === 'head' ? '手痛い向かい風' : '穏やかな無風';
    
    let dryComment = '';
    const moistureVal = launchMoisture !== undefined ? Number(launchMoisture) : 100;
    if (moistureVal <= 30) {
      dryComment = ` しかし！回しすぎて水分量 ${moistureVal}% までカラカラに乾ききった衣類はフワフワと舞い、空気抵抗の餌食となって大失速！`;
    }
    
    const fallbackCommentary = `【実況：AIオフライン】さあ、気合を入れてぶん回した${laundryType}が、初速 ${Number(initialSpeed).toFixed(1)}m/s で大空へテイクオフ！${windText}を受けながら、${spinCount}回転の超パワーで飛んでいく！${dryComment}最高高度 ${Number(maxHeight).toFixed(1)}mに到達したあとは、ひらひらと「${landingType}」にダイレクトイン！記録は ${Number(distance).toFixed(2)}メートルです！`;
    res.json({ commentary: fallbackCommentary, isFallback: true });
  }
});

// Serve Frontend
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Vite is running in Development mode");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Vite is running in Production mode");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

setupVite().catch((err) => {
  console.error("Failed to start server:", err);
});
