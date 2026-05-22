import { useState } from 'react';
import type { PromptBuilderParams, SVGStyle, SVGCategory } from '@magicsvg/shared';

interface PromptBuilderProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (params: PromptBuilderParams, style: SVGStyle, category: SVGCategory) => void;
  enhancing: boolean;
}

const SCENE_TYPES = [
  { value: 'standalone', label: '独立图形', icon: '⬡' },
  { value: 'outdoor', label: '户外场景', icon: '🏔' },
  { value: 'urban', label: '城市景观', icon: '🏙' },
  { value: 'nature', label: '自然风光', icon: '🌿' },
  { value: 'indoor', label: '室内场景', icon: '🏠' },
  { value: 'abstract', label: '抽象空间', icon: '🌀' },
] as const;

const BACKGROUND_TREATMENTS = [
  { value: 'solid', label: '纯色', icon: '⬛' },
  { value: 'gradient', label: '渐变', icon: '🌈' },
  { value: 'pattern', label: '图案', icon: '🔲' },
  { value: 'whitespace', label: '留白', icon: '⬜' },
  { value: 'narrative', label: '叙事', icon: '📖' },
] as const;

const LIGHT_SOURCES = [
  { value: 'natural-warm', label: '自然暖光', icon: '🌅' },
  { value: 'natural-cool', label: '自然冷光', icon: '🌤' },
  { value: 'studio-soft', label: '柔光箱', icon: '💡' },
  { value: 'studio-dramatic', label: '戏剧性', icon: '🎭' },
  { value: 'neon', label: '霓虹灯', icon: '💜' },
  { value: 'none-flat', label: '无（扁平）', icon: '🔲' },
] as const;

const LIGHT_DIRECTIONS = [
  { value: 'front', label: '正面' },
  { value: 'side-left', label: '左侧' },
  { value: 'side-right', label: '右侧' },
  { value: 'backlight', label: '逆光' },
  { value: 'top', label: '顶光' },
  { value: 'rembrandt', label: '伦勃朗' },
] as const;

const COLOR_TEMPERATURES = [
  { value: 'warm', label: '暖调', color: '#FF6B35' },
  { value: 'cool', label: '冷调', color: '#00D2FF' },
  { value: 'neutral', label: '中性', color: '#888' },
  { value: 'contrast', label: '对比', color: '#E040FB' },
  { value: 'analogous', label: '相邻', color: '#FFB347' },
] as const;

const COMPOSITIONS = [
  { value: 'centered', label: '居中对称', icon: '⊕' },
  { value: 'rule-of-thirds', label: '三分法', icon: '⊞' },
  { value: 'golden-ratio', label: '黄金比例', icon: '⊜' },
  { value: 'diagonal', label: '对角线', icon: '⬉' },
  { value: 'radial', label: '放射状', icon: '✦' },
] as const;

const STROKE_STYLES = [
  { value: 'none', label: '无描边' },
  { value: 'thin-1px', label: '1px 细线' },
  { value: 'medium-2px', label: '2px 中等' },
  { value: 'thick-3px', label: '3px 粗线' },
  { value: 'varied', label: '混合粗细' },
] as const;

const FILL_METHODS = [
  { value: 'solid', label: '纯色' },
  { value: 'linear-gradient', label: '线性渐变' },
  { value: 'radial-gradient', label: '径向渐变' },
  { value: 'pattern', label: '图案' },
  { value: 'semi-transparent', label: '半透明' },
] as const;

const SVG_TECHNIQUES = [
  { value: 'clip-path', label: '裁切路径' },
  { value: 'mask', label: '遮罩' },
  { value: 'blur', label: '模糊滤镜' },
  { value: 'drop-shadow', label: '投影' },
  { value: 'blend-multiply', label: '正片叠底' },
  { value: 'blend-screen', label: '滤色' },
  { value: 'pattern', label: 'SVG图案' },
  { value: 'animation', label: 'CSS动画' },
] as const;

