(function (App) {
  const CONFIG = {
    enabled: true,
    model: "gemini-2.5-flash",
    apiKey: "PASTE_YOUR_GEMINI_API_KEY_HERE",
  };

  function hasUsableGeminiKey() {
    return Boolean(CONFIG.enabled && typeof CONFIG.apiKey === "string" && CONFIG.apiKey.trim() && CONFIG.apiKey !== "PASTE_YOUR_GEMINI_API_KEY_HERE");
  }

  function buildPrompt(text) {
    return [
      "You are helping a frontend-only decision assistant.",
      "Read the user's situation and return only valid JSON.",
      "Do not include markdown, explanations, or code fences.",
      "Use this schema:",
      '{"type":"personal|relationship|habit|study|money|business|lifestyle","title":"string","options":["string"],"criteria":[{"name":"string","weight":1,"type":"benefit|cost"}],"values":["string"],"risks":["string"],"desiredOutcomes":["string"],"mainConcern":"string","needsClarification":true,"clarifyingQuestions":["string"],"recommendedOption":"string","recommendationReason":"string","recommendationConfidence":"high|medium|low","narrative":"string","nextStep":"string","chatReply":"string"}',
      "Keep criteria weights between 1 and 5.",
      "If the user has not explained enough, set needsClarification to true and ask up to 3 sharp follow-up questions.",
      "If the user has explained enough, choose the best option and explain why.",
      "User message:",
      text,
    ].join("\n");
  }

  function extractTextFromGeminiResponse(data) {
    if (!data || !Array.isArray(data.candidates) || !data.candidates.length) {
      return "";
    }

    const parts = data.candidates[0].content && Array.isArray(data.candidates[0].content.parts)
      ? data.candidates[0].content.parts
      : [];

    return parts.map((part) => part.text || "").join("\n").trim();
  }

  function parseGeminiJson(text) {
    const raw = String(text || "").trim();
    if (!raw) {
      throw new Error("Gemini returned an empty response.");
    }

    const fenced = raw.match(/```json\s*([\s\S]*?)```/i) || raw.match(/```\s*([\s\S]*?)```/i);
    const candidate = fenced ? fenced[1].trim() : raw;
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    const jsonText = start >= 0 && end >= start ? candidate.slice(start, end + 1) : candidate;
    return JSON.parse(jsonText);
  }

  async function analyzeWithGemini(text) {
    if (!hasUsableGeminiKey()) {
      throw new Error("Gemini is not configured.");
    }

    const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" + CONFIG.model + ":generateContent?key=" + encodeURIComponent(CONFIG.apiKey);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: buildPrompt(text) }],
          },
        ],
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      const message = data && data.error && data.error.message ? data.error.message : "Gemini request failed.";
      throw new Error(message);
    }

    const parsed = parseGeminiJson(extractTextFromGeminiResponse(data));
    parsed.source = "gemini";
    return App.utils.mergeExternalAnalysis(parsed, text);
  }

  App.api = {
    CONFIG: CONFIG,
    hasUsableGeminiKey: hasUsableGeminiKey,
    analyzeWithGemini: analyzeWithGemini,
  };
})(window.DecisionApp = window.DecisionApp || {});
