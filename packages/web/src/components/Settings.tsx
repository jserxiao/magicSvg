import { useState, useEffect, useCallback } from 'react';
import type { LLMProvider } from '@magicsvg/shared';

interface SettingsProps {
  onClose: () => void;
  onConfigChange?: () => void;
}

const PROVIDER_LABELS: Record<LLMProvider, { name: string; emoji: string; description: string }> = {
  openai: { name: 'OpenAI', emoji: '🟢', description: 'GPT-4o, GPT-4o-mini 等' },
  claude: { name: 'Claude', emoji: '🟠', description: 'Claude Sonnet, Claude Opus 等' },
  deepseek: { name: 'DeepSeek', emoji: '🔵', description: 'DeepSeek-V3, V4 等' },
  qwen: { name: '通义千问', emoji: '🟣', description: 'Qwen-Plus, Qwen-Max 等' },
};

const PROVIDER_MODELS: Record<LLMProvider, string[]> = {
  openai: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'o1', 'o1-mini'],
  claude: ['claude-sonnet-4-20250514', 'claude-3-5-sonnet-20241022', 'claude-3-opus-20240229', 'claude-3-haiku-20240307'],
  deepseek: ['deepseek-chat', 'deepseek-reasoner', 'deepseek-v4-flash', 'deepseek-v4-pro'],
  qwen: ['qwen-plus', 'qwen-max', 'qwen-turbo', 'qwen-long'],
};

const PROVIDER_DEFAULTS_BASE_URL: Record<LLMProvider, string> = {
  openai: 'https://api.openai.com/v1',
  claude: 'https://api.anthropic.com/v1',
  deepseek: 'https://api.deepseek.com/v1',
  qwen: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
};

// ========== localStorage helpers ==========

const STORAGE_KEY = 'magicsvg-llm-config';

interface LocalConfig {
  provider: LLMProvider;
  apiKey: string;
  baseURL: string;
  model: string;
}

function loadLocalConfig(): LocalConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return null;
}

function saveLocalConfig(config: LocalConfig): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

function clearLocalConfig(): void {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Ensure the base URL is valid for OpenAI-compatible APIs.
 * All OpenAI-compatible providers need /v1 suffix for the SDK to work.
 * If user provides a bare domain like https://api.deepseek.com, we append /v1.
 */
function resolveBaseURL(url: string, provider: LLMProvider): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  if (!trimmed) return PROVIDER_DEFAULTS_BASE_URL[provider];
  // Already ends with /v1 or similar version path
  if (/\/v\d+$/.test(trimmed)) return trimmed;
  // Anthropic uses /v1 differently — keep as-is if user set it
  // For all other OpenAI-compatible APIs, append /v1
  return `${trimmed}/v1`;
}

// ========== Component ==========

