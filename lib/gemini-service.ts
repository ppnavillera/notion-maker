export async function analyzeTextWithGemini(
  text: string,
  apiKey: string
): Promise<any[]> {
  const prompt = `
    You are a data structuring expert.
    Analyze the following unstructured text and extract structured data as a JSON array of objects.
    Each object should have consistent keys.

    If the text contains English vocabulary study data (like words, pronunciations, meanings, collocations, synonyms, etc.), you MUST use the following specific Korean keys for the JSON objects:
    - "단어/표현": The English word or phrase (e.g. "procrastinate").
    - "발음": The pronunciation IPA (e.g. "/prəˈkræstɪneɪt/").
    - "의미1": Primary meaning (e.g. "(v) (할 일을) 미루다, 꾸물거리다").
    - "의미2": Secondary meaning. If none, "없음".
    - "예문": Example sentence.
    - "자주 함께 쓰는 표현": Collocations (comma-separated if multiple).
    - "유의어": Synonyms (comma-separated if multiple).
    - "유의어와의 차이": Nuance differences between synonyms.
    - "반의어": Antonyms (comma-separated if multiple).
    - "격식 수준": Formality level ("informal", "neutral", or "formal").
    - "뉘앙스 및 사용 상황": Nuance and usage context.
    - "원어민 사용 빈도": Native frequency (e.g. "⭐⭐⭐⭐" or "⭐⭐⭐⭐⭐").

    Return ONLY the JSON array. Do not include markdown code block (\`\`\`json).
    Ensure the response is strictly valid JSON. 
    Crucially, do NOT escape the double quotes that wrap JSON property keys or values (e.g. write "value" instead of \\"value\\").
    
    Text to analyze:
    ${text}
  `;

  const response = await fetch("/api/gemini", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      apiKey,
      prompt,
    }),
  });

  const json = await response.json();

  if (!response.ok) {
    throw new Error(json.error || "Failed to analyze text");
  }

  // The proxy returns { data: ... }
  // The Gemini model implementation in proxy returns the parsed object directly?
  // Let's check proxy implementation.
  // Proxy: NextResponse.json({ data: JSON.parse(text) });
  // So 'json' here is { data: [...] }

  if (!json.data) {
    throw new Error("No data returned from AI");
  }

  // Ensure it is an array
  const result = json.data;
  if (!Array.isArray(result)) {
    // If AI returns a single object, wrap it
    return [result];
  }
  return result;
}
