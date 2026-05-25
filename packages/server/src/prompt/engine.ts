import type { GenerateRequest, SVGStyle, SVGCategory } from '@magicsvg/shared';
import type { EnhancePromptRequest } from '@magicsvg/shared';

/** Build the system prompt for SVG generation */
export function buildSystemPrompt(request: GenerateRequest): string {
  const styleGuide = getStyleGuide(request.style);
  const categoryGuide = getCategoryGuide(request.category);
  const dimensionGuide = getDimensionGuide(request.width, request.height);
  const colorGuide = getColorGuide(request.colors);
  const w = request.width || 256;
  const h = request.height || 256;

  return `You are an expert SVG designer. Output ONLY valid SVG code. No explanations, no markdown, no code fences.

## Rules
- SVG must start with <svg> and end with </svg>
- Include xmlns="http://www.w3.org/2000/svg" and viewBox="0 0 ${w} ${h}"
- Prefer <path> for complex shapes; use semantic SVG elements
- Group with <g>; self-contained — no external references
- Optimize paths: minimal decimal places, merge same-style elements

## Style
${styleGuide}

## Category
${categoryGuide}

## Dimensions
${dimensionGuide}

## Colors
${colorGuide}

## Output
Output ONLY the SVG code. Nothing else.`;
}

/** Build the user prompt from the request */
export function buildUserPrompt(request: GenerateRequest): string {
  let prompt = `Generate an SVG graphic: ${request.prompt}`;

  if (request.style) {
    prompt += `\nStyle: ${getStyleName(request.style)}`;
  }

  if (request.category) {
    prompt += `\nCategory: ${getCategoryName(request.category)}`;
  }

  return prompt;
}

function getStyleGuide(style?: SVGStyle): string {
  const guides: Record<SVGStyle, string> = {
    flat: `- Use solid, flat colors with no gradients or shadows.
- Clean geometric shapes.
- Bold, vibrant color palette.
- No 3D effects, no bevels, no drop shadows.
- Think of modern app icons and flat design illustrations.`,

    minimal: `- Use the minimum number of elements to convey the idea.
- Lots of white/negative space.
- Thin strokes (1-2px), minimal fills.
- Limited color palette (1-3 colors max, often black + one accent).
- Think of minimalist logo design and simple line icons.`,

    handdrawn: `- Simulate a hand-drawn aesthetic.
- Use slightly irregular paths and imperfect shapes.
- Vary stroke widths slightly for a natural feel.
- Consider using stroke-dasharray for sketchy lines.
- Warm, friendly color palette.
- Think of doodle-style illustrations.`,

    pixel: `- Use small rectangles to create pixel art style.
- Grid-aligned, crisp edges.
- Each "pixel" should be a small rect element.
- Retro color palette (limited colors).
- Think of 8-bit/16-bit game art.
- Use a consistent pixel size (e.g., 4x4 or 8x8 units per pixel).`,

    outline: `- Use only strokes, no fills (or very minimal fills).
- Consistent stroke width throughout.
- Clean, architectural feel.
- Monochrome or very limited color palette.
- Think of technical drawings and blueprint-style illustrations.`,

    gradient: `- Rich use of linear and radial gradients.
- Smooth color transitions.
- Modern, glossy feel.
- Can use both fills and gradients.
- Think of modern UI illustrations with depth and dimension.`,
  };

  return style ? guides[style] : `- Choose the most appropriate style for the described graphic.
- Default to clean, modern flat design if unclear.
- Balance aesthetics with simplicity.`;
}

function getCategoryGuide(category?: SVGCategory): string {
  const guides: Record<SVGCategory, string> = {
    icon: `- Design a simple, recognizable icon.
- Should work at small sizes (16x16 to 256x256).
- Use simple, bold shapes.
- Avoid too much detail — icons must be instantly recognizable.
- Center the design within the viewBox.`,

    illustration: `- Create a detailed illustration.
- Can include multiple elements and composition.
- Use appropriate detail level for the subject matter.
- Consider adding a simple background element if it enhances the illustration.
- Tell a visual story.`,

    logo: `- Design a memorable, scalable logo.
- Must work in both color and monochrome.
- Keep it simple enough to be reproducible at any size.
- Use distinctive shapes that create brand recognition.
- Center the design, ensure visual balance.`,

    chart: `- Create a data visualization element.
- Include axes, labels, and data representation.
- Use clear, readable typography.
- Choose appropriate chart type for the data.
- Ensure data is visually distinguishable.`,

    pattern: `- Create a seamless/repeating pattern.
- Use <pattern> element or design that tiles cleanly.
- Keep pattern unit simple and elegant.
- Ensure edges align for seamless tiling.
- Consider using <defs> for reusable pattern elements.`,

    other: `- Choose the most appropriate approach for the described graphic.
- Prioritize clarity and visual appeal.
- Ensure the design serves its intended purpose.`,
  };

  return category ? guides[category] : guides.other;
}

