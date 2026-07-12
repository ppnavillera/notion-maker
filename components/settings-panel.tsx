"use client";

import { useState, useEffect } from "react";
import { useAppStore } from "@/lib/store";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff } from "lucide-react";

export function SettingsPanel() {
  const {
    notionKey,
    geminiKey,
    databaseId,
    setNotionKey,
    setGeminiKey,
    setDatabaseId,
  } = useAppStore();
  const [showNotion, setShowNotion] = useState(false);
  const [showGemini, setShowGemini] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Avoid hydration mismatch by rendering a skeleton or empty container that matches dimensions
  if (!mounted) {
    return (
      <Card className="w-full h-fit border-none shadow-none bg-transparent">
        <CardHeader className="px-0">
          <CardTitle>설정 (Settings)</CardTitle>
          <CardDescription>Loading settings...</CardDescription>
        </CardHeader>
        <CardContent className="px-0 space-y-4">
          <div className="space-y-2">
            <div className="h-4 w-20 bg-muted/20 animate-pulse rounded" />
            <div className="h-9 w-full bg-muted/20 animate-pulse rounded" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-20 bg-muted/20 animate-pulse rounded" />
            <div className="h-9 w-full bg-muted/20 animate-pulse rounded" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full h-fit border-none shadow-none bg-transparent">
      <CardHeader className="px-0">
        <CardTitle>설정 (Settings)</CardTitle>
        <CardDescription>
          API 키와 타겟 데이터베이스를 설정하세요.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="notionKey">Notion API Key</Label>
          <div className="relative">
            <Input
              id="notionKey"
              type={showNotion ? "text" : "password"}
              value={notionKey}
              onChange={(e) => setNotionKey(e.target.value)}
              placeholder="secret_..."
            />
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
              onClick={() => setShowNotion(!showNotion)}
            >
              {showNotion ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="geminiKey">Gemini API Key</Label>
          <div className="relative">
            <Input
              id="geminiKey"
              type={showGemini ? "text" : "password"}
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIza..."
            />
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
              onClick={() => setShowGemini(!showGemini)}
            >
              {showGemini ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="databaseId">Database ID</Label>
          <Input
            id="databaseId"
            value={databaseId}
            onChange={(e) => setDatabaseId(e.target.value)}
            placeholder="32 character hex string"
          />
          <p className="text-xs text-muted-foreground">
            Notion 데이터베이스 URL에서 복사하세요.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
