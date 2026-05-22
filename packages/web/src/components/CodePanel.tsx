import { useState, useMemo, useCallback, useRef, useEffect } from 'react';

interface CodePanelProps {
  svg: string | null;
  valid?: boolean;
  errors?: string[];
  warnings?: string[];
  onSvgChange?: (svg: string) => void;
}

/**
 * Format raw SVG string into a pretty-printed, indented version.
 */
function formatSvg(svg: string): string {
  try {
    let formatted = svg.trim();
    formatted = formatted.replace(/\s+/g, ' ');
    formatted = formatted.replace(/(<(?:svg|defs|g|linearGradient|radialGradient|filter|clipPath|mask|pattern|symbol|marker|text|tspan|animate|animateTransform|animateMotion|set|use|image|foreignObject)\b[^>]*>)/gi, '\n$1');
    formatted = formatted.replace(/(<\/(?:svg|defs|g|linearGradient|radialGradient|filter|clipPath|mask|pattern|symbol|marker|text|tspan|animate|animateTransform|animateMotion|set|use|image|foreignObject)>)/gi, '\n$1');
    formatted = formatted.replace(/(<(?:rect|circle|ellipse|line|polyline|polygon|path|stop|feGaussianBlur|feOffset|feComposite|feMerge|feMergeNode|feColorMatrix|feFlood)\b[^>]*\/>)/gi, '\n$1');
    formatted = formatted.replace(/^\n/, '');
    formatted = formatted.replace(/\n{2,}/g, '\n');

    const lines = formatted.split('\n');
    let depth = 0;
    const indented: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (/^<\//.test(trimmed)) {
        depth = Math.max(0, depth - 1);
      }
      indented.push('  '.repeat(depth) + trimmed);
      if (/^<[a-zA-Z]/.test(trimmed) && !/\/\s*>$/.test(trimmed) && !/^<\//.test(trimmed)) {
        depth++;
      }
    }

    return indented.join('\n');
  } catch {
    return svg;
  }
}

/**
 * Simple SVG syntax highlighter.
 */