function getDimensionGuide(width?: number, height?: number): string {
  const w = width || 256;
  const h = height || 256;
  return `- Canvas size: ${w}x${h}
- Set viewBox="0 0 ${w} ${h}"
- Design should fill the canvas appropriately with proper margins.
- Key elements should be centered and well-proportioned within the space.`;
}

function getColorGuide(colors?: string[]): string {
  if (!colors || colors.length === 0) {
    return `- Choose an appropriate, harmonious color palette.
- Use modern, appealing colors.
- Ensure good contrast between elements.
- Limit palette to 3-6 colors for cohesion.`;
  }
  return `- Use the following color palette: ${colors.join(', ')}
- You may add 1-2 additional colors if needed for harmony.
- Ensure good contrast between elements.`;
}

function getStyleName(style: SVGStyle): string {
  const names: Record<SVGStyle, string> = {
    flat: 'Flat / 扁平化',
    minimal: 'Minimal / 极简',
    handdrawn: 'Hand-drawn / 手绘',
    pixel: 'Pixel Art / 像素',
    outline: 'Outline / 线框',
    gradient: 'Gradient / 渐变',
  };
  return names[style];
}

function getCategoryName(category: SVGCategory): string {
  const names: Record<SVGCategory, string> = {
    icon: 'Icon / 图标',
    illustration: 'Illustration / 插画',
    logo: 'Logo / 标志',
    chart: 'Chart / 图表',
    pattern: 'Pattern / 图案',
    other: 'Other / 其他',
  };
  return names[category];
}

/**
 * Build the system + user prompts for the "enhance prompt" step.
 * Supports two modes:
 * 1. Free-text mode (request.prompt) — expands a brief description
 * 2. Structured mode (request.params) — assembles from five-layer framework
 */
