import { useState, useEffect } from 'react';
import type { SVGStyle, SVGCategory, PromptBuilderParams } from '@magicsvg/shared';
import { PromptInput } from './components/PromptInput';
import { PromptBuilder } from './components/PromptBuilder';
import { SvgPreview } from './components/SvgPreview';
import { CodePanel } from './components/CodePanel';
import { History, addToHistory } from './components/History';
import { Settings } from './components/Settings';
import { useGenerate } from './hooks/useGenerate';
import { useEnhancePrompt } from './hooks/useEnhancePrompt';

type Tab = 'preview' | 'code';

function App() {
  const [style, setStyle] = useState<SVGStyle>('flat');
  const [category, setCategory] = useState<SVGCategory>('icon');
  const [activeTab, setActiveTab] = useState<Tab>('preview');
  const [showHistory, setShowHistory] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showBuilder, setShowBuilder] = useState(false);
  const [currentProvider, setCurrentProvider] = useState<string>('');
  const [hasApiKey, setHasApiKey] = useState(false);
  const [lastPrompt, setLastPrompt] = useState('');
  const [editedSvg, setEditedSvg] = useState<string | null>(null);
  const { streamingText, result, loading, error, needsConfig, generate } = useGenerate();
  const { enhancedPrompt, enhancing, enhanceError, enhancePrompt, resetEnhance } = useEnhancePrompt();

  // Load settings on mount — check both server and localStorage
  useEffect(() => {
    // Check localStorage first for immediate feedback
    try {
      const local = localStorage.getItem('magicsvg-llm-config');
      if (local) {
        const config = JSON.parse(local);
        setCurrentProvider(config.provider);
        setHasApiKey(!!config.apiKey);
      }
    } catch { /* ignore */ }

    // Then sync with server
    fetch('/api/settings')
      .then(r => r.json())
      .then(data => {
        setCurrentProvider(data.config.provider);
        setHasApiKey(data.hasApiKey);
      })
      .catch(() => {});
  }, []);

  /** Step 1a: User clicks "优化提示词" (free-text mode) */
  const handleEnhance = (prompt: string) => {
    enhancePrompt({ prompt, style, category });
  };

  /** Step 1b: User submits from PromptBuilder (structured mode) */
  const handleBuilderSubmit = (params: PromptBuilderParams, builderStyle: SVGStyle, builderCategory: SVGCategory) => {
    // Sync style/category from builder to app state
    setStyle(builderStyle);
    setCategory(builderCategory);
    enhancePrompt({ params, style: builderStyle, category: builderCategory });
    setShowBuilder(false);
  };

  /** Step 2: User clicks "生成 SVG" with the final (possibly enhanced) prompt */
  const handleGenerate = (prompt: string) => {
    setLastPrompt(prompt);
    generate({
      prompt,
      style,
      category,
      stream: true,
    });
  };

  // Reset edited SVG when a new result comes in
  useEffect(() => {
    setEditedSvg(null);
  }, [result]);

  // Auto-save to history when result arrives
  if (result && !loading && lastPrompt) {
    setTimeout(() => addToHistory(lastPrompt, style, category, result), 0);
  }

  return (
    <div className="h-screen flex flex-col bg-gray-950 text-white">
      {/* Header */}
      <header className="flex-shrink-0 border-b border-gray-800 px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 18 L12 6 L18 18 Z" strokeLinejoin="round" />
                <circle cx="12" cy="14" r="2" fill="currentColor" opacity="0.6" />
              </svg>
            </div>
            <h1 className="text-lg font-bold">MagicSVG</h1>
            <span className="text-xs text-gray-500 hidden sm:inline">AI-Powered SVG Generator</span>
            {currentProvider && (
              <span className="text-xs px-2 py-0.5 bg-gray-800 text-gray-400 rounded-full">
                {currentProvider}
                {hasApiKey ? (
                  <span className="text-green-400 ml-1">✓</span>
                ) : (
                  <span className="text-yellow-400 ml-1">⚠</span>
                )}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettings(true)}
              className="text-sm text-gray-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-1.5"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z" />
              </svg>
              设置
            </button>
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="text-sm text-gray-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-1.5"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              历史
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Input & Controls */}
        <div className="w-80 flex-shrink-0 border-r border-gray-800 flex flex-col overflow-y-auto">
          <div className="p-4 flex flex-col gap-5">
            {/* API Key not configured warning */}
            {!hasApiKey && (
              <div className="bg-yellow-900/30 border border-yellow-700 rounded-lg p-3">
                <p className="text-sm text-yellow-400 mb-2">
                  ⚠️ 大模型 API Key 尚未配置
                </p>
                <p className="text-xs text-yellow-500 mb-2">
                  需要配置 API Key 才能生成 SVG 图形
                </p>
                <button
                  onClick={() => setShowSettings(true)}
                  className="text-xs px-3 py-1.5 bg-yellow-700 hover:bg-yellow-600 text-white rounded-lg transition-colors"
                >
                  前往设置
                </button>
              </div>
            )}

            <PromptInput
              onGenerate={handleGenerate}
              onEnhance={handleEnhance}
              onOpenBuilder={() => setShowBuilder(true)}
              loading={loading}
              enhancing={enhancing}
              enhancedPrompt={enhancedPrompt}
              enhanceError={enhanceError}
              onResetEnhance={resetEnhance}
            />
            {/* Error display with config guidance */}
            {error && (
              <div className="bg-red-900/30 border border-red-800 rounded-lg p-3">
                <p className="text-sm text-red-400">❌ {error}</p>
                {needsConfig && (
                  <button
                    onClick={() => setShowSettings(true)}
                    className="mt-2 text-xs px-3 py-1.5 bg-red-800 hover:bg-red-700 text-white rounded-lg transition-colors"
                  >
                    ⚙️ 修改配置
                  </button>
                )}
              </div>
            )}

            {/* Result info */}
            {result && !loading && (
              <div className="bg-gray-800/50 rounded-lg p-3">
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>模型: {result.model}</span>
                  {result.errors && result.errors.length > 0 ? (
                    <span className="text-red-400">
                      ✗ SVG 有错误
                    </span>
                  ) : result.warnings && result.warnings.length > 0 ? (
                    <span className="text-yellow-400">
                      ⚠ 有 {result.warnings.length} 个提示
                    </span>
                  ) : (
                    <span className="text-green-400">✓ 合法 SVG</span>
                  )}
                </div>
                {result.truncated && (
                  <div className="mt-1.5 bg-yellow-900/30 border border-yellow-800 rounded px-2 py-1">
                    <p className="text-xs text-yellow-400">⚠️ 输出被截断（模型 token 不足），已自动续写 {result.continuationRounds ?? 0} 轮并补全闭合标签。建议使用非推理模型如 deepseek-chat 获得完整结果。</p>
                  </div>
                )}
                {result.warnings && result.warnings.length > 0 && (
                  <div className="mt-1.5">
                    {result.warnings.map((w, i) => (
                      <p key={i} className="text-xs text-yellow-500">• {w}</p>
                    ))}
                  </div>
                )}
                {result.errors && result.errors.length > 0 && (
                  <div className="mt-1.5">
                    {result.errors.map((e, i) => (
                      <p key={i} className="text-xs text-red-400">• {e}</p>
                    ))}
                  </div>
                )}
                {result.usage && result.usage.totalTokens > 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    Tokens: {result.usage.totalTokens}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* History Panel */}
          {showHistory && (
            <div className="border-t border-gray-800 p-4">
              <History onSelect={() => {}} />
            </div>
          )}
        </div>

        {/* Right Panel - Preview & Code */}
        <div className="flex-1 flex flex-col">
          {/* Tab bar */}
          <div className="flex border-b border-gray-800">
            <button
              onClick={() => setActiveTab('preview')}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'preview'
                  ? 'text-primary-400 border-b-2 border-primary-400'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              预览
            </button>
            <button
              onClick={() => setActiveTab('code')}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'code'
                  ? 'text-primary-400 border-b-2 border-primary-400'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              代码
            </button>
          </div>

          {/* Content area */}
          <div className="flex-1 overflow-hidden">
            {activeTab === 'preview' ? (
              <SvgPreview
                svg={editedSvg ?? result?.svg ?? null}
                streamingText={streamingText}
              />
            ) : (
              <CodePanel
                svg={result?.svg ?? null}
                valid={result?.valid}
                errors={result?.errors}
                warnings={result?.warnings}
                onSvgChange={setEditedSvg}
              />
            )}
          </div>
        </div>
      </div>

      {/* Settings Modal */}
      {showSettings && (
        <Settings
          onClose={() => setShowSettings(false)}
          onConfigChange={() => {
            fetch('/api/settings')
              .then(r => r.json())
              .then(data => {
                setCurrentProvider(data.config.provider);
                setHasApiKey(data.hasApiKey);
              })
              .catch(() => {});
          }}
        />
      )}

      {/* Prompt Builder Modal */}
      <PromptBuilder
        open={showBuilder}
        onClose={() => setShowBuilder(false)}
        onSubmit={handleBuilderSubmit}
        enhancing={enhancing}
      />
    </div>
  );
}

export default App;
