"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Loader2, Copy, Check, X } from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";

interface PromptViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PromptViewerModal({ isOpen, onClose }: PromptViewerModalProps) {
  const [markdown, setMarkdown] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      const fetchPrompt = async () => {
        setIsLoading(true);
        try {
          const response = await fetch("/prompts/vocabulary-prompt.md");
          if (!response.ok) {
            throw new Error("Failed to load prompt markdown");
          }
          const text = await response.text();
          setMarkdown(text);
        } catch (error: any) {
          console.error(error);
          toast.error("프롬프트 파일을 로드하는 데 실패했습니다.");
        } finally {
          setIsLoading(false);
        }
      };

      fetchPrompt();
    }
  }, [isOpen]);

  const handleCopy = async () => {
    if (!markdown) return;
    try {
      // 복사 시, Notion에 넣는 순수한 역할을 위해 마크다운 내용 전체를 복사
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      toast.success("프롬프트가 클립보드에 복사되었습니다!");
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("복사 실패:", err);
      toast.error("복사에 실패했습니다. 수동으로 복사해주세요.");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-200">
      <div className="bg-card border shadow-2xl rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col p-6 animate-in zoom-in-95 duration-300 relative">
        
        {/* Header */}
        <div className="flex justify-between items-center pb-4 border-b">
          <div className="flex flex-col gap-1">
            <h3 className="text-lg font-bold tracking-tight text-foreground">
              영단어 정리 프롬프트 가이드
            </h3>
            <p className="text-xs text-muted-foreground">
              이 마크다운 내용을 복사해 LLM(ChatGPT, Claude 등)에 전달하여 영어 단어 데이터를 추출하세요.
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 text-muted-foreground hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Content (Markdown View) */}
        <div className="flex-1 overflow-y-auto my-4 pr-1 border rounded-lg bg-muted/10 p-5 scrollbar-thin">
          {isLoading ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm gap-2">
              <Loader2 className="w-5 h-5 animate-spin" />
              프롬프트 로드 중...
            </div>
          ) : (
            <article className="text-sm leading-relaxed text-foreground select-text max-w-none prose dark:prose-invert">
              <ReactMarkdown
                components={{
                  h1: ({ children }) => (
                    <h1 className="text-xl font-bold tracking-tight border-b pb-2 mb-4 mt-2 text-primary">
                      {children}
                    </h1>
                  ),
                  h2: ({ children }) => (
                    <h2 className="text-lg font-semibold tracking-tight mb-2 mt-5 text-foreground">
                      {children}
                    </h2>
                  ),
                  ul: ({ children }) => (
                    <ul className="list-disc pl-5 space-y-1 mb-4 text-muted-foreground">
                      {children}
                    </ul>
                  ),
                  li: ({ children }) => (
                    <li className="leading-relaxed">{children}</li>
                  ),
                  p: ({ children }) => (
                    <p className="mb-4 text-foreground/90">{children}</p>
                  ),
                  code: ({ children }) => (
                    <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono font-semibold text-pink-600 dark:text-pink-400">
                      {children}
                    </code>
                  ),
                  pre: ({ children }) => (
                    <pre className="bg-muted/80 p-4 rounded-lg overflow-x-auto font-mono text-xs my-4 border text-foreground/80 whitespace-pre-wrap leading-normal">
                      {children}
                    </pre>
                  ),
                  hr: () => <hr className="my-6 border-muted" />,
                }}
              >
                {markdown}
              </ReactMarkdown>
            </article>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="flex justify-end gap-2 pt-3 border-t">
          <Button variant="outline" onClick={onClose}>
            닫기
          </Button>
          <Button onClick={handleCopy} disabled={isLoading || !markdown} className="gap-2 shadow-lg">
            {copied ? (
              <>
                <Check className="w-4 h-4 text-green-500" />
                복사 완료
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                전체 프롬프트 복사
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