export function buildEnhancePrompt(request: EnhancePromptRequest): {
  systemPrompt: string;
  userPrompt: string;
} {
  const styleHint = request.style ? getStyleName(request.style) : 'auto';
  const categoryHint = request.category ? getCategoryName(request.category) : 'auto';

  const systemPrompt = `你是 SVG 图形提示词工程师，将视觉概念翻译成 SVG 生成器能理解的精确描述。

## 结构框架（五层）
1. 主体：核心对象、形状、质感、空间关系
2. 场景：环境类型、背景处理（纯色/渐变/留白）、氛围
3. 光色：光源方向、光影表现、具体 hex 配色、色温
4. 技法：构图、线宽、填充方式、SVG 技法（path/clip-path/mask/filter/blend）
5. 风格：年代感、视觉风格、参考风格、氛围情绪

## 规则
- 用具体术语：不说"好看的颜色"，说"主色 #FF6B35 暖橙"
- 只描述视觉意图，不描述代码结构
- 每个颜色给 hex 值
- 保持 100-300 字，信息密度高不冗余
- 输入详细时润色组织，不重写

## 输出
只输出优化后的提示词，无解释、无 markdown。保持输入语言。`;

  let userPrompt: string;

  if (request.params) {
    // Structured mode — assemble from five-layer framework
    const p = request.params;
    const sceneMap: Record<string, string> = {
      standalone: '独立图形', outdoor: '户外场景', urban: '城市景观',
      nature: '自然风光', indoor: '室内场景', abstract: '抽象空间',
    };
    const bgMap: Record<string, string> = {
      solid: '纯色背景', gradient: '渐变背景', pattern: '图案背景',
      whitespace: '留白', narrative: '叙事性场景',
    };
    const lightMap: Record<string, string> = {
      'natural-warm': '自然暖光', 'natural-cool': '自然冷光', 'studio-soft': '柔光箱',
      'studio-dramatic': '戏剧性光', 'neon': '霓虹灯光', 'none-flat': '无光影（纯扁平）',
    };
    const dirMap: Record<string, string> = {
      front: '正面光', 'side-left': '左侧光', 'side-right': '右侧光',
      backlight: '逆光', top: '顶光', rembrandt: '伦勃朗光',
    };
    const tempMap: Record<string, string> = {
      warm: '暖调', cool: '冷调', neutral: '中性', contrast: '对比色', analogous: '相邻色',
    };
    const compMap: Record<string, string> = {
      centered: '居中对称', 'rule-of-thirds': '三分法', 'golden-ratio': '黄金比例',
      diagonal: '对角线', radial: '放射状',
    };
    const strokeMap: Record<string, string> = {
      none: '无描边', 'thin-1px': '1px 细线描边', 'medium-2px': '2px 中等描边',
      'thick-3px': '3px 粗线描边', varied: '混合粗细描边',
    };
    const fillMap: Record<string, string> = {
      solid: '纯色填充', 'linear-gradient': '线性渐变', 'radial-gradient': '径向渐变',
      pattern: '图案填充', 'semi-transparent': '半透明叠加',
    };
    const eraMap: Record<string, string> = {
      modern: '现代', retro: '复古', nostalgic: '怀旧', futuristic: '未来感', classic: '经典',
    };

    const parts: string[] = [];

    // Layer 1
    parts.push(`【主体】${p.subject}`);
    if (p.subjectDetails) parts.push(`【主体细节】${p.subjectDetails}`);
    if (p.elementInteraction) parts.push(`【元素关系】${p.elementInteraction}`);

    // Layer 2
    parts.push(`【场景类型】${sceneMap[p.sceneType ?? 'standalone'] ?? p.sceneType}`);
    if (p.backgroundTreatment) parts.push(`【背景处理】${bgMap[p.backgroundTreatment] ?? p.backgroundTreatment}`);
    if (p.environmentDetails) parts.push(`【环境细节】${p.environmentDetails}`);

    // Layer 3
    if (p.lightSource) parts.push(`【光源】${lightMap[p.lightSource] ?? p.lightSource}`);
    if (p.lightDirection) parts.push(`【光线方向】${dirMap[p.lightDirection] ?? p.lightDirection}`);
    if (p.colorTemperature) parts.push(`【色温】${tempMap[p.colorTemperature] ?? p.colorTemperature}`);
    if (p.colorPalette) parts.push(`【配色方案】${p.colorPalette}`);

    // Layer 4
    if (p.composition) parts.push(`【构图】${compMap[p.composition] ?? p.composition}`);
    if (p.strokeStyle) parts.push(`【描边】${strokeMap[p.strokeStyle] ?? p.strokeStyle}`);
    if (p.fillMethod) parts.push(`【填充】${fillMap[p.fillMethod] ?? p.fillMethod}`);
    if (p.svgTechniques && p.svgTechniques.length > 0) parts.push(`【SVG技法】${p.svgTechniques.join('、')}`);

    // Layer 5
    if (p.eraStyle) parts.push(`【年代风格】${eraMap[p.eraStyle] ?? p.eraStyle}`);
    if (p.styleReference) parts.push(`【参考风格】${p.styleReference}`);
    if (p.mood) parts.push(`【氛围】${p.mood}`);

    // Global
    parts.push(`【设计风格】${styleHint}`);
    parts.push(`【图形类型】${categoryHint}`);

    userPrompt = `请将以下按五层结构框架填写的参数，整合为一段流畅、专业、细节丰富的 SVG 图形设计提示词。去掉标签标记，融合为自然描述，但保留所有具体参数信息：

${parts.join('\n')}

优化后的提示词：`;
  } else {
    // Free-text mode
    userPrompt = `请将以下 SVG 图形描述优化为专业的、结构化的设计规格：

原始描述：${request.prompt ?? ''}
${request.style ? `风格：${styleHint}` : ''}
${request.category ? `类型：${categoryHint}` : ''}

优化后的提示词：`;
  }

  return { systemPrompt, userPrompt };
}
