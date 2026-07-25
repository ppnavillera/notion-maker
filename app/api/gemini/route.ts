import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";
import { jsonrepair } from "jsonrepair";

function extractValidJson(text: string): string {
  let depth = 0;
  let inString = false;
  let escape = false;
  let startIdx = -1;
  let endIdx = -1;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (escape) {
      escape = false;
      continue;
    }

    if (char === "\\") {
      escape = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      continue;
    }

    if (!inString) {
      if (char === "[" || char === "{") {
        if (depth === 0) {
          startIdx = i;
        }
        depth++;
      } else if (char === "]" || char === "}") {
        depth--;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
  }

  if (startIdx !== -1 && endIdx !== -1) {
    return text.slice(startIdx, endIdx + 1);
  }

  if (startIdx !== -1) {
    return text.slice(startIdx);
  }

  return text;
}

export async function POST(req: Request) {
  try {
    const { apiKey, prompt } = await req.json();

    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API Key is required" },
        { status: 401 },
      );
    }

    // HTTP Header에는 ASCII(0~255) 범위를 벗어난 문자(한글 등)가 들어갈 수 없음
    if (/[^\x00-\x7F]/.test(apiKey)) {
      return NextResponse.json(
        {
          error:
            "Gemini API 키가 올바르지 않습니다. (API 키에 한글이나 허용되지 않는 문자가 포함되어 있습니다.)",
        },
        { status: 400 },
      );
    }

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 },
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-3.5-flash-lite",
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    const cleanedText = extractValidJson(text.trim());

    try {
      return NextResponse.json({ data: JSON.parse(cleanedText) });
    } catch (parseError: any) {
      console.warn(
        "Initial JSON parse failed, attempting to repair Gemini output:",
        parseError.message,
      );

      try {
        const repairedText = jsonrepair(cleanedText);
        return NextResponse.json({ data: JSON.parse(repairedText) });
      } catch (retryError: any) {
        console.error(
          "Failed to parse repaired JSON. Error:",
          retryError.message,
        );
        console.error("Raw Gemini Output End Snippet:", text.slice(-300));
        console.error("Cleaned Text End Snippet:", cleanedText.slice(-300));
        throw retryError;
      }
    }
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch from Gemini" },
      { status: 500 },
    );
  }
}
