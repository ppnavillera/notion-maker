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

    if (char === '\\') {
      escape = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      continue;
    }

    if (!inString) {
      if (char === '[' || char === '{') {
        if (depth === 0) {
          startIdx = i;
        }
        depth++;
      } else if (char === ']' || char === '}') {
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
        { status: 401 }
      );
    }

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt is required" },
        { status: 400 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-3.1-flash-lite",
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
      console.warn("Initial JSON parse failed, attempting to repair Gemini output:", parseError.message);
      
      try {
        const repairedText = jsonrepair(cleanedText);
        return NextResponse.json({ data: JSON.parse(repairedText) });
      } catch (retryError: any) {
        console.error("Failed to parse repaired JSON. Error:", retryError.message);
        console.error("Raw Gemini Output End Snippet:", text.slice(-300));
        console.error("Cleaned Text End Snippet:", cleanedText.slice(-300));
        throw retryError;
      }
    }
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch from Gemini" },
      { status: 500 }
    );
  }
}
