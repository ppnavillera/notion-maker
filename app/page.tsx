"use client";

import { useState } from "react";
import { SettingsPanel } from "@/components/settings-panel";
import { PreviewTable } from "@/components/preview-table";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Play, BookOpen } from "lucide-react";
import { PromptViewerModal } from "@/components/prompt-viewer-modal";
import { useAppStore } from "@/lib/store";
import { analyzeTextWithGemini } from "@/lib/gemini-service";
import { toast } from "sonner";

export default function Home() {
  const { geminiKey } = useAppStore();
  const [inputText, setInputText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [parsedData, setParsedData] = useState<any[] | null>(null);
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);

  const handleAnalyze = async () => {
    if (!geminiKey) {
      toast.error("설정 패널에서 Gemini API Key를 입력해주세요.");
      return;
    }
    if (!inputText.trim()) return;

    setIsAnalyzing(true);
    try {
      const result = await analyzeTextWithGemini(inputText, geminiKey);
      setParsedData(result);
      toast.success("분석 완료! 매핑 테이블을 확인하세요.");
    } catch (error: any) {
      toast.error(`분석 실패: ${error.message}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <main className="flex h-screen bg-background overflow-hidden font-sans">
      {/* Sidebar - Settings */}
      <aside className="w-80 border-r bg-muted/10 p-6 flex flex-col gap-6 overflow-y-auto shrink-0 z-20">
        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-500 to-purple-600 bg-clip-text text-transparent">
            Notion Maker
          </h1>
          <p className="text-xs text-muted-foreground">AI Bulk Importer</p>
        </div>
        <SettingsPanel />
        <Button 
          variant="outline" 
          className="w-full gap-2 border-dashed border-primary/40 hover:border-primary/80 transition-all text-xs h-9"
          onClick={() => setIsPromptModalOpen(true)}
        >
          <BookOpen className="w-4 h-4 text-primary" />
          영단어 프롬프트 보기
        </Button>
        <div className="mt-auto pt-6 text-xs text-muted-foreground border-t">
          <p>Local Storage Only.</p>
          <p>Built with Next.js 14 & Gemini.</p>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex-1 flex p-6 gap-6 overflow-hidden">
          {/* Input Area - Hidden when data is parsed, or make it side-by-side? 
                Requirements said: "left setting, right main". 
                "Text input and result preview".
                If parsed, maybe show preview full width? Or split?
                Let's use a conditional layout or Resizable.
                For simplicity: If data exists, Input becomes smaller or TABBED?
                Let's use Tabbed interface or just Stacked.
                Stacked is safer for bulk text.
            */}

          {parsedData ? (
            <div className="flex-1 flex flex-col min-w-0 min-h-0 animate-in fade-in zoom-in-95 duration-300">
              <Card className="flex-1 flex flex-col min-h-0 shadow-sm bg-background border-none">
                <CardHeader className="px-0 pt-0 pb-4">
                  <CardTitle className="text-lg font-medium flex justify-between items-center">
                    <span>데이터 미리보기 & 매핑</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setParsedData(null)}
                    >
                      입력창으로 돌아가기
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex-1 p-0 relative overflow-hidden flex flex-col min-h-0">
                  <PreviewTable
                    data={parsedData}
                    onReset={() => setParsedData(null)}
                  />
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="flex-1 flex flex-col gap-4 min-w-0 max-w-4xl mx-auto w-full animate-in fade-in slide-in-from-bottom-4 duration-300">
              <div className="flex flex-col gap-2 mb-4">
                <h2 className="text-2xl font-semibold tracking-tight">
                  데이터 입력
                </h2>
                <p className="text-muted-foreground">
                  정리되지 않은 텍스트, 메모, 리스트 등을 붙여넣으세요. AI가
                  자동으로 구조화합니다.
                </p>
              </div>

              <Card className="flex-1 flex flex-col shadow-lg border-muted-foreground/20">
                <CardContent className="flex-1 p-0 relative">
                  <Textarea
                    className="w-full h-full resize-none border-0 focus-visible:ring-0 p-6 text-base leading-relaxed bg-background/50"
                    placeholder={`예시:\n- 사과 (빨강, 1000원)\n- 바나나 (노랑, 2000원)\n- 포도 (보라, 3000원)\n\n또는 회의록, 독서 노트 등 무엇이든 입력하세요.`}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                  />
                  <div className="absolute bottom-6 right-6">
                    <Button
                      size="lg"
                      onClick={handleAnalyze}
                      disabled={!inputText.trim() || isAnalyzing}
                      className="gap-2 shadow-xl hover:shadow-2xl transition-all"
                    >
                      {isAnalyzing ? (
                        "분석 중..."
                      ) : (
                        <>
                          <Play className="w-5 h-5 fill-current" /> AI 구조화
                          시작
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>

      <PromptViewerModal 
        isOpen={isPromptModalOpen} 
        onClose={() => setIsPromptModalOpen(false)} 
      />
    </main>
  );
}