function highlightSvg(code: string): string {
  let html = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  html = html.replace(/(&lt;\/?)([\w-]+)/g, '$1<span class="sh-tag">$2</span>');
  html = html.replace(/([\w-]+)(=)(&quot;|")/g, '<span class="sh-attr">$1</span>$2$3');
  html = html.replace(/(&quot;|")(.*?)(&quot;|")/g, '<span class="sh-str">$1$2$3</span>');
  return html;
}

export function CodePanel({ svg, valid, errors, warnings, onSvgChange }: CodePanelProps) {
  const [copied, setCopied] = useState(false);
  const [isEdited, setIsEdited] = useState(false);
  const [editValue, setEditValue] = useState('');
  const editorRef = useRef<HTMLDivElement>(null);

  const hasErrors = errors && errors.length > 0;
  const hasWarnings = warnings && warnings.length > 0;

  // When a new SVG result comes in, reset edit state
  useEffect(() => {
    setIsEdited(false);
    setEditValue('');
  }, [svg]);

  // The actual code to display
  const displayCode = useMemo(() => {
    if (!svg) return '';
    if (isEdited) return editValue;
    return formatSvg(svg);
  }, [svg, isEdited, editValue]);

  // Line numbers
  const lines = useMemo(() => displayCode.split('\n'), [displayCode]);

  // Highlighted HTML for read-only display
  const highlightedHtml = useMemo(() => highlightSvg(displayCode), [displayCode]);

  // Handle edits
  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    if (!isEdited) setIsEdited(true);
    setEditValue(val);
    onSvgChange?.(val);
  }, [isEdited, onSvgChange]);

  // Format button
  const handleFormat = useCallback(() => {
    if (!displayCode) return;
    const formatted = formatSvg(isEdited ? editValue : svg || '');
    setEditValue(formatted);
    if (!isEdited) setIsEdited(true);
    onSvgChange?.(formatted);
  }, [displayCode, isEdited, editValue, svg, onSvgChange]);

  // Reset to original
  const handleReset = useCallback(() => {
    setIsEdited(false);
    setEditValue('');
    if (svg) onSvgChange?.(svg);
  }, [svg, onSvgChange]);

  const handleCopy = async () => {
    const textToCopy = isEdited ? editValue : displayCode;
    if (!textToCopy) return;
    await navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const svgToDownload = isEdited ? editValue : svg || '';
    if (!svgToDownload) return;
    const blob = new Blob([svgToDownload], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'magicsvg-output.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Handle Tab key
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const val = ta.value;
      const newVal = val.substring(0, start) + '  ' + val.substring(end);
      setEditValue(newVal);
      if (!isEdited) setIsEdited(true);
      onSvgChange?.(newVal);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      });
    }
  }, [isEdited, onSvgChange]);

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-400">SVG 代码</span>
          {valid !== undefined && !isEdited && (
            <span
              className={`text-xs px-1.5 py-0.5 rounded ${
                hasErrors
                  ? 'bg-red-900/50 text-red-400'
                  : hasWarnings
                    ? 'bg-yellow-900/50 text-yellow-400'
                    : 'bg-green-900/50 text-green-400'
              }`}
            >
              {hasErrors ? '✗ 有错误' : hasWarnings ? `⚠ ${warnings.length} 个提示` : '✓ 合法'}
            </span>
          )}
          {isEdited && (
            <span className="text-xs px-1.5 py-0.5 rounded bg-blue-900/50 text-blue-400">
              已编辑
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleFormat}
            disabled={!svg}
            className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors disabled:opacity-50"
            title="格式化代码"
          >
            格式化
          </button>
          {isEdited && (
            <button
              onClick={handleReset}
              className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 text-orange-300 rounded transition-colors"
              title="恢复原始代码"
            >
              重置
            </button>
          )}
          <button
            onClick={handleCopy}
            disabled={!svg}
            className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors disabled:opacity-50"
          >
            {copied ? '已复制!' : '复制'}
          </button>
          <button
            onClick={handleDownload}
            disabled={!svg}
            className="text-xs px-2 py-1 bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition-colors disabled:opacity-50"
          >
            下载
          </button>
        </div>
      </div>

      {/* Editor area */}
      <div className="flex-1 min-h-0 overflow-hidden" ref={editorRef}>
        {svg ? (
          <div className="flex h-full">
            {/* Line numbers */}
            <div className="flex-shrink-0 bg-gray-900 text-gray-600 text-xs font-mono text-right py-3 pl-3 pr-2 select-none overflow-hidden leading-[20px] border-r border-gray-800/50">
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>

            {/* Code editor */}
            <div className="flex-1 min-w-0 relative">
              {isEdited ? (
                /* Edit mode: plain textarea with monospace styling */
                <textarea
                  value={editValue}
                  onChange={handleChange}
                  onKeyDown={handleKeyDown}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  className="w-full h-full py-3 px-3 text-xs font-mono leading-[20px] whitespace-pre resize-none bg-gray-950 text-green-200 outline-none overflow-auto border-0 focus:ring-0"
                  style={{ tabSize: 2 }}
                />
              ) : (
                /* Read mode: syntax-highlighted display + invisible textarea for selection */
                <div className="relative w-full h-full">
                  <pre
                    className="absolute inset-0 py-3 px-3 text-xs font-mono leading-[20px] whitespace-pre overflow-auto m-0 pointer-events-none sh-pre"
                    dangerouslySetInnerHTML={{ __html: highlightedHtml }}
                  />
                  <textarea
                    value={displayCode}
                    onChange={handleChange}
                    onKeyDown={handleKeyDown}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                    className="w-full h-full py-3 px-3 text-xs font-mono leading-[20px] whitespace-pre resize-none bg-transparent text-transparent caret-gray-300 outline-none overflow-auto border-0 focus:ring-0"
                    style={{ tabSize: 2 }}
                  />
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-600 text-sm text-center">
              生成 SVG 后，代码将在这里显示
            </p>
          </div>
        )}
      </div>

      {/* Editor styles */}
      <style>{`
        .sh-pre {
          color: #c9d1d9;
        }
        .sh-tag { color: #7ee787; }
        .sh-attr { color: #d2a8ff; }
        .sh-str { color: #a5d6ff; }
      `}</style>
    </div>
  );
}
