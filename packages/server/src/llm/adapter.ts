import type { LLMConfig, StreamEvent } from '@magicsvg/shared';

/** A chat message for few-shot or continuation context */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** Unified interface for all LLM providers */
export interface LLMAdapter {
  /** Generate a completion (non-streaming), with auto-continuation on truncation */
  generate(systemPrompt: string, userPrompt: string, fewShotMessages?: ChatMessage[]): Promise<LLMResult>;

  /** Generate a completion with streaming, with auto-continuation on truncation */
  generateStream(
    systemPrompt: string,
    userPrompt: string,
    onEvent: (event: StreamEvent) => void,
    fewShotMessages?: ChatMessage[]
  ): Promise<LLMResult>;
}

export interface LLMResult {
  content: string;
  model: string;
  truncated: boolean;
  /** Number of continuation rounds used (0 = single-shot, 1+ = auto-continued) */
  continuationRounds: number;
  usage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/** Max tokens for completion per request */
const MAX_TOKENS = 32768;

/** Maximum number of continuation rounds to prevent infinite loops */
const MAX_CONTINUATIONS = 3;

/** Create an LLM adapter based on provider config */
export function createAdapter(config: LLMConfig): LLMAdapter {
  if (!config.apiKey) {
    throw new Error(
      `API Key 未配置。请在设置中配置 ${config.provider} 的 API Key。`
    );
  }

  switch (config.provider) {
    case 'openai':
    case 'deepseek':
    case 'qwen':
      return new OpenAICompatibleAdapter(config);
    case 'claude':
      return new OpenAICompatibleAdapter(config);
    default:
      throw new Error(`Unsupported LLM provider: ${config.provider}`);
  }
}

/** Adapter for OpenAI-compatible APIs (OpenAI, DeepSeek, Qwen, etc.) */
import OpenAI from 'openai';

class OpenAICompatibleAdapter implements LLMAdapter {
  private client: OpenAI;
  private model: string;

