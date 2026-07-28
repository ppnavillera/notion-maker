"use client";

import { useState, useEffect } from "react";
import { SettingsPanel } from "@/components/settings-panel";
import { PreviewTable } from "@/components/preview-table";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Play, BookOpen } from "lucide-react";
import { PromptViewerModal } from "@/components/prompt-viewer-modal";
import { useAppStore } from "@/lib/store";
import { analyzeTextWithGemini } from "@/lib/gemini-service";
import { sendBrowserNotification } from "@/lib/notification-service";
import { toast } from "sonner";

export default function Home() {
  const { geminiKey, enableNotifications } = useAppStore();
  const [inputText, setInputText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [parsedData, setParsedData] = useState<any[] | null>(null);
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [isQaMode, setIsQaMode] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("qa") === "true" || params.get("test") === "true" || params.has("qa") || params.has("test")) {
        setIsQaMode(true);
      }
    }
  }, []);

  const handleLoadMockData = () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      const mockData = [
        {
          "단어/표현": "procrastinate",
          "발음": "/prəˈkræstɪneɪt/",
          "의미1": "(v) (할 일을) 미루다, 꾸물거리다",
          "의미2": "없음",
          "예문": "Don't procrastinate on your homework.",
          "자주 함께 쓰는 표현": "procrastinate on, tend to procrastinate",
          "유의어": "delay, postpone, put off",
          "원어민 사용 빈도": 4
        },
        {
          "단어/표현": "meticulous",
          "발음": "/məˈtɪkjələs/",
          "의미1": "(adj) 꼼꼼한, 세심한",
          "의미2": "없음",
          "예문": "She is meticulous about her work.",
          "자주 함께 쓰는 표현": "meticulous planning, meticulous attention",
          "유의어": "thorough, precise, detailed",
          "원어민 사용 빈도": 5
        },
        {
          "단어/표현": "resilient",
          "발음": "/rɪˈzɪliənt/",
          "의미1": "(adj) 회복력 있는, 탄력 있는",
          "의미2": "없음",
          "예문": "Children are remarkably resilient.",
          "자주 함께 쓰는 표현": "resilient spirit, highly resilient",
          "유의어": "tough, adaptable, strong",
          "원어민 사용 빈도": 4
        },
        {
          "단어/표현": "ubiquitous",
          "발음": "/juːˈbɪkwɪtəs/",
          "의미1": "(adj) 어디에나 있는, 흔한",
          "의미2": "없음",
          "예문": "Smartphones have become ubiquitous in daily life.",
          "자주 함께 쓰는 표현": "ubiquitous presence, increasingly ubiquitous",
          "유의어": "omnipresent, pervasive, universal",
          "원어민 사용 빈도": 3
        },
        {
          "단어/표현": "empathy",
          "발음": "/ˈempəθi/",
          "의미1": "(n) 공감, 감정이입",
          "의미2": "없음",
          "예문": "He showed great empathy toward the victims.",
          "자주 함께 쓰는 표현": "deep empathy, feel empathy for",
          "유의어": "compassion, sympathy, understanding",
          "원어민 사용 빈도": 5
        },
        {
          "단어/표현": "pragmatic",
          "발음": "/præɡˈmætɪk/",
          "의미1": "(adj) 실용적인, 현실적인",
          "의미2": "없음",
          "예문": "We need a pragmatic approach to this problem.",
          "자주 함께 쓰는 표현": "pragmatic approach, pragmatic solution",
          "유의어": "practical, realistic, sensible",
          "원어민 사용 빈도": 4
        },
        {
          "단어/표현": "serendipity",
          "발음": "/ˌserənˈdɪpəti/",
          "의미1": "(n) 뜻밖의 행운, 우연한 발견",
          "의미2": "없음",
          "예문": "Finding this rare book was pure serendipity.",
          "자주 함께 쓰는 표현": "happy serendipity, pure serendipity",
          "유의어": "fluke, chance, coincidence",
          "원어민 사용 빈도": 3
        },
        {
          "단어/표현": "ephemeral",
          "발음": "/ɪˈfemərəl/",
          "의미1": "(adj) 덧없는, 단명하는, 일시적인",
          "의미2": "없음",
          "예문": "Fame in the digital age is often ephemeral.",
          "자주 함께 쓰는 표현": "ephemeral nature, ephemeral joy",
          "유의어": "transient, fleeting, short-lived",
          "원어민 사용 빈도": 2
        },
        {
          "단어/표현": "candid",
          "발음": "/ˈkændɪd/",
          "의미1": "(adj) 솔직한, 있는 그대로의",
          "의미2": "없음",
          "예문": "Thank you for your candid opinion.",
          "자주 함께 쓰는 표현": "candid view, candid feedback, candid camera",
          "유의어": "frank, honest, straightforward",
          "원어민 사용 빈도": 4
        },
        {
          "단어/표현": "eloquent",
          "발음": "/ˈeləkwənt/",
          "의미1": "(adj) 웅변의, 유창한, 감동적인",
          "의미2": "없음",
          "예문": "She gave an eloquent speech on human rights.",
          "자주 함께 쓰는 표현": "eloquent speaker, eloquent testimony",
          "유의어": "articulate, persuasive, expressive",
          "원어민 사용 빈도": 4
        },
        {
          "단어/표현": "fastidious",
          "발음": "/fæˈstɪdiəs/",
          "의미1": "(adj) 세심한, 까다로운",
          "의미2": "없음",
          "예문": "He is fastidious about personal hygiene.",
          "자주 함께 쓰는 표현": "fastidious attention, fastidious taste",
          "유의어": "fussy, meticulous, demanding",
          "원어민 사용 빈도": 2
        },
        {
          "단어/표현": "gregarious",
          "발음": "/ɡrɪˈɡeəriəs/",
          "의미1": "(adj) 사교적인, 남과 어울리기 좋아하는",
          "의미2": "없음",
          "예문": "She is a warm and gregarious person.",
          "자주 함께 쓰는 표현": "gregarious personality, gregarious nature",
          "유의어": "sociable, outgoing, friendly",
          "원어민 사용 빈도": 3
        },
        {
          "단어/표현": "lucrative",
          "발음": "/ˈluːkrətɪv/",
          "의미1": "(adj) 수익성이 좋은, 돈벌이가 되는",
          "의미2": "없음",
          "예문": "It proved to be a lucrative business opportunity.",
          "자주 함께 쓰는 표현": "lucrative business, lucrative contract",
          "유의어": "profitable, remunerative, gainful",
          "원어민 사용 빈도": 4
        },
        {
          "단어/표현": "nostalgic",
          "발음": "/nɒˈstældʒɪk/",
          "의미1": "(adj) 향수를 불러일으키는, 그리운",
          "의미2": "없음",
          "예문": "Listening to old songs makes me feel nostalgic.",
          "자주 함께 쓰는 표현": "feel nostalgic, nostalgic feeling",
          "유의어": "wistful, sentimental, longing",
          "원어민 사용 빈도": 5
        },
        {
          "단어/표현": "ostentatious",
          "발음": "/ˌɒstenˈteɪʃəs/",
          "의미1": "(adj) 과시하는, 과장된",
          "의미2": "없음",
          "예문": "They live in an ostentatious house on the hill.",
          "자주 함께 쓰는 표현": "ostentatious display, ostentatious wealth",
          "유의어": "showy, pretentious, flashy",
          "원어민 사용 빈도": 2
        },
        {
          "단어/표현": "quintessential",
          "발음": "/ˌkwɪntɪˈsenʃl/",
          "의미1": "(adj) 전형적인, 본질적인",
          "의미2": "없음",
          "예문": "He is the quintessential English gentleman.",
          "자주 함께 쓰는 표현": "quintessential example, quintessential style",
          "유의어": "archetypal, classic, typical",
          "원어민 사용 빈도": 3
        },
        {
          "단어/표현": "scrutinize",
          "발음": "/ˈskruːtənaɪz/",
          "의미1": "(v) 면밀히 조사하다, 정밀하게 살펴보다",
          "의미2": "없음",
          "예문": "The audit team will scrutinize every document.",
          "자주 함께 쓰는 표현": "scrutinize closely, scrutinize details",
          "유의어": "examine, inspect, analyze",
          "원어민 사용 빈도": 4
        },
        {
          "단어/표현": "tenacious",
          "발음": "/təˈneɪʃəs/",
          "의미1": "(adj) 집요한, 완강한, 끈기 있는",
          "의미2": "없음",
          "예문": "She has a tenacious grip on her principles.",
          "자주 함께 쓰는 표현": "tenacious effort, tenacious spirit",
          "유의어": "persistent, determined, stubborn",
          "원어민 사용 빈도": 3
        },
        {
          "단어/표현": "vindicate",
          "발음": "/ˈvɪndɪkeɪt/",
          "의미1": "(v) 무죄를 입증하다, 정당함을 증명하다",
          "의미2": "없음",
          "예문": "The new evidence helped vindicate his reputation.",
          "자주 함께 쓰는 표현": "vindicate ones claim, fully vindicated",
          "유의어": "exonerate, justify, acquit",
          "원어민 사용 빈도": 3
        },
        {
          "단어/표현": "zealous",
          "발음": "/ˈzeləs/",
          "의미1": "(adj) 열성적인, 열렬한",
          "의미2": "없음",
          "예문": "He is a zealous supporter of environmental causes.",
          "자주 함께 쓰는 표현": "zealous advocate, overly zealous",
          "유의어": "passionate, enthusiastic, ardent",
          "원어민 사용 빈도": 3
        }
      ];

      setParsedData(mockData);
      setIsAnalyzing(false);
      toast.success("🧪 20개 샘플 데이터가 로드되었습니다!");

      if (enableNotifications) {
        sendBrowserNotification("✨ AI 구조화 완료!", {
          body: `${mockData.length}개의 항목 생성이 완료되었습니다. 클릭하여 결과를 확인하세요.`,
        });
      }
    }, 1500);
  };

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

      if (enableNotifications) {
        sendBrowserNotification("✨ AI 구조화 완료!", {
          body: `${result?.length || 0}개의 항목 생성이 완료되었습니다. 클릭하여 결과를 확인하세요.`,
        });
      }
    } catch (error: any) {
      toast.error(`분석 실패: ${error.message}`);
      if (enableNotifications) {
        sendBrowserNotification("❌ AI 구조화 실패", {
          body: `에러가 발생했습니다: ${error.message}`,
        });
      }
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
        <SettingsPanel isQaMode={isQaMode} />
        {isQaMode && (
          <Button 
            variant="outline" 
            className="w-full gap-2 border-dashed border-amber-500/50 text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 text-xs h-9"
            onClick={handleLoadMockData}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? "데이터 생성 중..." : "🧪 20개 샘플 데이터 불러오기"}
          </Button>
        )}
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
                    isQaMode={isQaMode}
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
                  <div className="absolute bottom-6 right-6 flex items-center gap-3">
                    {isQaMode && (
                      <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        onClick={handleLoadMockData}
                        disabled={isAnalyzing}
                        className="gap-2 border-dashed border-amber-500/50 text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 shadow-md"
                      >
                        {isAnalyzing ? "데이터 생성 중..." : "🧪 20개 샘플 불러오기 (테스트용)"}
                      </Button>
                    )}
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
