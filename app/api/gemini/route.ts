import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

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

    // Extract only the JSON portion from the response (handles leading/trailing explanations or markdown code blocks)
    let cleanedText = text.trim();
    const firstBracket = cleanedText.indexOf("[");
    const firstBrace = cleanedText.indexOf("{");
    let startIdx = -1;
    let endIdx = -1;

    if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
      startIdx = firstBracket;
      endIdx = cleanedText.lastIndexOf("]");
    } else if (firstBrace !== -1) {
      startIdx = firstBrace;
      endIdx = cleanedText.lastIndexOf("}");
    }

    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      cleanedText = cleanedText.slice(startIdx, endIdx + 1);
    }

    try {
      return NextResponse.json({ data: JSON.parse(cleanedText) });
    } catch (parseError: any) {
      console.warn("Initial JSON parse failed, attempting to repair Gemini output:", parseError);
      console.warn("Cleaned text info - Length:", cleanedText.length);
      console.warn("Cleaned text end snippet:", cleanedText.slice(-300));
      
      // Repair common Gemini JSON escaping bugs:
      // 1. Double escaped quotes on property values (e.g., : \"value\" -> : "value")
      cleanedText = cleanedText.replace(/:\s*\\"/g, ': "');
      // 2. Double escaped quotes at the end of properties (e.g., \", -> ", or \"} -> "})
      cleanedText = cleanedText.replace(/\\"\s*([,}\]])/g, '"$1');
      
      try {
        return NextResponse.json({ data: JSON.parse(cleanedText) });
      } catch (retryError: any) {
        console.error("Failed to parse repaired JSON. Error:", retryError.message);
        console.error("Repaired text end snippet:", cleanedText.slice(-300));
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
