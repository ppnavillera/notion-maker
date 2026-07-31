export async function analyzeTextWithGemini(
  text: string,
  apiKey: string
): Promise<any[]> {
  const prompt = `
    You are a strict data formatting expert.
    Your sole task is to convert the provided text into a JSON array of objects WITHOUT modifying, summarizing, editing, trimming, or omitting ANY text content.

    CRITICAL RULES FOR VALUE EXTRACTION:
    1. PRESERVE TEXT EXACTLY VERBATIM: Do NOT summarize, rephrase, or omit any field values. Keep all original sentences, parenthetical notes (e.g., "(tech는 technology의 일상적 단축어입니다.)"), brackets, and extra explanations exactly as written in the source text.
    2. STRICT FORMAT CONVERSION ONLY: You are ONLY converting format from text to JSON. Do NOT act as a text editor or content generator.

    If the text contains English vocabulary study data, map the lines strictly to these Korean JSON keys:
    - "단어/표현": The exact text after "단어/표현:"
    - "발음": The exact text after "발음:"
    - "의미1": The exact text after "의미1:"
    - "의미2": The exact text after "의미2:"
    - "예문": The exact text after "예문:"
    - "자주 함께 쓰는 표현": The exact text after "자주 함께 쓰는 표현:"
    - "유의어": The exact text after "유의어:"
    - "유의어와의 차이": The exact text after "유의어와의 차이:" (MUST include all parenthetical notes verbatim)
    - "반의어": The exact text after "반의어:"
    - "격식 수준": The exact text after "격식 수준:"
    - "뉘앙스 및 사용 상황": The exact text after "뉘앙스 및 사용 상황:"
    - "원어민 사용 빈도": The exact text after "원어민 사용 빈도:"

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
