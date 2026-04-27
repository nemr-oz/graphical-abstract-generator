import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import multer from "multer";
import { PDFParse } from "pdf-parse";

dotenv.config();

const app = express();

// =========================
// 基本設定
// =========================
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// =========================
// 動作確認
// =========================
app.get("/", (req, res) => {
  res.send("Express server is running");
});

// =========================
// PDF → GA生成
// =========================
app.post("/api/generate-from-pdf", upload.single("pdf"), async (req, res) => {
  console.log("=== PDF GA生成開始 ===");

  try {
    if (!req.file) {
      console.log("PDFなし");
      return res.status(400).json({
        error: "PDFファイルを選択してください",
      });
    }

    console.log("ファイル名:", req.file.originalname);
    console.log("サイズ:", req.file.size);

    // =========================
    // PDF解析
    // =========================
    const parser = new PDFParse({ data: req.file.buffer });
    const pdfData = await parser.getText();
    await parser.destroy();

    const paperText = pdfData.text.slice(0, 30000);

    console.log("抽出文字数:", paperText.length);

    // =========================
    // プロンプト生成
    // =========================
    const promptResponse = await client.responses.create({
      model: "gpt-4.1-mini",
      input: `
You are an expert in converting scientific papers into graphical abstracts.

Read the paper and generate an image prompt for a full A4 graphical abstract.

Requirements:
- A4 portrait scientific graphical abstract
- Include title, background, method, results, and impact
- 4–6 structured panels
- Left → center → right flow
- Use diagrams, arrows, icons
- Minimal text labels
- Clean academic style
- White background

Output ONLY the English image prompt.

Paper:
${paperText}
`,
    });

    const generatedPrompt = promptResponse.output_text;

    console.log("生成プロンプト:", generatedPrompt);

    // =========================
    // 画像生成
    // =========================
    const image = await client.images.generate({
      model: "gpt-image-1",
      prompt: generatedPrompt,
      size: "1024x1536",
    });

    const base64Image = image.data?.[0]?.b64_json;

    if (!base64Image) {
      console.log("画像生成失敗:", image);
      return res.status(500).json({
        error: "画像生成に失敗しました",
      });
    }

    // =========================
    // レスポンス
    // =========================
    res.json({
      imageUrl: `data:image/png;base64,${base64Image}`,
      prompt: generatedPrompt,
      textLength: paperText.length,
    });

  } catch (error) {
    console.error("エラー:", error);

    res.status(500).json({
      error: error.message || "処理に失敗しました",
    });
  }
});

// =========================
// 起動
// =========================
app.listen(3001, () => {
  console.log("API server running on http://localhost:3001");
});