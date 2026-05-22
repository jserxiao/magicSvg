import type { LLMConfig, LLMProvider } from '@magicsvg/shared';

/** Runtime LLM configuration (can be updated via API without restart) */
let runtimeConfig: LLMConfig | null = null;

/** Default configurations for each provider */
const PROVIDER_DEFAULTS: Record<LLMProvider, Omit<LLMConfig, 'apiKey'>> = {
  openai: {
    provider: 'openai',
    baseURL: 'https://api.openai.com/v1',
    model: 'gpt-4o',
  },
  claude: {
    provider: 'claude',
    baseURL: 'https://api.anthropic.com/v1',
    model: 'claude-sonnet-4-20250514',
  },
  deepseek: {
    provider: 'deepseek',
    baseURL: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
  },
  qwen: {
    provider: 'qwen',
    baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-plus',
  },
};

/** Initialize config from environment variables */
function loadFromEnv(): LLMConfig {
  const provider = (process.env.LLM_PROVIDER || 'openai') as LLMProvider;

  const envMap: Record<LLMProvider, { apiKey: string; baseURL?: string; model?: string }> = {
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
      baseURL: process.env.OPENAI_BASE_URL,
      model: process.env.OPENAI_MODEL,
    },
    claude: {
      apiKey: process.env.CLAUDE_API_KEY || '',
      baseURL: process.env.CLAUDE_BASE_URL,
      model: process.env.CLAUDE_MODEL,
    },
    deepseek: {
      apiKey: process.env.DEEPSEEK_API_KEY || '',
      baseURL: process.env.DEEPSEEK_BASE_URL,
      model: process.env.DEEPSEEK_MODEL,
    },
    qwen: {
      apiKey: process.env.QWEN_API_KEY || '',
      baseURL: process.env.QWEN_BASE_URL,
      model: process.env.QWEN_MODEL,
    },
  };

  const envConfig = envMap[provider];
  const defaults = PROVIDER_DEFAULTS[provider];

  return {
    provider,
    apiKey: envConfig.apiKey,
    baseURL: envConfig.baseURL || defaults.baseURL,
    model: envConfig.model || defaults.model,
  };
}

/** Get the current LLM configuration */
export function getLLMConfig(): LLMConfig {
  if (!runtimeConfig) {
    runtimeConfig = loadFromEnv();
  }
  return runtimeConfig;
}

/** Update the runtime LLM configuration */
export function setLLMConfig(config: LLMConfig): void {
  runtimeConfig = { ...config };
}

/** Get provider defaults (for frontend to show available options) */
export function getProviderDefaults(): Record<LLMProvider, Omit<LLMConfig, 'apiKey'>> {
  return PROVIDER_DEFAULTS;
}

/** Get available provider list */
export function getAvailableProviders(): LLMProvider[] {
  return Object.keys(PROVIDER_DEFAULTS) as LLMProvider[];
}