const ERA_STYLES = [
  { value: 'modern', label: '现代', icon: '◆' },
  { value: 'retro', label: '复古', icon: '📻' },
  { value: 'nostalgic', label: '怀旧', icon: '📸' },
  { value: 'futuristic', label: '未来感', icon: '🚀' },
  { value: 'classic', label: '经典', icon: '🏛' },
] as const;

const STYLE_REFERENCES = [
  { value: '', label: '不指定' },
  { value: 'Material Design', label: 'Material Design' },
  { value: 'Apple HIG', label: 'Apple HIG' },
  { value: 'Swiss Style', label: '瑞士风格' },
  { value: 'Bauhaus', label: '包豪斯' },
  { value: 'Japanese Minimal', label: '日式极简' },
  { value: 'Art Deco', label: '装饰艺术' },
  { value: 'Memphis', label: '孟菲斯' },
  { value: 'Vaporwave', label: '蒸汽波' },
  { value: 'Cyberpunk', label: '赛博朋克' },
  { value: 'Flat UI', label: '扁平化' },
  { value: 'Glassmorphism', label: '毛玻璃' },
] as const;

const STYLES: { value: SVGStyle; label: string }[] = [
  { value: 'flat', label: '扁平化' },
  { value: 'minimal', label: '极简' },
  { value: 'handdrawn', label: '手绘' },
  { value: 'pixel', label: '像素' },
  { value: 'outline', label: '线框' },
  { value: 'gradient', label: '渐变' },
];

const CATEGORIES: { value: SVGCategory; label: string }[] = [
  { value: 'icon', label: '图标' },
  { value: 'illustration', label: '插画' },
  { value: 'logo', label: 'Logo' },
  { value: 'chart', label: '图表' },
  { value: 'pattern', label: '图案' },
  { value: 'other', label: '其他' },
];

