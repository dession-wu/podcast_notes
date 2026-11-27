"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  FileText,
  RotateCcw,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Mic,
  X,
  Wand2,
} from "lucide-react";
import Link from "next/link";
import {
  processContent,
  analyzeContent,
  ProcessResponse,
  TemplateRecommendation,
  getTranscriptionStatus,
  saveNote,
} from "@/lib/api";
import { getTemplateName } from "@/lib/templates";
import SmartRecommendation from "@/components/template/SmartRecommendation";

export default function ContentProcessor() {
  const [transcript, setTranscript] = useState("");
  const [note, setNote] = useState<ProcessResponse["note"] | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  /* 记录本次生成笔记在笔记库中的编号，null 表示未保存成功 */
  const [savedNoteId, setSavedNoteId] = useState<number | null>(null);
  const [importedFromTranscription, setImportedFromTranscription] =
    useState(false);

  // Template selection state
  const [recommendation, setRecommendation] =
    useState<TemplateRecommendation | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState("v9");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [usedTemplate, setUsedTemplate] = useState("");
  const [recommendationInfo, setRecommendationInfo] = useState<{
    was_recommended: boolean;
    reason: string;
  } | null>(null);

  // Check for transcript from URL query parameter
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const transcriptText = params.get("transcript");
    if (transcriptText) {
      // URL import is an external source, read once after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTranscript(transcriptText);
      setImportedFromTranscription(true);
      window.history.replaceState({}, "", window.location.pathname);
    }
    const taskId = params.get("transcript_task");
    if (taskId) {
      getTranscriptionStatus(taskId).then((data) => {
        if (data.status !== "completed" || !data.result?.text) throw new Error("转录尚未完成或内容不可用，请返回文件库重试");
        setTranscript(data.result.text);
        setImportedFromTranscription(true);
      }).catch((err: unknown) => setError(err instanceof Error ? err.message : "转录导入失败"));
    }
  }, []);

  // Auto-analyze when transcript changes (debounced)
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      if (transcript.trim().length > 200) {
        setIsAnalyzing(true);
        try {
          const data = await analyzeContent({transcript_text: transcript});
          if (active) setRecommendation(data.recommendation);
        } catch {
          if (active) setRecommendation(null);
        } finally {
          if (active) setIsAnalyzing(false);
        }
      } else {
        setRecommendation(null);
        setIsAnalyzing(false);
      }
    }, 800);

    return () => { active = false; clearTimeout(timer); };
  }, [transcript]);

  const handleProcess = async () => {
    if (!transcript.trim()) return;
    setIsProcessing(true);
    setError("");

    try {
      const data = await processContent({
        transcript_text: transcript,
        template: selectedTemplate,
      });
      if (!data.success) throw new Error("生成未成功，请重试");
      setNote(data.note);
      setUsedTemplate(data.used_template);
      /* 记录后端自动入库结果，用于提示用户 */
      setSavedNoteId(data.saved_note_id ?? null);
      setRecommendationInfo(null);
      if (data.recommendation_info?.was_recommended) {
        setRecommendationInfo({
          was_recommended: true,
          reason: data.recommendation_info.reason,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "处理失败，请重试");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveAgain = async () => {
    if (!note || isProcessing) return;
    setIsProcessing(true);
    setError("");
    try {
      const result = await saveNote({...note, template: usedTemplate});
      setSavedNoteId(result.note.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败，请复制笔记保留内容");
    } finally { setIsProcessing(false); }
  };

  const handleCopy = async () => {
    if (!note) return;
    try {
      const text = `${note.title}\n\n${note.content}\n\n${note.tags.map((t) => `#${t}`).join(" ")}`;
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Copy failed:", err);
      alert("复制失败，请手动复制内容");
    }
  };

  const dismissImportNotice = () => {
    setImportedFromTranscription(false);
  };

  const handleAcceptRecommendation = () => {
    if (recommendation) {
      setSelectedTemplate(recommendation.recommended_template);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Input */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Import notice */}
        <AnimatePresence>
          {importedFromTranscription && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 flex items-center justify-between rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3"
            >
              <div className="flex items-center gap-2">
                <Mic className="h-4 w-4 text-emerald-400" />
                <p className="text-xs text-emerald-400">
                  已从转录结果导入文本
                </p>
              </div>
              <button
                onClick={dismissImportNotice}
                className="rounded-lg p-1 transition hover:bg-emerald-500/10"
              >
                <X className="h-3 w-3 text-emerald-400" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4"
            >
              <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-400" />
              <p className="text-sm text-red-400">{error}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5">
          <div className="mb-4 flex items-center gap-2">
            <FileText className="h-4 w-4 text-gray-500" />
            <label htmlFor="transcript-input" className="text-sm text-gray-300">转写文本</label>
          </div>
          <textarea id="transcript-input"
            disabled={isProcessing}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="在此粘贴播客转录文本，或从文件库选择音频进行转录..."
            className="h-64 w-full resize-none bg-transparent text-sm leading-relaxed text-gray-300 placeholder-gray-600 focus:outline-none"
          />
          <div className="mt-4 flex items-center justify-between border-t border-white/[0.04] pt-4">
            <span className="text-xs text-gray-600">
              {transcript.length} 字符
              {isAnalyzing && (
                <span className="ml-2 text-amber-400/60">
                  <Wand2 className="mr-1 inline h-3 w-3" />
                  分析中...
                </span>
              )}
            </span>
            <div className="flex gap-2">
              {transcript && (
                <button
                  onClick={() => setTranscript("")}
                  disabled={isProcessing}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-500 transition-colors hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  清空
                </button>
              )}
              <button
                onClick={handleProcess}
                disabled={isProcessing || !transcript.trim()}
                className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-xs font-medium text-black transition-all hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isProcessing ? (
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 1,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                    className="h-3 w-3 rounded-full border-2 border-black/20 border-t-black"
                  />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                {isProcessing ? "处理中..." : "生成笔记"}
              </button>
            </div>
          </div>
        </div>

        {/* Template Selection */}
        <div className="mt-5">
          <SmartRecommendation
            recommendation={recommendation}
            selectedTemplate={selectedTemplate}
            onSelectTemplate={setSelectedTemplate}
            onAcceptRecommendation={handleAcceptRecommendation}
            disabled={isProcessing}
          />
        </div>
      </motion.div>

      {/* Output */}
      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >

        <AnimatePresence mode="wait">
          {note ? (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5"
            >
              {/* Template Info */}
              {usedTemplate && (
                <div className="mb-4 flex items-center justify-between rounded-xl bg-white/5 p-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-amber-400/60" />
                    <span className="text-xs text-white/60">
                      使用模板：
                      <span className="font-medium text-white/80">
                        {getTemplateName(usedTemplate)}
                      </span>
                    </span>
                  </div>
                  {recommendationInfo?.was_recommended && (
                    <span className="text-[10px] text-amber-400/60">
                      {recommendationInfo.reason}
                    </span>
                  )}
                </div>
              )}

              {/* 笔记保存状态提示 */}
              {savedNoteId !== null ? (
                <div className="mb-4 flex items-center justify-between rounded-xl border border-green-500/20 bg-green-500/5 p-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-green-400" />
                    <span className="text-xs text-green-300/80">
                      已保存到我的笔记（编号 #{savedNoteId}），刷新页面不会丢失
                    </span>
                  </div>
                  <Link
                    href="/dashboard/notes"
                    className="shrink-0 rounded-lg bg-green-500/10 px-3 py-1.5 text-xs text-green-300 transition-colors hover:bg-green-500/20"
                  >
                    查看
                  </Link>
                </div>
              ) : (
                <div className="mb-4 flex items-center gap-2 rounded-xl bg-white/5 p-3">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-400/70" />
                  <span className="text-xs text-amber-200/60">
                    自动保存失败，请重试保存或复制内容
                  </span>
                  <button onClick={handleSaveAgain} disabled={isProcessing} className="ml-auto shrink-0 rounded-lg bg-white/5 px-3 py-1.5 text-xs text-gray-300 disabled:opacity-50">重试保存</button>
                </div>
              )}

              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-medium text-white">
                  {note.title}
                </h3>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-500 transition-colors hover:text-white"
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-green-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copied ? "已复制" : "复制"}
                </button>
              </div>

              <div className="prose prose-invert prose-sm mb-4 max-w-none">
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-gray-300">
                  {note.content}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {note.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="rounded-lg border border-white/[0.06] bg-white/[0.04] px-2 py-1 text-[10px] text-gray-400"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex h-80 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5"
            >
              <div className="text-center">
                <Sparkles className="mx-auto mb-3 h-8 w-8 text-gray-700" />
                <p className="text-sm text-gray-400">生成后的笔记会显示在这里。</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
