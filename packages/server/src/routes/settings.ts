import { Router, type Request, type Response } from 'express';
import type { LLMConfig, LLMProvider } from '@magicsvg/shared';
import { getLLMConfig, setLLMConfig, getProviderDefaults, getAvailableProviders } from '../llm/config.js';
import OpenAI from 'openai';

const router: Router = Router();

/** Mask an API key for display — show first 4 and last 4 chars */
function maskApiKey(apiKey: string): string {
  if (!apiKey) return '';
  if (apiKey.length <= 8) return '*'.repeat(apiKey.length);
  return `${apiKey.slice(0, 4)}${'*'.repeat(apiKey.length - 8)}${apiKey.slice(-4)}`;
}

/** GET /api/settings - Get current LLM configuration (apiKey masked) */
router.get('/', (_req: Request, res: Response) => {
  const config = getLLMConfig();
  const defaults = getProviderDefaults();
  const providers = getAvailableProviders();

  res.json({
    config: { ...config, apiKey: maskApiKey(config.apiKey) },
    hasApiKey: !!config.apiKey,
    defaults,
    providers,
  });
});

/** PUT /api/settings - Update LLM configuration */
router.put('/', (req: Request, res: Response) => {
  try {
    const { provider, apiKey, baseURL, model } = req.body as Partial<LLMConfig>;

    const currentConfig = getLLMConfig();
    const defaults = getProviderDefaults();
    const newProvider: LLMProvider = provider || currentConfig.provider;
    const providerDefaults = defaults[newProvider];

    const newConfig: LLMConfig = {
      provider: newProvider,
      apiKey: apiKey || currentConfig.apiKey,
      baseURL: baseURL || providerDefaults.baseURL,
      model: model || providerDefaults.model,
    };

    // If apiKey looks masked (contains *), keep the old one
    if (newConfig.apiKey.includes('*')) {
      newConfig.apiKey = currentConfig.apiKey;
    }

    setLLMConfig(newConfig);

    res.json({
      config: { ...newConfig, apiKey: maskApiKey(newConfig.apiKey) },
      hasApiKey: !!newConfig.apiKey,
      message: `配置已更新：${newProvider} / ${newConfig.model}`,
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to update settings',
    });
  }
});

/** POST /api/settings/test - Test LLM connection */
router.post('/test', async (req: Request, res: Response) => {
  try {
    const currentConfig = getLLMConfig();
    const testProvider = (req.body.provider as LLMProvider) || currentConfig.provider;
    const testApiKey = req.body.apiKey || currentConfig.apiKey;
    const testBaseURL = req.body.baseURL || currentConfig.baseURL;
    const testModel = req.body.model || currentConfig.model;

    if (!testApiKey) {
      res.json({ success: false, message: 'API Key 未填写，无法测试连接' });
      return;
    }

    // If apiKey looks masked (contains *), use the current one
    const apiKey = testApiKey.includes('*') ? currentConfig.apiKey : testApiKey;
    const defaults = getProviderDefaults();
    const baseURL = testBaseURL || defaults[testProvider].baseURL;
    const model = testModel || defaults[testProvider].model;

    const client = new OpenAI({
      apiKey,
      baseURL,
      timeout: 15000, // 15s timeout
    });

    const startTime = Date.now();

    // Send a minimal request to test connectivity
    const response = await client.chat.completions.create({
      model,
      messages: [{ role: 'user', content: 'Hi' }],
      max_tokens: 5,
      temperature: 0,
    });

    const latency = Date.now() - startTime;

    res.json({
      success: true,
      message: `连接成功！模型: ${response.model}，延迟: ${latency}ms`,
      latency,
      model: response.model,
    });
  } catch (error: unknown) {
    let message = '连接失败';

    if (error instanceof OpenAI.APIError) {
      if (error.status === 401) {
        message = 'API Key 无效或已过期';
      } else if (error.status === 429) {
        message = '请求过于频繁或额度不足（但连接是通的）';
      } else if (error.status === 404) {
        message = '模型不存在或不可用';
      } else if (error.status === 400) {
        message = `请求参数错误: ${error.message}`;
      } else {
        const msg = error.message || '';
        if (msg.includes('Connection error')) {
          message = `无法连接到服务器，请检查 Base URL 和网络`;
        } else {
          message = `API 错误${error.status ? ` (${error.status})` : ''}: ${msg}`;
        }
      }
    } else if (error instanceof Error) {
      if (error.message.includes('Connection error') || error.message.includes('ECONNREFUSED') || error.message.includes('ENOTFOUND')) {
        message = '无法连接到服务器，请检查 Base URL 和网络';
      } else if (error.message.includes('timeout') || error.message.includes('ETIMEDOUT')) {
        message = '连接超时，请检查网络或 Base URL';
      } else {
        message = error.message;
      }
    }

    res.json({ success: false, message });
  }
});

export default router;
