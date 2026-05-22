import { useState, useEffect } from 'react';
import type { GenerateResult } from '@magicsvg/shared';

interface HistoryItem {
  id: string;
  prompt: string;
  style: string;
  category: string;
  result: GenerateResult;
  createdAt: number;
}

interface HistoryProps {
  onSelect: (item: HistoryItem) => void;
}

const STORAGE_KEY = 'magicsvg-history';

function loadHistory(): HistoryItem[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveHistory(items: HistoryItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 50))); // Keep last 50
}

export function addToHistory(
  prompt: string,
  style: string,
  category: string,
  result: GenerateResult
) {
  const items = loadHistory();
  items.unshift({
    id: Date.now().toString(),
    prompt,
    style,
    category,
    result,
    createdAt: Date.now(),
  });
  saveHistory(items);
}

export function History({ onSelect }: HistoryProps) {
  const [items, setItems] = useState<HistoryItem[]>([]);

  useEffect(() => {
    setItems(loadHistory());
  }, []);

  const handleClear = () => {
    localStorage.removeItem(STORAGE_KEY);
    setItems([]);
  };

  if (items.length === 0) {
    return (
      <div className="text-center text-gray-600 py-8">
        <p className="text-sm">暂无历史记录</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-300">历史记录</span>
        <button
          onClick={handleClear}
          className="text-xs text-gray-500 hover:text-red-400 transition-colors"
        >
          清空
        </button>
      </div>
      <div className="flex flex-col gap-2 max-h-96 overflow-y-auto">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelect(item)}
            className="flex items-center gap-3 p-2 bg-gray-800/50 hover:bg-gray-800 rounded-lg transition-colors text-left"
          >
            <div
              className="w-10 h-10 flex-shrink-0 rounded border border-gray-700 overflow-hidden"
              dangerouslySetInnerHTML={{ __html: item.result.svg }}
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-gray-300 truncate">{item.prompt}</p>
              <p className="text-xs text-gray-500">
                {item.style} · {new Date(item.createdAt).toLocaleTimeString()}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
