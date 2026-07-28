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
import { Eye, EyeOff, Bell, BellRing, BellOff, Copy, Check } from "lucide-react";
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  sendBrowserNotification,
} from "@/lib/notification-service";
import { toast } from "sonner";

interface SettingsPanelProps {
  isQaMode?: boolean;
}

export function SettingsPanel({ isQaMode = false }: SettingsPanelProps) {
  const {
    notionKey,
    geminiKey,
    databaseId,
    enableNotifications,
    setNotionKey,
    setGeminiKey,
    setDatabaseId,
    setEnableNotifications,
  } = useAppStore();
  const [showNotion, setShowNotion] = useState(false);
  const [showGemini, setShowGemini] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<
    NotificationPermission | "unsupported"
  >("default");
  const [isQaModeState, setIsQaModeState] = useState(false);
  const [mounted, setMounted] = useState(false);

  const handleCopy = async (text: string, label: string, keyName: string) => {
    if (!text) {
      toast.error(`${label}이(가) 비어 있습니다.`);
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label}이(가) 클립보드에 복사되었습니다.`);
      setCopiedField(keyName);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      toast.error("복사에 실패했습니다.");
    }
  };

  useEffect(() => {
    setMounted(true);
    setPermissionStatus(getNotificationPermissionStatus());
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("qa") === "true" || params.get("test") === "true" || params.has("qa") || params.has("test")) {
        setIsQaModeState(true);
      }
    }
  }, []);

  const isQa = isQaMode || isQaModeState;

  const handleRequestPermission = async () => {
    const status = await requestNotificationPermission();
    setPermissionStatus(status);
    if (status === "granted") {
      toast.success("브라우저 알림 권한이 허용되었습니다!");
      sendBrowserNotification("🔔 알림 설정 완료", {
        body: "AI 구조화가 완료되면 이처럼 브라우저 알림이 발송됩니다.",
      });
    } else if (status === "denied") {
      toast.error("알림 권한이 거부되었습니다. 브라우저 주소창 서류함/설정에서 권한을 변경해주세요.");
    }
  };

  const handleTestNotification = () => {
    if (permissionStatus !== "granted") {
      toast.error("먼저 알림 권한을 허용해주세요.");
      return;
    }
    sendBrowserNotification("🧪 테스트 알림", {
      body: "AI 구조화가 완료되었을 때 표시되는 알림 예시입니다!",
    });
    toast.success("테스트 알림을 발송했습니다.");
  };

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
              className="pr-16"
            />
            <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => handleCopy(notionKey, "Notion API Key", "notion")}
                title="클립보드에 복사"
              >
                {copiedField === "notion" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => setShowNotion(!showNotion)}
                title={showNotion ? "숨기기" : "보기"}
              >
                {showNotion ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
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
              className="pr-16"
            />
            <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => handleCopy(geminiKey, "Gemini API Key", "gemini")}
                title="클립보드에 복사"
              >
                {copiedField === "gemini" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => setShowGemini(!showGemini)}
                title={showGemini ? "숨기기" : "보기"}
              >
                {showGemini ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="databaseId">Database ID</Label>
          <div className="relative">
            <Input
              id="databaseId"
              value={databaseId}
              onChange={(e) => setDatabaseId(e.target.value)}
              placeholder="32 character hex string"
              className="pr-9"
            />
            <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => handleCopy(databaseId, "Database ID", "database")}
                title="클립보드에 복사"
              >
                {copiedField === "database" ? (
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Notion 데이터베이스 URL에서 복사하세요.
          </p>
        </div>

        {/* Notification Settings */}
        <div className="space-y-2 pt-2 border-t">
          <div className="flex items-center justify-between">
            <Label className="flex items-center gap-1.5 text-xs font-semibold">
              <Bell className="w-3.5 h-3.5 text-primary" />
              작업 완료 브라우저 알림
            </Label>
            {permissionStatus === "granted" ? (
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-500/15 px-2 py-0.5 rounded-full flex items-center gap-1 border border-emerald-500/30">
                <BellRing className="w-3 h-3 text-emerald-500" /> 허용됨
              </span>
            ) : permissionStatus === "denied" ? (
              <span className="text-[10px] text-rose-500 font-medium bg-rose-500/10 px-2 py-0.5 rounded-full flex items-center gap-1 border border-rose-500/20">
                <BellOff className="w-3 h-3" /> 차단됨
              </span>
            ) : (
              <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                미설정
              </span>
            )}
          </div>
          
          <p className="text-[11px] text-muted-foreground leading-snug">
            다른 탭이나 프로그램을 이용 중일 때 AI 분석/노션 업로드가 끝나면 브라우저 알림으로 안내합니다.
          </p>

          <div className="flex items-center justify-between pt-1">
            {permissionStatus !== "granted" ? (
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs h-8 gap-1.5 border-primary/30 hover:bg-primary/5"
                onClick={handleRequestPermission}
              >
                <BellRing className="w-3.5 h-3.5 text-primary" />
                알림 권한 켜기
              </Button>
            ) : (
              <div className="flex items-center justify-between w-full gap-2">
                {isQa && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="flex-1 text-xs h-8 gap-1 border border-dashed border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20"
                    onClick={handleTestNotification}
                  >
                    <Bell className="w-3 h-3 text-amber-500" />
                    🧪 테스트 알림
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className={`text-xs h-8 font-medium gap-1.5 transition-all ${
                    isQa ? "px-3" : "w-full"
                  } ${
                    enableNotifications
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40 hover:bg-emerald-500/25 shadow-sm"
                      : "bg-muted/50 text-muted-foreground border-border hover:bg-muted"
                  }`}
                  onClick={() => setEnableNotifications(!enableNotifications)}
                >
                  {enableNotifications ? (
                    <>
                      <BellRing className="w-3.5 h-3.5 text-emerald-500 fill-emerald-500/20" />
                      <span>알림 켜짐 (ON)</span>
                    </>
                  ) : (
                    <>
                      <BellOff className="w-3.5 h-3.5 text-muted-foreground/70" />
                      <span>알림 꺼짐 (OFF)</span>
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
