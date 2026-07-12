import { Client } from "@notionhq/client";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { apiKey, endpoint, method, ...args } = body;

    // apiKey: Notion Integration Token
    // endpoint: e.g., 'databases/QUERY_ID/query' or 'pages'
    // method: 'GET', 'POST', 'PATCH', etc.
    // args: body parameters for the Notion request

    if (!apiKey) {
      return NextResponse.json(
        { error: "Notion API Key is required" },
        { status: 401 }
      );
    }

    const notion = new Client({
      auth: apiKey,
      notionVersion: "2025-09-03",
    });

    // Use the raw request method to keep the proxy flexible
    const response = await notion.request({
      path: endpoint,
      method: method || "GET",
      body: args.body ? args.body : undefined,
      query: args.query ? args.query : undefined,
    });

    return NextResponse.json(response);
  } catch (error: any) {
    console.error("Notion API Error:", error);
    return NextResponse.json(
      {
        error: error.message || "Failed to fetch from Notion",
        code: error.code,
      },
      { status: error.status || 500 }
    );
  }
}