export function Settings({ onClose, onConfigChange }: SettingsProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Form state
  const [provider, setProvider] = useState<LLMProvider>('openai');
  const [apiKey, setApiKey] = useState('');
  const [baseURL, setBaseURL] = useState('');
  const [model, setModel] = useState('');
  const [hasApiKey, setHasApiKey] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

  // Load settings: localStorage first, then sync with server
  const loadSettings = useCallback(async () => {
    try {
      // 1. Try loading from localStorage first
      const localConfig = loadLocalConfig();
      if (localConfig) {
        setProvider(localConfig.provider);
        setApiKey(localConfig.apiKey);
        setBaseURL(localConfig.baseURL);
        setModel(localConfig.model);
        setHasApiKey(!!localConfig.apiKey);

        // Push local config to server
        await fetch('/api/settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(localConfig),
        });

        setLoading(false);
        return;
      }

      // 2. No local config — load from server
      const res = await fetch('/api/settings');
      const data = await res.json();

      setProvider(data.config.provider);
      // Server returns masked key — we don't have the real one
      setApiKey('');
      setBaseURL(data.config.baseURL || '');
      setModel(data.config.model);
      setHasApiKey(data.hasApiKey);
    } catch {
      // Server unreachable — try localStorage as fallback
      const localConfig = loadLocalConfig();
      if (localConfig) {
        setProvider(localConfig.provider);
        setApiKey(localConfig.apiKey);
        setBaseURL(localConfig.baseURL);
        setModel(localConfig.model);
        setHasApiKey(!!localConfig.apiKey);
      } else {
        setMessage({ type: 'error', text: '无法连接服务器，请确保后端正在运行' });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  // Handle provider change
  const handleProviderChange = (newProvider: LLMProvider) => {
    setProvider(newProvider);
    setModel(PROVIDER_MODELS[newProvider][0]);
    setBaseURL(PROVIDER_DEFAULTS_BASE_URL[newProvider]);
  };

  // Save settings to both server and localStorage
  const handleSave = async () => {
    setSaving(true);
    setMessage(null);

    const configToSave: LocalConfig = {
      provider,
      apiKey,
      baseURL: resolveBaseURL(baseURL, provider),
      model: model || PROVIDER_MODELS[provider][0],
    };

    try {
      // Save to server
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(configToSave),
      });

      const data = await res.json();

      if (res.ok) {
        // Save to localStorage (with real API key, not masked)
        saveLocalConfig(configToSave);
        setHasApiKey(!!configToSave.apiKey);
        setMessage({ type: 'success', text: data.message });
        onConfigChange?.();
      } else {
        setMessage({ type: 'error', text: data.error || '保存失败' });
      }
    } catch {
      // Server unreachable — still save locally
      saveLocalConfig(configToSave);
      setHasApiKey(!!configToSave.apiKey);
      setMessage({ type: 'info', text: '已保存到本地（服务器不可用，重启后端后将自动同步）' });
    } finally {
      setSaving(false);
    }
  };

  // Test connection
  const handleTest = async () => {
    setTesting(true);
    setMessage(null);

    // Resolve base URL — ensure /v1 suffix for OpenAI-compatible APIs
    const resolvedBaseURL = resolveBaseURL(baseURL, provider);

    const configToSave: LocalConfig = {
      provider,
      apiKey,
      baseURL: resolvedBaseURL,
      model: model || PROVIDER_MODELS[provider][0],
    };

    // Show user the resolved URL if it differs from input
    if (baseURL.trim() && baseURL.trim().replace(/\/+$/, '') !== resolvedBaseURL) {
      setMessage({ type: 'info', text: `ℹ️ Base URL 已自动补全为: ${resolvedBaseURL}` });
    }

    try {
      // Save to server first (so test uses current config)
      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(configToSave),
      });

      // Then test connection
      const res = await fetch('/api/settings/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(configToSave),
      });

      const data = await res.json();

      if (data.success) {
        setMessage({ type: 'success', text: `✅ ${data.message}` });
        // Also save to localStorage on success
        saveLocalConfig(configToSave);
        setHasApiKey(true);
        onConfigChange?.();
      } else {
        setMessage({ type: 'error', text: `❌ ${data.message}` });
      }
    } catch (err) {
      const detail = err instanceof Error ? err.message : '';
      setMessage({ type: 'error', text: `❌ 无法连接到测试服务${detail ? `: ${detail}` : '，请确保后端服务正在运行'}` });
    } finally {
      setTesting(false);
    }
  };

  // Clear local config
  const handleClearLocal = () => {
    clearLocalConfig();
    setApiKey('');
    setHasApiKey(false);
    setMessage({ type: 'info', text: '已清除本地保存的配置' });
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-700">
          <p className="text-gray-400">加载设置中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-gray-900 rounded-xl border border-gray-700 shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 sticky top-0 bg-gray-900 z-10">
          <h2 className="text-lg font-semibold">⚙️ 大模型设置</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-white transition-colors"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 flex flex-col gap-5">
          {/* Provider Selection */}
          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">模型提供商</label>
            <div className="grid grid-cols-2 gap-2">
              {(Object.entries(PROVIDER_LABELS) as [LLMProvider, typeof PROVIDER_LABELS[LLMProvider]][]).map(
                ([key, info]) => (
                  <button
                    key={key}
                    onClick={() => handleProviderChange(key)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-left transition-all ${
                      provider === key
                        ? 'bg-primary-600/20 border-2 border-primary-500 text-white'
                        : 'bg-gray-800 border-2 border-transparent text-gray-400 hover:bg-gray-750 hover:text-gray-300'
                    }`}
                  >
                    <span className="text-lg">{info.emoji}</span>
                    <div>
                      <p className="text-sm font-medium">{info.name}</p>
                      <p className="text-xs opacity-60">{info.description}</p>
                    </div>
                  </button>
                )
              )}
            </div>
          </div>

          {/* API Key */}
          <div>
            <label className="text-sm font-medium text-gray-300 mb-1.5 block">
              API Key
              {hasApiKey && <span className="ml-2 text-xs text-green-400">✓ 已配置</span>}
            </label>
            <div className="relative">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={hasApiKey ? '已保存，留空则不修改' : '输入你的 API Key'}
                className="w-full px-3 py-2 pr-10 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
              <button
                type="button"
                onClick={() => setShowApiKey(!showApiKey)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
              >
                {showApiKey ? (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                )}
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              配置同时保存在浏览器本地和服务器内存中
            </p>
          </div>

          {/* Base URL */}
          <div>
            <label className="text-sm font-medium text-gray-300 mb-1.5 block">
              Base URL
              <span className="text-xs text-gray-500 ml-1">（可选，用于自定义端点或代理）</span>
            </label>
            <input
              type="text"
              value={baseURL}
              onChange={(e) => setBaseURL(e.target.value)}
              placeholder={PROVIDER_DEFAULTS_BASE_URL[provider]}
              className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          {/* Model Selection */}
          <div>
            <label className="text-sm font-medium text-gray-300 mb-1.5 block">模型</label>
            <div className="flex gap-2">
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                {PROVIDER_MODELS[provider].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="或手动输入模型名"
                className="flex-1 px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Status message */}
          {message && (
            <div
              className={`text-sm px-3 py-2 rounded-lg ${
                message.type === 'success'
                  ? 'bg-green-900/30 text-green-400 border border-green-800'
                  : message.type === 'info'
                    ? 'bg-blue-900/30 text-blue-400 border border-blue-800'
                    : 'bg-red-900/30 text-red-400 border border-red-800'
              }`}
            >
              {message.text}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-800 sticky bottom-0 bg-gray-900">
          <button
            onClick={handleClearLocal}
            className="text-xs text-gray-500 hover:text-red-400 transition-colors"
          >
            清除本地配置
          </button>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="btn-secondary"
            >
              关闭
            </button>
            <button
              onClick={handleTest}
              disabled={testing || !apiKey}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {testing ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  测试中...
                </>
              ) : (
                '🔗 测试连接'
              )}
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn-primary"
            >
              {saving ? '保存中...' : '保存设置'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
