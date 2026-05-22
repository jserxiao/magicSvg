import type { SVGStyle, SVGCategory } from '@magicsvg/shared';

interface StyleSelectorProps {
  style: SVGStyle;
  category: SVGCategory;
  onStyleChange: (style: SVGStyle) => void;
  onCategoryChange: (category: SVGCategory) => void;
}

const STYLES: { value: SVGStyle; label: string; emoji: string }[] = [
  { value: 'flat', label: '扁平', emoji: '🎨' },
  { value: 'minimal', label: '极简', emoji: '✏️' },
  { value: 'handdrawn', label: '手绘', emoji: '✍️' },
  { value: 'pixel', label: '像素', emoji: '👾' },
  { value: 'outline', label: '线框', emoji: '📐' },
  { value: 'gradient', label: '渐变', emoji: '🌈' },
];

const CATEGORIES: { value: SVGCategory; label: string; emoji: string }[] = [
  { value: 'icon', label: '图标', emoji: '⭐' },
  { value: 'illustration', label: '插画', emoji: '🖼️' },
  { value: 'logo', label: 'Logo', emoji: '🏷️' },
  { value: 'chart', label: '图表', emoji: '📊' },
  { value: 'pattern', label: '图案', emoji: '🔲' },
  { value: 'other', label: '其他', emoji: '📦' },
];

export function StyleSelector({ style, category, onStyleChange, onCategoryChange }: StyleSelectorProps) {
  return (
    <div className="flex flex-col gap-4">
      {/* Style Selection */}
      <div>
        <label className="text-sm font-medium text-gray-300 mb-2 block">风格</label>
        <div className="flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <button
              key={s.value}
              onClick={() => onStyleChange(s.value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                style === s.value
                  ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-300'
              }`}
            >
              {s.emoji} {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Selection */}
      <div>
        <label className="text-sm font-medium text-gray-300 mb-2 block">类型</label>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              onClick={() => onCategoryChange(c.value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                category === c.value
                  ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/20'
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-300'
              }`}
            >
              {c.emoji} {c.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
