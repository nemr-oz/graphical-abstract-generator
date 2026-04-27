import { useState } from "react";

type Result = {
  imageUrl: string;
  prompt: string;
  extractedTextLength?: number;
};

function App() {
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleGenerateFromPdf = async () => {
    if (loading || !pdfFile) return;

    setLoading(true);
    setResult(null);
    setErrorMessage("");

    try {
      const formData = new FormData();
      formData.append("pdf", pdfFile);

      const res = await fetch("http://localhost:3001/api/generate-from-pdf", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      console.log("API response:", data);

      if (!res.ok) {
        setErrorMessage(data.error || "生成に失敗しました。");
        return;
      }

      if (!data.imageUrl) {
        setErrorMessage("imageUrl が返ってきていません。");
        return;
      }

      setResult({
        imageUrl: data.imageUrl,
        prompt: data.prompt || "",
        extractedTextLength: data.extractedTextLength,
      });
    } catch (error) {
      console.error(error);
      setErrorMessage("通信に失敗しました。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-100 px-6 py-10">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8">
          <p className="text-sm font-semibold text-slate-500">
            Research Support Tool
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">
            PDF to Graphical Abstract Generator
          </h1>
          <p className="mt-2 text-slate-600">
            論文PDFから、A4サイズ風のグラフィカルアブストラクト画像を生成します。
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">入力</h2>

            <label className="mt-5 block text-sm font-medium text-slate-700">
              論文PDF
            </label>

            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              className="mt-2 block w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
            />

            {pdfFile && (
              <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
                選択中：{pdfFile.name}
              </div>
            )}

            <button
              onClick={handleGenerateFromPdf}
              disabled={loading || !pdfFile}
              className="mt-5 w-full rounded-xl bg-slate-900 px-5 py-3 font-semibold text-white hover:bg-slate-700 disabled:bg-slate-400"
            >
              {loading ? "PDF解析・画像生成中..." : "PDFからA4 GA画像を生成"}
            </button>

            <p className="mt-4 text-xs text-slate-500">
              ※ PDF本文を抽出して、研究背景・手法・結果・意義をもとに画像生成します。
            </p>
          </section>

          <section className="rounded-2xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">生成結果</h2>

            {errorMessage && (
              <div className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {errorMessage}
              </div>
            )}

            {!result ? (
              <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-6 text-slate-500">
                生成画像がここに表示されます。
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <img
                    src={result.imageUrl}
                    alt="Generated graphical abstract"
                    className="block w-full max-w-full rounded-lg object-contain"
                  />
                </div>

                <a
                  href={result.imageUrl}
                  download="a4-graphical-abstract.png"
                  className="block rounded-xl bg-slate-900 px-5 py-3 text-center font-semibold text-white hover:bg-slate-700"
                >
                  画像をダウンロード
                </a>

                {result.extractedTextLength && (
                  <p className="text-xs text-slate-500">
                    抽出テキスト文字数：{result.extractedTextLength}
                  </p>
                )}

                <details className="rounded-xl bg-slate-50 p-4">
                  <summary className="cursor-pointer font-bold text-slate-900">
                    使用した画像生成プロンプト
                  </summary>
                  <pre className="mt-3 whitespace-pre-wrap text-sm text-slate-700">
                    {result.prompt}
                  </pre>
                </details>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

export default App;