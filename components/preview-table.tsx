"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Loader2, UploadCloud, Trash2, Plus, AlertTriangle, XCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import {
  getDatabaseSchema,
  bulkUploadToNotion,
  type NotionSchema,
} from "@/lib/notion-service";
import { toast } from "sonner";
import { useAppStore } from "@/lib/store";
import { sendBrowserNotification } from "@/lib/notification-service";

interface PreviewTableProps {
  data: any[];
  onReset: () => void;
  isQaMode?: boolean;
}

export function PreviewTable({ data, onReset, isQaMode = false }: PreviewTableProps) {
  const { notionKey, databaseId, enableNotifications } = useAppStore();
  const [schema, setSchema] = useState<NotionSchema | null>(null);
  const [isLoadingSchema, setIsLoadingSchema] = useState(false);
  const [mapping, setMapping] = useState<Record<string, string>>({});

  // Local table state to allow modifications
  const [tableData, setTableData] = useState<any[]>(data);
  const [editingCell, setEditingCell] = useState<{ rowIndex: number; columnKey: string } | null>(null);
  const [editValue, setEditValue] = useState("");

  const [isUploading, setIsUploading] = useState(false);
  const [isMockMode, setIsMockMode] = useState(false);
  const [progress, setProgress] = useState(0);
  const [rowStatuses, setRowStatuses] = useState<
    Record<number, { status: "success" | "error"; error?: string }>
  >({});
  const [uploadStatus, setUploadStatus] = useState<{
    total: number;
    success: number;
    failed: number;
    failedItems: { index: number; title: string; error: string }[];
  } | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  // Sync state if props change
  useEffect(() => {
    setTableData(data);
  }, [data]);

  // Extract columns from first item
  const columns = useMemo(() => {
    return tableData.length > 0 ? Object.keys(tableData[0]) : [];
  }, [tableData]);

  // Auto-map if names match or synonyms match
  useEffect(() => {
    if (schema && columns.length > 0) {
      const newMapping: Record<string, string> = {};
      
      const KEY_SYNONYMS: Record<string, string[]> = {
        "단어/표현": ["단어/표현", "단어", "표현", "이름", "단어명", "word", "phrase", "expression", "title", "name"],
        "발음": ["발음", "기호", "발음기호", "pronunciation", "ipa", "sound"],
        "의미1": ["의미1", "의미", "뜻", "뜻1", "meaning1", "meaning", "definition", "def"],
        "의미2": ["의미2", "뜻2", "meaning2"],
        "예문": ["예문", "예시", "example", "sentence", "eg"],
        "자주 함께 쓰는 표현": ["자주 함께 쓰는 표현", "자주 함께 쓰는 표현들", "연어", "collocations", "collocation", "collo"],
        "유의어": ["유의어", "동의어", "synonyms", "synonym", "syn"],
        "유의어와의 차이": ["유의어와의 차이", "차이점", "차이", "synonym difference", "synonym_difference", "difference", "diff"],
        "반의어": ["반의어", "antonyms", "antonym", "ant"],
        "격식 수준": ["격식 수준", "격식", "formality", "register", "level"],
        "뉘앙스 및 사용 상황": ["뉘앙스 및 사용 상황", "뉘앙스", "상황", "사용 상황", "nuance", "context", "usage"],
        "원어민 사용 빈도": ["원어민 사용 빈도", "사용 빈도", "빈도", "별점", "frequency", "native frequency", "stars"]
      };

      columns.forEach((col) => {
        const colNormalized = col.toLowerCase().replace(/[\s_/]/g, "");

        // 1. Direct match (case-insensitive & normalize spaces/underscores)
        let match = Object.values(schema).find(
          (p) => p.name.toLowerCase().replace(/[\s_/]/g, "") === colNormalized
        );

        // 2. Synonym match
        if (!match) {
          const standardKey = Object.keys(KEY_SYNONYMS).find(
            (k) => k.toLowerCase().replace(/[\s_/]/g, "") === colNormalized
          );
          
          if (standardKey) {
            const synonyms = KEY_SYNONYMS[standardKey];
            match = Object.values(schema).find((p) => {
              const propNormalized = p.name.toLowerCase().replace(/[\s_/]/g, "");
              return synonyms.some(
                (syn) => syn.toLowerCase().replace(/[\s_/]/g, "") === propNormalized
              );
            });
          }
        }

        if (match) {
          newMapping[col] = match.name;
        }
      });
      setMapping((prev) => ({ ...prev, ...newMapping }));
    }
  }, [schema, columns]);

  const handleMockFetchSchema = () => {
    const mockSchema: NotionSchema = {
      "단어/표현": { id: "1", name: "단어/표현", type: "title" },
      "발음": { id: "2", name: "발음", type: "rich_text" },
      "의미1": { id: "3", name: "의미1", type: "rich_text" },
      "의미2": { id: "4", name: "의미2", type: "rich_text" },
      "예문": { id: "5", name: "예문", type: "rich_text" },
      "자주 함께 쓰는 표현": { id: "6", name: "자주 함께 쓰는 표현", type: "multi_select" },
      "유의어": { id: "7", name: "유의어", type: "multi_select" },
      "원어민 사용 빈도": { id: "8", name: "원어민 사용 빈도", type: "number" },
    };
    setSchema(mockSchema);
    setIsMockMode(true);
    toast.success("🧪 QA 테스트용 가상 DB 스키마가 로드되었습니다.");
  };

  const handleFetchSchema = async () => {
    if (!notionKey || !databaseId) {
      toast.error("Notion API Key와 Database ID를 설정해주세요.");
      return;
    }

    setIsLoadingSchema(true);
    setIsMockMode(false);
    try {
      const fetchedSchema = await getDatabaseSchema(databaseId, notionKey);
      setSchema(fetchedSchema);
      toast.success("데이터베이스 스키마를 불러왔습니다.");
    } catch (error: any) {
      toast.error(`스키마 로드 실패: ${error.message}`);
    } finally {
      setIsLoadingSchema(false);
    }
  };

  const handleAddRow = () => {
    const newRow: Record<string, any> = {};
    columns.forEach((col) => {
      newRow[col] = "";
    });
    setTableData((prev) => [...prev, newRow]);
    toast.success("새 행이 추가되었습니다.");
  };

  const handleDeleteRow = (index: number) => {
    setTableData((prev) => prev.filter((_, i) => i !== index));
    toast.success("행이 삭제되었습니다.");
  };

  const startEditing = (rowIndex: number, columnKey: string, initialValue: any) => {
    setEditingCell({ rowIndex, columnKey });
    setEditValue(
      initialValue === null || initialValue === undefined
        ? ""
        : typeof initialValue === "object"
        ? JSON.stringify(initialValue)
        : String(initialValue)
    );
  };

  const saveEdit = () => {
    if (!editingCell) return;
    const { rowIndex, columnKey } = editingCell;
    setTableData((prev) => {
      const updated = [...prev];
      updated[rowIndex] = {
        ...updated[rowIndex],
        [columnKey]: editValue,
      };
      return updated;
    });
    setEditingCell(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      saveEdit();
    } else if (e.key === "Escape") {
      setEditingCell(null);
    }
  };

  const handleUpload = async () => {
    if (!schema) {
      toast.error("먼저 데이터베이스 스키마를 불러와주세요.");
      return;
    }

    if (tableData.length === 0) {
      toast.error("업로드할 데이터가 없습니다.");
      return;
    }

    // Check if any mapping exists
    if (Object.keys(mapping).length === 0) {
      toast.warning("매핑된 컬럼이 없습니다. 계속하시겠습니까?");
    }

    setIsUploading(true);
    setProgress(0);
    setRowStatuses({});
    setUploadStatus({ total: tableData.length, success: 0, failed: 0, failedItems: [] });

    if (isMockMode) {
      for (let i = 0; i < tableData.length; i++) {
        await new Promise((resolve) => setTimeout(resolve, 350));
        const item = tableData[i];

        // 3번째 행(i===2)과 6번째 행(i===5) 또는 데이터가 1개뿐일 때 실패 시뮬레이션
        const isError = i === 2 || i === 5;
        const errorMsg = isError
          ? i === 2
            ? "Notion API Error: property_value_type_mismatch (Mock Error)"
            : "Notion API Error: rate_limited (Mock Error: Too many requests)"
          : undefined;

        const status = isError ? "error" : "success";
        const current = i + 1;
        const total = tableData.length;
        const percentage = Math.round((current / total) * 100);
        setProgress(percentage);

        const errorText = errorMsg || "알 수 없는 오류";
        setRowStatuses((prev) => ({
          ...prev,
          [i]: { status, error: isError ? errorText : undefined },
        }));

        if (isError) {
          const itemTitle =
            item?.["단어/표현"] ||
            item?.["단어"] ||
            (columns.length > 0 ? String(item?.[columns[0]] || "") : "") ||
            `행 #${i + 1}`;

          setUploadStatus((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              failed: prev.failed + 1,
              failedItems: [
                ...prev.failedItems,
                { index: i + 1, title: itemTitle, error: errorText },
              ],
            };
          });
        } else {
          setUploadStatus((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              success: prev.success + 1,
            };
          });
        }
      }
      toast.success("🧪 QA 시뮬레이션 업로드가 완료되었습니다!");
      if (enableNotifications) {
        sendBrowserNotification("🚀 노션 업로드 완료!", {
          body: `총 ${tableData.length}개 항목 업로드 완료되었습니다. 클릭하여 결과를 확인하세요.`,
        });
      }
      setShowSuccessModal(true);
      setIsUploading(false);
      return;
    }

    try {
      await bulkUploadToNotion(
        tableData,
        mapping,
        schema,
        databaseId,
        notionKey,
        (current, total, status, error, index, item) => {
          const percentage = Math.round((current / total) * 100);
          setProgress(percentage);

          if (index !== undefined) {
            const errorMsg =
              error?.message ||
              (typeof error === "string" ? error : "알 수 없는 오류");

            setRowStatuses((prev) => ({
              ...prev,
              [index]: { status, error: status === "error" ? errorMsg : undefined },
            }));

            if (status === "error") {
              const itemTitle =
                item?.["단어/표현"] ||
                item?.["단어"] ||
                item?.["title"] ||
                item?.["Name"] ||
                (columns.length > 0 ? String(item?.[columns[0]] || "") : "") ||
                `행 #${index + 1}`;

              setUploadStatus((prev) => {
                if (!prev) return prev;
                return {
                  ...prev,
                  failed: prev.failed + 1,
                  failedItems: [
                    ...prev.failedItems,
                    { index: index + 1, title: itemTitle, error: errorMsg },
                  ],
                };
              });
            } else {
              setUploadStatus((prev) => {
                if (!prev) return prev;
                return {
                  ...prev,
                  success: prev.success + 1,
                };
              });
            }
          }
        }
      );
      toast.success("업로드가 완료되었습니다!");
      if (enableNotifications) {
        sendBrowserNotification("🚀 노션 업로드 완료!", {
          body: `총 ${tableData.length}개 항목의 노션 데이터베이스 작성이 완료되었습니다.`,
        });
      }
      setShowSuccessModal(true);
    } catch (error: any) {
      toast.error(`업로드 중 치명적인 오류 발생: ${error.message || error}`);
      if (enableNotifications) {
        sendBrowserNotification("❌ 노션 업로드 실패", {
          body: `업로드 중 오류가 발생했습니다: ${error.message || error}`,
        });
      }
    } finally {
      setIsUploading(false);
    }
  };

  if (tableData.length === 0 && data.length === 0) return null;

  return (
    <div className="flex flex-col flex-1 min-h-0 gap-4 h-full">
      <div className="flex justify-between items-center bg-muted/20 p-4 rounded-lg border shrink-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleFetchSchema}
            disabled={isLoadingSchema || isUploading}
          >
            {isLoadingSchema ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : null}
            {schema && !isMockMode ? "스키마 새로고침" : "1. Notion DB 스키마 불러오기"}
          </Button>

          {(isQaMode || isMockMode) && (
            <Button
              variant="secondary"
              size="sm"
              onClick={handleMockFetchSchema}
              disabled={isUploading}
              className="border border-dashed border-amber-500/50 text-amber-600 dark:text-amber-400 bg-amber-500/10 hover:bg-amber-500/20"
            >
              🧪 QA 가상 DB 연결 (테스트용)
            </Button>
          )}

          {schema && (
            <Badge variant="secondary" className="gap-1">
              <CheckCircle2 className="w-3 h-3 text-green-500" />
              {isMockMode ? "QA 가상 DB 연결됨" : "실제 DB 연결됨"}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleAddRow}
            disabled={isUploading}
            className="gap-1"
          >
            <Plus className="w-4 h-4" /> 행 추가
          </Button>
          <Button variant="ghost" onClick={onReset} disabled={isUploading}>
            초기화
          </Button>
          <Button onClick={handleUpload} disabled={isUploading || !schema}>
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin mr-2" />
            ) : (
              <UploadCloud className="w-4 h-4 mr-2" />
            )}
            {isUploading ? "전송 중..." : "2. Notion으로 전송"}
          </Button>
        </div>
      </div>

      {isUploading && uploadStatus && (
        <Alert className="bg-primary/5 border-primary/20">
          <UploadCloud className="h-4 w-4" />
          <AlertTitle>
            업로드 진행 중 ({uploadStatus.success + uploadStatus.failed} /{" "}
            {uploadStatus.total})
          </AlertTitle>
          <AlertDescription className="mt-2">
            <Progress value={progress} className="h-2" />
          </AlertDescription>
        </Alert>
      )}

      <div className="border rounded-md relative overflow-hidden flex-1 min-h-0 flex flex-col">
        <Table containerClassName="flex-1 overflow-auto h-full">
          <TableHeader className="sticky top-0 z-20 bg-background shadow-sm border-b">
            <TableRow className="bg-background hover:bg-background">
              {/* Actions Header */}
              <TableHead className="w-[60px] text-center sticky top-0 z-20 bg-background border-b">작업</TableHead>
              {columns.map((col) => (
                <TableHead key={col} className="min-w-[200px] sticky top-0 z-20 bg-background border-b">
                  <div className="flex flex-col gap-2 py-2">
                    <span className="font-semibold">{col}</span>
                    {schema ? (
                      <Select
                        value={mapping[col] || ""}
                        onValueChange={(val) =>
                          setMapping((prev) => ({ ...prev, [col]: val }))
                        }
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue placeholder="매핑 선택..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__skip__">(건너뛰기)</SelectItem>
                          {Object.values(schema).map((prop) => (
                            <SelectItem key={prop.id} value={prop.name}>
                              {prop.name}{" "}
                              <span className="text-muted-foreground ml-1">
                                ({prop.type})
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-xs text-muted-foreground">
                        스키마 필요
                      </span>
                    )}
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {tableData.map((row, idx) => {
              const rowStatus = rowStatuses[idx];
              return (
                <TableRow
                  key={idx}
                  className={rowStatus?.status === "error" ? "bg-destructive/5" : undefined}
                >
                  {/* Actions Header */}
                  <TableCell className="align-middle text-center">
                    <div className="flex items-center justify-center gap-1">
                      {rowStatus?.status === "success" && (
                        <Badge
                          variant="outline"
                          className="bg-green-500/10 text-green-600 border-green-500/20 p-1"
                          title="업로드 성공"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </Badge>
                      )}
                      {rowStatus?.status === "error" && (
                        <Badge
                          variant="destructive"
                          className="p-1"
                          title={`업로드 실패: ${rowStatus.error}`}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </Badge>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDeleteRow(idx)}
                        disabled={isUploading}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                  {columns.map((col) => {
                    const isEditing =
                      editingCell?.rowIndex === idx && editingCell?.columnKey === col;
                    return (
                      <TableCell
                        key={col}
                        className="align-top cursor-pointer group"
                        onDoubleClick={() => !isUploading && startEditing(idx, col, row[col])}
                      >
                        {isEditing ? (
                          <div className="space-y-1">
                            <Textarea
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onBlur={saveEdit}
                              onKeyDown={handleKeyDown}
                              className="min-h-[80px] text-xs focus-visible:ring-1 resize-y p-2 leading-relaxed"
                              autoFocus
                            />
                            <div className="text-[10px] text-muted-foreground/60 text-right select-none">
                              Enter: 저장 | Shift+Enter: 줄바꿈
                            </div>
                          </div>
                        ) : (
                          <div className="max-h-[100px] overflow-y-auto text-xs whitespace-pre-wrap min-h-[24px] group-hover:bg-muted/30 rounded p-1 transition-colors">
                            {row[col] === undefined || row[col] === null || String(row[col]).trim() === "" ? (
                              <span className="text-muted-foreground/30 italic">더블클릭하여 입력...</span>
                            ) : typeof row[col] === "object" ? (
                              JSON.stringify(row[col])
                            ) : (
                              String(row[col])
                            )}
                          </div>
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* Success Confirmation Modal */}
      {showSuccessModal && uploadStatus && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-200">
          <div className="bg-card border shadow-2xl rounded-xl max-w-md w-full p-6 space-y-6 animate-in zoom-in-95 duration-300">
            <div className="flex flex-col items-center text-center space-y-3">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center ${
                  uploadStatus.failed > 0
                    ? "bg-amber-500/10 text-amber-600"
                    : "bg-green-500/10 text-green-600 animate-bounce"
                }`}
              >
                {uploadStatus.failed > 0 ? (
                  <AlertTriangle className="w-8 h-8 text-amber-600" />
                ) : (
                  <CheckCircle2 className="w-8 h-8" />
                )}
              </div>
              <h3 className="text-xl font-semibold tracking-tight text-foreground">
                {uploadStatus.failed > 0 ? "전송 완료 (부분 실패)" : "전송 완료"}
              </h3>
              <p className="text-sm text-muted-foreground">
                노션 데이터베이스로 대량 업로드가 완료되었습니다.
              </p>
            </div>

            <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-sm border">
              <div className="flex justify-between">
                <span className="text-muted-foreground">총 데이터</span>
                <span className="font-medium">{uploadStatus.total}건</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">성공</span>
                <span className="font-medium text-green-600">{uploadStatus.success}건</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">실패</span>
                <span
                  className={`font-medium ${
                    uploadStatus.failed > 0 ? "text-destructive font-bold" : "text-muted-foreground"
                  }`}
                >
                  {uploadStatus.failed}건
                </span>
              </div>
            </div>

            {uploadStatus.failedItems && uploadStatus.failedItems.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>실패한 항목 목록 ({uploadStatus.failedItems.length}건)</span>
                </div>
                <div className="max-h-44 overflow-y-auto rounded-md border bg-destructive/5 p-3 space-y-2 text-xs">
                  {uploadStatus.failedItems.map((item, i) => (
                    <div
                      key={i}
                      className="border-b border-destructive/15 pb-2 last:border-0 last:pb-0"
                    >
                      <div className="font-medium text-foreground">
                        #{item.index}행: <span className="font-semibold text-destructive">{item.title}</span>
                      </div>
                      <div className="text-muted-foreground text-[11px] break-all mt-0.5">
                        원인: {item.error}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2 pt-2">
              <Button
                onClick={() => {
                  setShowSuccessModal(false);
                  if (uploadStatus.failed === 0) {
                    onReset();
                  }
                }}
                className="w-full shadow-lg"
              >
                {uploadStatus.failed === 0 ? "입력창으로 돌아가기" : "확인 (테이블에서 실패 항목 수정)"}
              </Button>
              {uploadStatus.failed > 0 && (
                <Button
                  variant="ghost"
                  onClick={() => {
                    setShowSuccessModal(false);
                    onReset();
                  }}
                  className="w-full text-xs text-muted-foreground"
                >
                  초기화하고 입력창으로 돌아가기
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
