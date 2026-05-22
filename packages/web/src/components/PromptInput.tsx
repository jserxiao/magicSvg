import { useState, useRef, useEffect } from 'react';
import type { EnhancePromptResult } from '@magicsvg/shared';

/** Workflow step */
type Step = 'input' | 'review' | 'generating';

interface PromptInputProps {
  /** Called when user clicks "生成 SVG" with the final (possibly enhanced) prompt */
  onGenerate: (prompt: string) => void;
  /** Called when user clicks "优化提示词" */
  onEnhance: (prompt: string) => void;
  /** Called when user wants to open the prompt builder modal */
  onOpenBuilder: () => void;
  /** Whether SVG generation is in progress */
  loading: boolean;
  /** Whether prompt enhancement is in progress */
  enhancing: boolean;
  /** The enhanced prompt result (null if not yet enhanced) */
  enhancedPrompt: EnhancePromptResult | null;
  /** Error from enhancement */
  enhanceError: string | null;
  /** Reset enhancement state */
  onResetEnhance: () => void;
}

export function PromptInput({
  onGenerate,
  onEnhance,
  onOpenBuilder,
  loading,
  enhancing,
  enhancedPrompt,
  enhanceError,
  onResetEnhance,
}: PromptInputProps) {
  const [rawInput, setRawInput] = useState('');
  const [editedPrompt, setEditedPrompt] = useState('');
  const [step, setStep] = useState<Step>('input');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // When enhanced prompt arrives, move to review step
  useEffect(() => {
    if (enhancedPrompt && !enhancing) {
      setEditedPrompt(enhancedPrompt.enhancedPrompt);
      setStep('review');
      setTimeout(() => textareaRef.current?.focus(), 50);
    }
  }, [enhancedPrompt, enhancing]);

  // When generation starts
  useEffect(() => {
    if (loading) setStep('generating');
  }, [loading]);

  // When generation finishes
  useEffect(() => {
    if (!loading && step === 'generating') setStep('review');
  }, [loading, step]);

  const handleEnhance = (e: React.FormEvent) => {
    e.preventDefault();
    if (rawInput.trim() && !enhancing) {
      onEnhance(rawInput.trim());
    }
  };

  const handleGenerate = () => {
    if (editedPrompt.trim() && !loading) {
      onGenerate(editedPrompt.trim());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      if (step === 'input') handleEnhance(e);
      else if (step === 'review') handleGenerate();
    }
  };

  const handleBack = () => {
    setStep('input');
    setEditedPrompt('');
    onResetEnhance();
  };

  const handleSkipEnhance = () => {
    setEditedPrompt(rawInput.trim());
    setStep('review');
    setTimeout(() => textareaRef.current?.focus(), 50);
  };

  return (
    <div className="flex flex-col gap-3">
      {step === 'input' ? (
        /* ========== Step 1: Raw Input ========== */
        <form onSubmit={handleEnhance} className="flex flex-col gap-3">
          <label className="text-sm font-medium text-gray-300">
            描述你想要的图形
          </label>
          <textarea
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="例如：一只可爱的猫咪图标，扁平化风格..."
            className="w-full h-28 px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
            disabled={enhancing}
          />
          {enhanceError && (
            <p className="text-xs text-red-400">{enhanceError}</p>
          )}
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">
              Ctrl + Enter 快速优化
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSkipEnhance}
                disabled={!rawInput.trim() || enhancing}
                className="text-xs text-gray-400 hover:text-white px-2 py-1.5 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                直接生成
              </button>
              <button
                type="button"
                onClick={onOpenBuilder}
                className="text-xs text-violet-400 hover:text-violet-300 px-2.5 py-1.5 rounded-lg hover:bg-violet-900/30 border border-violet-800/50 transition-colors flex items-center gap-1"
              >
                <span>✦</span> 智能构建
              </button>
              <button
                type="submit"
                disabled={!rawInput.trim() || enhancing}
                className="btn-primary flex items-center gap-2 text-xs"
              >
                {enhancing ? (
                  <>
                    <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    优化中...
                  </>
                ) : (
                  <>优化提示词</>
                )}
              </button>
            </div>
          </div>
        </form>
      ) : (
        /* ========== Step 2: Review Enhanced Prompt ========== */
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-300">
              优化后的提示词
            </label>
            <button
              onClick={handleBack}
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors flex items-center gap-1"
            >
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              重新输入
            </button>
          </div>
          <textarea
            ref={textareaRef}
            value={editedPrompt}
            onChange={(e) => setEditedPrompt(e.target.value)}
            onKeyDown={handleKeyDown}
            className="w-full h-48 px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 resize-none focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all text-sm leading-relaxed"
            disabled={loading}
          />
          {enhancedPrompt && (
            <p className="text-xs text-gray-500">
              ✨ 由 AI 优化 · 可自由编辑修改
            </p>
          )}
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">
              Ctrl + Enter 快速生成
            </span>
            <button
              onClick={handleGenerate}
              disabled={!editedPrompt.trim() || loading}
              className="btn-primary flex items-center gap-2"
            >
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  生成中...
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" strokeLinejoin="round" />
                  </svg>
                  生成 SVG
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