  constructor(config: LLMConfig) {
    this.client = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL,
    });
    this.model = config.model;
  }

  /**
   * Extract the actual content from a message choice.
   * For reasoning models (e.g., deepseek-reasoner, deepseek-v4-*),
   * the content may be empty while reasoning_content holds the thinking.
   * We need to handle both cases.
   */
  private extractContent(choice: OpenAI.ChatCompletion.Choice): string {
    const message = choice.message as unknown as Record<string, unknown>;

    // Standard content field
    const content = (message.content as string) || '';

    // If content is present, use it (even if reasoning_content also exists)
    if (content.trim()) {
      return content;
    }

    // If content is empty, check for reasoning_content
    // Some reasoning models put the actual output in reasoning_content
    const reasoningContent = message.reasoning_content as string | undefined;
    if (reasoningContent && reasoningContent.trim()) {
      // Try to extract SVG from the reasoning content
      const svgMatch = reasoningContent.match(/<svg[\s\S]*<\/svg>/i);
      if (svgMatch) {
        return svgMatch[0];
      }
      // If no SVG found in reasoning, return it as-is (might contain useful output)
      return reasoningContent;
    }

    return '';
  }

  /**
   * Transform common API errors into user-friendly Chinese messages.
   */
  private transformError(error: unknown): Error {
    if (error instanceof OpenAI.APIError) {
      if (error.status === 401) {
        return new Error('API Key 无效或已过期，请在设置中检查你的 API Key');
      }
      if (error.status === 429) {
        return new Error('请求过于频繁或额度不足，请稍后再试');
      }
      if (error.status === 404) {
        return new Error(`模型 ${this.model} 不可用，请在设置中更换模型`);
      }
      if (error.status === 500 || error.status === 502 || error.status === 503) {
        return new Error('大模型服务暂时不可用，请稍后再试');
      }
      return new Error(`大模型调用失败: ${error.message}`);
    }
    if (error instanceof Error) {
      if (error.message.includes('Connection error') || error.message.includes('ECONNREFUSED') || error.message.includes('ENOTFOUND')) {
        return new Error(`无法连接到 ${this.client.baseURL}，请检查 Base URL 或网络连接`);
      }
      return error;
    }
    return new Error('未知错误');
  }

  /**
   * Build the base messages array for a request.
   * If fewShotMessages are provided, they are inserted between system and user prompts.
   */
  private buildMessages(systemPrompt: string, userPrompt: string, fewShotMessages?: ChatMessage[]): OpenAI.ChatCompletionMessageParam[] {
    const messages: OpenAI.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
    ];

    // Insert few-shot examples as user/assistant message pairs
    if (fewShotMessages && fewShotMessages.length > 0) {
      for (const msg of fewShotMessages) {
        messages.push({ role: msg.role, content: msg.content });
      }
    }

    messages.push({ role: 'user', content: userPrompt });
    return messages;
  }

  /**
   * Single-shot (non-continuation) generation.
   */
  private async singleGenerate(
    messages: OpenAI.ChatCompletionMessageParam[]
  ): Promise<{ content: string; model: string; truncated: boolean; usage: { promptTokens: number; completionTokens: number; totalTokens: number } }> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages,
      temperature: 0.7,
      max_tokens: MAX_TOKENS,
    });

    const choice = response.choices[0];
    const content = this.extractContent(choice);
    const truncated = choice.finish_reason === 'length';

    return {
      content,
      model: response.model,
      truncated,
      usage: {
        promptTokens: response.usage?.prompt_tokens ?? 0,
        completionTokens: response.usage?.completion_tokens ?? 0,
        totalTokens: response.usage?.total_tokens ?? 0,
      },
    };
  }

  async generate(systemPrompt: string, userPrompt: string, fewShotMessages?: ChatMessage[]): Promise<LLMResult> {
    try {
      const messages = this.buildMessages(systemPrompt, userPrompt, fewShotMessages);
      let totalContent = '';
      let model = this.model;
      let stillTruncated = false;
      let totalUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };
      let continuationRounds = 0;

      for (let round = 0; round <= MAX_CONTINUATIONS; round++) {
        const result = await this.singleGenerate(messages);

        totalContent += result.content;
        model = result.model;
        totalUsage.promptTokens += result.usage.promptTokens;
        totalUsage.completionTokens += result.usage.completionTokens;
        totalUsage.totalTokens += result.usage.totalTokens;

        if (!result.truncated) {
          // Output completed successfully
          stillTruncated = false;
          continuationRounds = round;
          break;
        }

        if (!result.content.trim()) {
          // Content is empty and truncated — likely a reasoning model that ran out of tokens
          // during its thinking chain. No point continuing.
          throw new Error('模型输出 token 不足，请尝试使用非推理模型（如 deepseek-chat）或增加 max_tokens');
        }

        if (round === MAX_CONTINUATIONS) {
          // Exhausted all continuation rounds
          stillTruncated = true;
          continuationRounds = round;
          break;
        }

        continuationRounds = round + 1;

        // Add the partial assistant output as context and ask model to continue
        messages.push({ role: 'assistant', content: result.content });
        messages.push({ role: 'user', content: 'Continue the SVG output from where you left off. Output ONLY the remaining SVG code, do not repeat what was already output.' });
      }

      if (!totalContent.trim()) {
        throw new Error('大模型返回了空内容，请重试');
      }

      return {
        content: totalContent,
        model,
        truncated: stillTruncated,
        continuationRounds,
        usage: totalUsage,
      };
    } catch (error: unknown) {
      throw this.transformError(error);
    }
  }

  /**
   * Single-shot streaming generation.
   */
  private async singleStreamGenerate(
    messages: OpenAI.ChatCompletionMessageParam[],
    onEvent: (event: StreamEvent) => void
  ): Promise<{ content: string; model: string; truncated: boolean }> {
    const stream = await this.client.chat.completions.create({
      model: this.model,
      messages,
      temperature: 0.7,
      max_tokens: MAX_TOKENS,
      stream: true,
    });

    let fullContent = '';
    let model = this.model;
    let finishReason = '';

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta as Record<string, unknown> | undefined;
      const content = (delta?.content as string) || '';
      const reasoningDelta = (delta?.reasoning_content as string) || '';

      if (content) {
        fullContent += content;
        onEvent({ type: 'delta', content });
      }
      // If the model only outputs reasoning but no content yet,
      // we still need to stream something so the user sees activity
      if (reasoningDelta && !content) {
        onEvent({ type: 'delta', content: '' });
      }

      if (chunk.model) {
        model = chunk.model;
      }

      if (chunk.choices[0]?.finish_reason) {
        finishReason = chunk.choices[0].finish_reason as string;
      }
    }

    return {
      content: fullContent,
      model,
      truncated: finishReason === 'length',
    };
  }

  async generateStream(
    systemPrompt: string,
    userPrompt: string,
    onEvent: (event: StreamEvent) => void,
    fewShotMessages?: ChatMessage[]
  ): Promise<LLMResult> {
    try {
      const messages = this.buildMessages(systemPrompt, userPrompt, fewShotMessages);
      let totalContent = '';
      let model = this.model;
      let stillTruncated = false;
      let continuationRounds = 0;

      for (let round = 0; round <= MAX_CONTINUATIONS; round++) {
        const result = await this.singleStreamGenerate(messages, onEvent);

        totalContent += result.content;
        model = result.model;

        if (!result.truncated) {
          stillTruncated = false;
          continuationRounds = round;
          break;
        }

        if (!totalContent.trim()) {
          // Content is empty and truncated — reasoning model ran out of tokens
          throw new Error('模型输出 token 不足（推理模型思考链过长），建议使用非推理模型如 deepseek-chat');
        }

        if (round === MAX_CONTINUATIONS) {
          stillTruncated = true;
          continuationRounds = round;
          break;
        }

        continuationRounds = round + 1;

        // Add the partial assistant output as context and ask model to continue
        messages.push({ role: 'assistant', content: result.content });
        messages.push({ role: 'user', content: 'Continue the SVG output from where you left off. Output ONLY the remaining SVG code, do not repeat what was already output.' });
      }

      onEvent({ type: 'done' });

      return {
        content: totalContent,
        model,
        truncated: stillTruncated,
        continuationRounds,
        usage: {
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
        },
      };
    } catch (error: unknown) {
      throw this.transformError(error);
    }
  }
}
