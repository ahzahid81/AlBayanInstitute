// One question to Google's Gemini, answered as JSON in the shape of `schema`.
// The key is only ever read here, on the server: GEMINI_API_KEY. GEMINI_MODEL can name another model.
const TIMEOUT = 12_000;

const hasKey = () => Boolean(String(process.env.GEMINI_API_KEY || "").trim());

const askGemini = async ({ system, question, schema }) => {
  const model = String(process.env.GEMINI_MODEL || "gemini-3.5-flash-lite").trim();
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY.trim() },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: question }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 2000, responseMimeType: "application/json", responseSchema: schema },
    }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => null);
    throw new Error(`Gemini ${res.status} (${model}): ${String(detail?.error?.message || "").slice(0, 300)}`);
  }
  const candidate = (await res.json()).candidates?.[0];
  if (candidate?.finishReason !== "STOP") throw new Error(`Gemini stopped: ${candidate?.finishReason || "no answer"}`);
  return JSON.parse((candidate.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || "").join(""));
};

module.exports = { hasKey, askGemini };
