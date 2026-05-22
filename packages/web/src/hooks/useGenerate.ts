import { useState, useCallback } from 'react';
import type { GenerateRequest, GenerateResult } from '@magicsvg/shared';

interface UseGenerateReturn {
  /** Current streaming text delta */
  streamingText: string;
  /** Final generation result */
  result: GenerateResult | null;
  /** Whether generation is in progress */
  loading: boolean;
  /** Error message if generation failed */
  error: string | null;
  /** Whether the error is about missing API key */
  needsConfig: boolean;
  /** Start generating SVG */
  generate: (request: GenerateRequest) => Promise<void>;
  /** Reset state */
  reset: () => void;
}

export function useGenerate(): UseGenerateReturn {
  const [streamingText, setStreamingText] = useState('');
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfig, setNeedsConfig] = useState(false);

  const reset = useCallback(() => {
    setStreamingText('');
    setResult(null);
    setLoading(false);
    setError(null);
    setNeedsConfig(false);
  }, []);

  const handleError = useCallback((err: unknown) => {
    const message = err instanceof Error ? err.message : '未知错误';
    setError(message);
    // Detect if the error is about API key or configuration
    setNeedsConfig(
      message.includes('API Key') ||
      message.includes('未配置') ||
      message.includes('401') ||
      message.includes('无效')
    );
  }, []);

  const generate = useCallback(async (request: GenerateRequest) => {
    setLoading(true);
    setError(null);
    setStreamingText('');
    setResult(null);
    setNeedsConfig(false);

    try {
      if (request.stream) {
        // Streaming via SSE
        const response = await fetch('/api/generate/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(request),
        });

        // If response is not OK, try to parse as JSON error
        if (!response.ok) {
          let errorMessage = '生成失败';
          try {
            const errData = await response.json();
            errorMessage = errData.error || errorMessage;
          } catch {
            errorMessage = `服务器错误 (${response.status})`;
          }
          throw new Error(errorMessage);
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error('服务器未返回数据');

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const jsonStr = line.slice(6).trim();
              if (!jsonStr) continue;

              try {
                const data = JSON.parse(jsonStr);

                if (data.type === 'delta' && data.content) {
                  setStreamingText(prev => prev + data.content);
                } else if (data.type === 'done' && data.result) {
                  setResult(data.result);
                  setStreamingText('');
                } else if (data.type === 'error') {
                  throw new Error(data.error || '流式生成错误');
                }
              } catch (e) {
                // If it's our intentionally thrown error, re-throw
                if (e instanceof Error && !e.message.includes('JSON')) {
                  throw e;
                }
                // Otherwise it's a JSON parse error — skip this line
              }
            }
          }
        }
      } else {
        // Non-streaming
        const response = await fetch('/api/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(request),
        });

        if (!response.ok) {
          let errorMessage = '生成失败';
          try {
            const errData = await response.json();
            errorMessage = errData.error || errorMessage;
          } catch {
            errorMessage = `服务器错误 (${response.status})`;
          }
          throw new Error(errorMessage);
        }

        const data: GenerateResult = await response.json();
        setResult(data);
      }
    } catch (err) {
      handleError(err);
    } finally {
      setLoading(false);
    }
  }, [handleError]);

  return { streamingText, result, loading, error, needsConfig, generate, reset };
}
