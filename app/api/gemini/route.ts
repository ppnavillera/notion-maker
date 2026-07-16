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
      model: "gemini-3-flash-preview",
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Clean markdown code blocks if present
    let cleanedText = text.replace(/^```json\s*/i, "").replace(/```$/, "").trim();

    try {
      return NextResponse.json({ data: JSON.parse(cleanedText) });
    } catch (parseError) {
      console.warn("Initial JSON parse failed, attempting to repair Gemini output:", parseError);
      
      // Repair common Gemini JSON escaping bugs:
      // 1. Double escaped quotes on property values (e.g., : \"value\" -> : "value")
      cleanedText = cleanedText.replace(/:\s*\\"/g, ': "');
      // 2. Double escaped quotes at the end of properties (e.g., \", -> ", or \"} -> "})
      cleanedText = cleanedText.replace(/\\"\s*([,}\]])/g, '"$1');
      
      // Try parsing again
      return NextResponse.json({ data: JSON.parse(cleanedText) });
    }
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch from Gemini" },
      { status: 500 }
    );
  }
}
