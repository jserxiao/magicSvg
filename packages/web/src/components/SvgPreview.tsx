import { useState, useMemo, useRef, useEffect } from 'react';

interface SvgPreviewProps {
  svg: string | null;
  streamingText?: string;
}

type Background = 'transparent' | 'white' | 'dark';

const BG_STYLES: Record<Background, string> = {
  transparent: 'bg-[url("/checkerboard.svg")] bg-[length:20px_20px]',
  white: 'bg-white',
  dark: 'bg-gray-900',
};

export function SvgPreview({ svg, streamingText }: SvgPreviewProps) {
  const [bg, setBg] = useState<Background>('transparent');
  const [zoom, setZoom] = useState(1);

  // For streaming: use innerHTML (supports incremental render, no flicker)
  const streamingRef = useRef<HTMLDivElement>(null);

  // Build partial SVG for live streaming preview
  const partialSvg = useMemo(() => {
    if (svg) return null; // Final result available, no need for partial
    if (streamingText) {
      const match = streamingText.match(/<svg[\s\S]*/i);
      if (match) {
        let partial = match[0];
        const openSvg = (partial.match(/<svg/g) || []).length;
        const closeSvg = (partial.match(/<\/svg>/g) || []).length;
        for (let i = 0; i < openSvg - closeSvg; i++) {
          partial += '</svg>';
        }
        return partial;
      }
    }
    return null;
  }, [svg, streamingText]);

  // Directly update innerHTML for streaming — avoids React re-render / img re-decode flicker
  useEffect(() => {
    const el = streamingRef.current;
    if (!el) return;
    if (partialSvg) {
      el.innerHTML = partialSvg;
    } else {
      el.innerHTML = '';
    }
  }, [partialSvg]);

  // For final result: use data URI <img> (reliable, isolated namespace)
  const svgDataUri = useMemo(() => {
    if (!svg) return null;
    let svgContent = svg;
    if (!svgContent.includes('xmlns=')) {
      svgContent = svgContent.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent)}`;
  }, [svg]);

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-800">
        <span className="text-sm text-gray-400">
          {svg ? '预览' : streamingText ? '生成中...' : '等待输入'}
        </span>
        <div className="flex items-center gap-2">
          {/* Background switcher */}
          {(['transparent', 'white', 'dark'] as Background[]).map((b) => (
            <button
              key={b}
              onClick={() => setBg(b)}
              className={`w-6 h-6 rounded border-2 transition-all ${
                bg === b ? 'border-primary-500' : 'border-gray-600'
              } ${b === 'transparent' ? 'bg-gray-300' : b === 'white' ? 'bg-white' : 'bg-gray-900'}`}
              title={b === 'transparent' ? '透明背景' : b === 'white' ? '白色背景' : '深色背景'}
            />
          ))}
          <div className="w-px h-4 bg-gray-700 mx-1" />
          {/* Zoom controls */}
          <button
            onClick={() => setZoom(Math.max(0.25, zoom - 0.25))}
            className="text-gray-400 hover:text-white px-1"
          >
            −
          </button>
          <span className="text-xs text-gray-500 w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button
            onClick={() => setZoom(Math.min(4, zoom + 0.25))}
            className="text-gray-400 hover:text-white px-1"
          >
            +
          </button>
        </div>
      </div>

      {/* Preview area */}
      <div className={`flex-1 flex items-center justify-center overflow-auto ${BG_STYLES[bg]}`}>
        {svgDataUri ? (
          // Final result: stable <img> with data URI (no flicker)
          <img
            src={svgDataUri}
            alt="SVG Preview"
            className="max-w-full max-h-full object-contain transition-transform duration-200"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            draggable={false}
          />
        ) : (
          // Streaming or empty state
          <>
            <div
              ref={streamingRef}
              className="transition-transform duration-200"
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
            />
            {!partialSvg && (
              <div className="text-gray-600 text-center">
                <svg className="w-16 h-16 mx-auto mb-3 opacity-30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M3 15l5-5 4 4 4-6 5 7" />
                  <circle cx="9" cy="9" r="2" />
                </svg>
                <p className="text-sm">输入描述后，SVG 将在这里预览</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
