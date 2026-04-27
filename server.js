import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import multer from "multer";
import { PDFParse } from "pdf-parse";

dotenv.config();

const parser = new PDFParse({ data: req.file.buffer });
const pdfData = await parser.getText();
const paperText = pdfData.text.slice(0, 30000);
await parser.destroy();

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json({ limit: "10mb" }));

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.get("/", (req, res) => {
  res.send("Express server is running");
});

app.post("/api/generate-from-pdf", upload.single("pdf"), async (req, res) => {
  console.log("PDFからGA生成リクエスト受信");

  try {
    if (!req.file) {
      return res.status(400).json({ error: "PDFファイルを選択してください。" });
    }

    const pdfData = await pdfParse(req.file.buffer);
    const paperText = pdfData.text.slice(0, 30000);

    const promptResponse = await client.responses.create({
      model: "gpt-4.1-mini",
      input: `
あなたは科学論文を読み、A4サイズのグラフィカルアブストラクト画像を作るためのプロンプトを設計する専門家です。

以下の論文本文から、画像生成AIに渡す英語プロンプトを作成してください。

必ず抽出する情報：
- 論文タイトルに相当する内容
- 研究背景・課題
- 研究対象
- 手法・実験・計算・解析の流れ
- 主な結果
- 結論・意義・応用可能性

画像の条件：
- A4 portrait scientific graphical abstract poster
- Title area at the top
- 4 to 6 organized panels
- Include background, method, key results, and impact
- Use diagrams, arrows, icons, small charts, and short labels
- White background
- Clean academic journal style
- Not a presentation slide
- Not a generic explanation
- Make it look like a finished A4 graphical abstract sheet

出力は英語の画像生成プロンプトのみ。

論文本文：
${paperText}
`,
    });

    const generatedPrompt = promptResponse.output_text;

    console.log("生成された画像プロンプト:");
    console.log(generatedPrompt);

    const image = await client.images.generate({
      model: "gpt-image-1",
      prompt: generatedPrompt,
      size: "1024x1536",
    });

    const base64Image = image.data?.[0]?.b64_json;

    if (!base64Image) {
      return res.status(500).json({
        error: "画像データを取得できませんでした。",
      });
    }

    res.json({
      imageUrl: `data:image/png;base64,${base64Image}`,
      prompt: generatedPrompt,
      extractedTextLength: paperText.length,
    });
  } catch (error) {
    console.error("PDF GA generation error:", error);

    res.status(500).json({
      error: error.message || "PDFからのGA生成に失敗しました。",
    });
  }
});

app.listen(3001, () => {
  console.log("API server running on http://localhost:3001");
});