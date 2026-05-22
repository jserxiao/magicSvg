import { useState, useCallback } from 'react';
import type { EnhancePromptRequest, EnhancePromptResult } from '@magicsvg/shared';

interface UseEnhancePromptReturn {
  /** The enhanced prompt result */
  enhancedPrompt: EnhancePromptResult | null;
  /** Whether enhancement is in progress */
  enhancing: boolean;
  /** Error message if enhancement failed */
  enhanceError: string | null;
  /** Start prompt enhancement */
  enhancePrompt: (request: EnhancePromptRequest) => Promise<EnhancePromptResult | null>;
  /** Reset enhancement state */
  resetEnhance: () => void;
}

export function useEnhancePrompt(): UseEnhancePromptReturn {
  const [enhancedPrompt, setEnhancedPrompt] = useState<EnhancePromptResult | null>(null);
  const [enhancing, setEnhancing] = useState(false);
  const [enhanceError, setEnhanceError] = useState<string | null>(null);

  const resetEnhance = useCallback(() => {
    setEnhancedPrompt(null);
    setEnhancing(false);
    setEnhanceError(null);
  }, []);

  const enhancePrompt = useCallback(async (request: EnhancePromptRequest): Promise<EnhancePromptResult | null> => {
    setEnhancing(true);
    setEnhanceError(null);
    setEnhancedPrompt(null);

    try {
      const response = await fetch('/api/generate/enhance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        let errorMessage = '提示词优化失败';
        try {
          const errData = await response.json();
          errorMessage = errData.error || errorMessage;
        } catch {
          errorMessage = `服务器错误 (${response.status})`;
        }
        throw new Error(errorMessage);
      }

      const data: EnhancePromptResult = await response.json();
      setEnhancedPrompt(data);
      return data;
    } catch (err) {
      const message = err instanceof Error ? err.message : '提示词优化失败';
      setEnhanceError(message);
      return null;
    } finally {
      setEnhancing(false);
    }
  }, []);

  return { enhancedPrompt, enhancing, enhanceError, enhancePrompt, resetEnhance };
}
