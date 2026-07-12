export async function analyzeTextWithGemini(
  text: string,
  apiKey: string
): Promise<any[]> {
  const prompt = `
    You are a data structuring expert.
    Analyze the following unstructured text and extract structured data as a JSON array of objects.
    Each object should have consistent keys.
    Return ONLY the JSON array. Do not include markdown code block ('''json).
    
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
