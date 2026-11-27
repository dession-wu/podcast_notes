"use client";

import { motion } from "framer-motion";
import { Sparkles, Check, ChevronDown, Wand2 } from "lucide-react";
import { useState } from "react";
import { TemplateRecommendation } from "@/lib/api";
import { getTemplateByAlias } from "@/lib/templates";
import TemplateSelector from "./TemplateSelector";

interface SmartRecommendationProps {
  recommendation: TemplateRecommendation | null;
  selectedTemplate: string;
  onSelectTemplate: (alias: string) => void;
  onAcceptRecommendation: () => void;
  disabled?: boolean;
}

export default function SmartRecommendation({
  recommendation,
  selectedTemplate,
  onSelectTemplate,
  onAcceptRecommendation,
  disabled = false,
}: SmartRecommendationProps) {
  const [showSelector, setShowSelector] = useState(false);

  if (!recommendation) {
    return <div className="space-y-3"><div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 px-4 py-3"><span className="text-sm text-gray-300">{getTemplateByAlias(selectedTemplate)?.name || '笔记风格'}</span><button type="button" disabled={disabled} aria-expanded={showSelector} onClick={()=>setShowSelector(!showSelector)} className="flex items-center gap-2 min-h-11 rounded-lg px-3 text-sm text-gray-300 hover:bg-white/5">更换风格<ChevronDown size={15} aria-hidden="true"/></button></div>{showSelector && <TemplateSelector selectedTemplate={selectedTemplate} onSelectTemplate={onSelectTemplate} disabled={disabled}/>}</div>;
  }

  const recommendedTemplate = getTemplateByAlias(recommendation.recommended_template);
  const isRecommendedSelected = selectedTemplate === recommendation.recommended_template;

  return (
    <div className="space-y-4">
      {/* Smart Recommendation Card */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className={`relative rounded-2xl border p-6 transition-all ${
          isRecommendedSelected
            ? "border-amber-500/40 bg-gradient-to-br from-amber-500/10 to-orange-500/5"
            : "border-white/10 bg-white/5"
        }`}
      >
        {/* Badge */}
        <div className="mb-4 flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span className="text-xs font-medium text-amber-300">
              系统推荐
            </span>
          </div>
        </div>

        {/* Template Info */}
        <div className="mb-4">
          <h3 className="mb-1 text-lg font-semibold text-white">
            {recommendation.recommended_name}
          </h3>
          <p className="text-sm text-white/60">
            {recommendedTemplate?.description}
          </p>
        </div>

        {/* Reason */}
        <details className="mb-5 rounded-xl bg-white/5 px-3"><summary className="cursor-pointer min-h-11 flex items-center text-sm text-white/60">推荐依据</summary><p className="pb-3 text-sm text-white/70">{recommendation.reason}</p></details>

        {/* Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={onAcceptRecommendation}
            disabled={disabled || isRecommendedSelected}
            className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium transition-all ${
              isRecommendedSelected
                ? "cursor-default bg-emerald-500/20 text-emerald-400"
                : "bg-amber-500/20 text-amber-300 hover:bg-amber-500/30"
            }`}
          >
            {isRecommendedSelected ? (
              <>
                <Check className="h-4 w-4" />
                已选择
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                使用推荐
              </>
            )}
          </button>

          <button
            onClick={() => setShowSelector(!showSelector)}
            disabled={disabled}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2.5 text-sm text-white/60 transition-all hover:bg-white/5 hover:text-white/80"
          >
            选择其他
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                showSelector ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </motion.div>

      {/* Template Selector Dropdown */}
      {showSelector && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3 }}
        >
          <TemplateSelector
            selectedTemplate={selectedTemplate}
            onSelectTemplate={(alias) => {
              onSelectTemplate(alias);
              setShowSelector(false);
            }}
            disabled={disabled}
          />
        </motion.div>
      )}
    </div>
  );
}