/* ─── Chips ─── */
function ChipGroup<T extends string>({
  options, value, onChange, icon, colorDot,
}: {
  options: readonly { value: T; label: string; icon?: string; color?: string }[];
  value: T | undefined;
  onChange: (v: T) => void;
  icon?: boolean;
  colorDot?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => (
        <button key={opt.value} type="button" onClick={() => onChange(opt.value)}
          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all border ${
            value === opt.value
              ? 'bg-primary-600/30 border-primary-500 text-primary-300 ring-1 ring-primary-500/50'
              : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600 hover:text-gray-300'
          }`}>
          {icon && opt.icon && <span className="mr-1">{opt.icon}</span>}
          {colorDot && opt.color && (
            <span className="inline-block w-2.5 h-2.5 rounded-full mr-1 align-middle border border-gray-600"
              style={{ background: opt.color }} />
          )}
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function SectionTitle({ n, title, desc }: { n: number; title: string; desc: string }) {
  return (
    <div className="mb-2.5">
      <div className="flex items-center gap-2">
        <span className="w-5 h-5 rounded-full bg-primary-600/30 text-primary-400 text-[10px] font-bold flex items-center justify-center">{n}</span>
        <h3 className="text-sm font-semibold text-gray-200">{title}</h3>
      </div>
      <p className="text-[11px] text-gray-500 mt-0.5 ml-7">{desc}</p>
    </div>
  );
}

function Lbl({ children }: { children: React.ReactNode }) {
  return <label className="text-[11px] font-medium text-gray-400 block mb-1">{children}</label>;
}

function Input({ value, onChange, placeholder, mono }: {
  value: string; onChange: (v: string) => void; placeholder: string; mono?: boolean;
}) {
  return (
    <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
      className={`w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent ${mono ? 'font-mono' : ''}`}
    />
  );
}

/* ─── Main ─── */
export function PromptBuilder({ open, onClose, onSubmit, enhancing }: PromptBuilderProps) {
  const [subject, setSubject] = useState('');
  const [subjectDetails, setSubjectDetails] = useState('');
  const [elementInteraction, setElementInteraction] = useState('');
  const [sceneType, setSceneType] = useState<PromptBuilderParams['sceneType']>('standalone');
  const [environmentDetails, setEnvironmentDetails] = useState('');
  const [backgroundTreatment, setBackgroundTreatment] = useState<PromptBuilderParams['backgroundTreatment']>('solid');
  const [lightSource, setLightSource] = useState<PromptBuilderParams['lightSource']>('none-flat');
  const [lightDirection, setLightDirection] = useState<PromptBuilderParams['lightDirection']>('top');
  const [colorPalette, setColorPalette] = useState('');
  const [colorTemperature, setColorTemperature] = useState<PromptBuilderParams['colorTemperature']>('neutral');
  const [composition, setComposition] = useState<PromptBuilderParams['composition']>('centered');
  const [strokeStyle, setStrokeStyle] = useState<PromptBuilderParams['strokeStyle']>('none');
  const [fillMethod, setFillMethod] = useState<PromptBuilderParams['fillMethod']>('solid');
  const [svgTechniques, setSvgTechniques] = useState<string[]>([]);
  const [eraStyle, setEraStyle] = useState<PromptBuilderParams['eraStyle']>('modern');
  const [styleReference, setStyleReference] = useState('');
  const [mood, setMood] = useState('');
  const [style, setStyle] = useState<SVGStyle>('flat');
  const [category, setCategory] = useState<SVGCategory>('icon');

  if (!open) return null;

  const toggleTech = (t: string) => setSvgTechniques((p) => p.includes(t) ? p.filter((x) => x !== t) : [...p, t]);

  const handleSubmit = () => {
    if (!subject.trim()) return;
    const params: PromptBuilderParams = {
      subject: subject.trim(),
      subjectDetails: subjectDetails.trim() || undefined,
      elementInteraction: elementInteraction.trim() || undefined,
      sceneType,
      environmentDetails: environmentDetails.trim() || undefined,
      backgroundTreatment,
      lightSource,
      lightDirection,
      colorPalette: colorPalette.trim() || undefined,
      colorTemperature,
      composition,
      strokeStyle,
      fillMethod,
      svgTechniques: svgTechniques.length > 0 ? svgTechniques : undefined,
      eraStyle,
      styleReference: styleReference || undefined,
      mood: mood.trim() || undefined,
    };
    onSubmit(params, style, category);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-[640px] max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-gray-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-violet-600/30 flex items-center justify-center text-lg">✦</span>
            <div>
              <h2 className="text-sm font-bold text-white">智能提示词构建</h2>
              <p className="text-[11px] text-gray-500">按五层结构框架逐层定义你的 SVG 图形</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300 p-1">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          {/* L1 */}
          <section>
            <SectionTitle n={1} title="主体描述" desc="核心图形对象是什么？长什么样？" />
            <div className="space-y-2.5 ml-7">
              <div><Lbl>主体描述 *</Lbl><Input value={subject} onChange={setSubject} placeholder="例如：一只坐着的猫咪" /></div>
              <div><Lbl>细节（形状、质感、材质）</Lbl><Input value={subjectDetails} onChange={setSubjectDetails} placeholder="例如：圆润体型，大眼睛，毛茸茸的尾巴" /></div>
              <div><Lbl>元素关系（空间、遮挡、层叠）</Lbl><Input value={elementInteraction} onChange={setElementInteraction} placeholder="例如：猫咪居中，尾巴环绕身体" /></div>
            </div>
          </section>

          {/* L2 */}
          <section>
            <SectionTitle n={2} title="环境与场景" desc="图形处于什么样的场景和背景中？" />
            <div className="space-y-2.5 ml-7">
              <div><Lbl>场景类型</Lbl><ChipGroup options={SCENE_TYPES} value={sceneType} onChange={setSceneType} icon /></div>
              <div><Lbl>背景处理</Lbl><ChipGroup options={BACKGROUND_TREATMENTS} value={backgroundTreatment} onChange={setBackgroundTreatment} icon /></div>
              <div><Lbl>环境细节</Lbl><Input value={environmentDetails} onChange={setEnvironmentDetails} placeholder="例如：周围散落着毛线球和鱼形玩具" /></div>
            </div>
          </section>

          {/* L3 */}
          <section>
            <SectionTitle n={3} title="光线与色彩" desc="光影效果和配色方案" />
            <div className="space-y-2.5 ml-7">
              <div><Lbl>光源类型</Lbl><ChipGroup options={LIGHT_SOURCES} value={lightSource} onChange={setLightSource} icon /></div>
              <div><Lbl>光线方向</Lbl><ChipGroup options={LIGHT_DIRECTIONS} value={lightDirection} onChange={setLightDirection} /></div>
              <div><Lbl>色温倾向</Lbl><ChipGroup options={COLOR_TEMPERATURES} value={colorTemperature} onChange={setColorTemperature} colorDot /></div>
              <div>
                <Lbl>配色（hex 色值，逗号分隔）</Lbl>
                <Input value={colorPalette} onChange={setColorPalette} placeholder="例如：#FF6B35, #2D3436, #00D2FF" mono />
                {colorPalette && (
                  <div className="flex gap-1 mt-1">
                    {colorPalette.split(',').map((c, i) => (
                      <span key={i} className="w-5 h-5 rounded border border-gray-600" style={{ backgroundColor: c.trim() }} title={c.trim()} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* L4 */}
          <section>
            <SectionTitle n={4} title="技术图形" desc="构图、线条、填充和 SVG 技法" />
            <div className="space-y-2.5 ml-7">
              <div><Lbl>构图方式</Lbl><ChipGroup options={COMPOSITIONS} value={composition} onChange={setComposition} icon /></div>
              <div><Lbl>描边风格</Lbl><ChipGroup options={STROKE_STYLES} value={strokeStyle} onChange={setStrokeStyle} /></div>
              <div><Lbl>填充方式</Lbl><ChipGroup options={FILL_METHODS} value={fillMethod} onChange={setFillMethod} /></div>
              <div>
                <Lbl>SVG 技法（多选）</Lbl>
                <div className="flex flex-wrap gap-1.5">
                  {SVG_TECHNIQUES.map((t) => (
                    <button key={t.value} type="button" onClick={() => toggleTech(t.value)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all border ${
                        svgTechniques.includes(t.value)
                          ? 'bg-violet-600/30 border-violet-500 text-violet-300'
                          : 'bg-gray-800 border-gray-700 text-gray-400 hover:border-gray-600'
                      }`}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* L5 */}
          <section>
            <SectionTitle n={5} title="风格与美学" desc="整体风格方向和氛围" />
            <div className="space-y-2.5 ml-7">
              <div><Lbl>年代风格</Lbl><ChipGroup options={ERA_STYLES} value={eraStyle} onChange={setEraStyle} icon /></div>
              <div>
                <Lbl>参考风格</Lbl>
                <select value={styleReference} onChange={(e) => setStyleReference(e.target.value)}
                  className="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-xs text-white focus:outline-none focus:ring-2 focus:ring-primary-500">
                  {STYLE_REFERENCES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
              <div><Lbl>氛围 / 情绪</Lbl><Input value={mood} onChange={setMood} placeholder="例如：温馨治愈、科技感、活力" /></div>
              <div className="flex gap-3">
                <div className="flex-1">
                  <Lbl>设计风格</Lbl>
                  <select value={style} onChange={(e) => setStyle(e.target.value as SVGStyle)}
                    className="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-xs text-white focus:outline-none focus:ring-2 focus:ring-primary-500">
                    {STYLES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                <div className="flex-1">
                  <Lbl>图形类型</Lbl>
                  <select value={category} onChange={(e) => setCategory(e.target.value as SVGCategory)}
                    className="w-full px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-xs text-white focus:outline-none focus:ring-2 focus:ring-primary-500">
                    {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-gray-800 flex-shrink-0">
          <button onClick={onClose} className="text-xs text-gray-500 hover:text-gray-300 transition-colors px-3 py-1.5">取消</button>
          <button onClick={handleSubmit} disabled={!subject.trim() || enhancing}
            className="btn-primary flex items-center gap-2">
            {enhancing ? (
              <>
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                生成中...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" strokeLinejoin="round" />
                </svg>
                生成提示词
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
