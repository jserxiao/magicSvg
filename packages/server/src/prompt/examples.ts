/**
 * Few-shot examples for SVG generation.
 * These are injected as user/assistant message pairs to guide the LLM.
 */
export interface FewShotExample {
  userPrompt: string;
  assistantSvg: string;
}

/** Get few-shot examples based on style and category */
export function getFewShotExamples(style?: string, category?: string): FewShotExample[] {
  // Return a curated set of examples that demonstrate high-quality SVG output
  const examples: FewShotExample[] = [];

  // Always include the heart icon example as a baseline
  examples.push(HEART_ICON_EXAMPLE);

  // Add style-specific example
  if (style === 'flat' || style === 'minimal') {
    examples.push(STAR_ICON_EXAMPLE);
  }

  if (style === 'handdrawn') {
    examples.push(HANDDRAWN_SUN_EXAMPLE);
  }

  if (category === 'illustration' || category === 'logo') {
    examples.push(MOUNTAIN_ILLUSTRATION_EXAMPLE);
  }

  return examples;
}

const HEART_ICON_EXAMPLE: FewShotExample = {
  userPrompt: 'Generate an SVG graphic: A red heart icon\nStyle: Flat / 扁平化\nCategory: Icon / 图标',
  assistantSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <linearGradient id="heartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#ff6b6b"/>
      <stop offset="100%" style="stop-color:#ee5a24"/>
    </linearGradient>
  </defs>
  <path d="M128 224 C48 160 16 120 16 80 C16 44 44 16 80 16 C100 16 118 28 128 44 C138 28 156 16 176 16 C212 16 240 44 240 80 C240 120 208 160 128 224Z" fill="url(#heartGrad)"/>
</svg>`,
};

const STAR_ICON_EXAMPLE: FewShotExample = {
  userPrompt: 'Generate an SVG graphic: A golden five-pointed star\nStyle: Flat / 扁平化\nCategory: Icon / 图标',
  assistantSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <defs>
    <linearGradient id="starGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#ffd32a"/>
      <stop offset="100%" style="stop-color:#f9ca24"/>
    </linearGradient>
  </defs>
  <polygon points="128,20 152,88 224,88 166,132 188,200 128,160 68,200 90,132 32,88 104,88" fill="url(#starGrad)"/>
</svg>`,
};

const HANDDRAWN_SUN_EXAMPLE: FewShotExample = {
  userPrompt: 'Generate an SVG graphic: A cheerful sun\nStyle: Hand-drawn / 手绘\nCategory: Icon / 图标',
  assistantSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <g fill="none" stroke="#f39c12" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="128" cy="128" r="48" fill="#f1c40f" stroke-width="4"/>
    <line x1="128" y1="20" x2="128" y2="56" stroke-width="5"/>
    <line x1="128" y1="200" x2="128" y2="236" stroke-width="5"/>
    <line x1="20" y1="128" x2="56" y2="128" stroke-width="5"/>
    <line x1="200" y1="128" x2="236" y2="128" stroke-width="5"/>
    <line x1="52" y1="52" x2="77" y2="77" stroke-width="5"/>
    <line x1="179" y1="179" x2="204" y2="204" stroke-width="5"/>
    <line x1="52" y1="204" x2="77" y2="179" stroke-width="5"/>
    <line x1="179" y1="77" x2="204" y2="52" stroke-width="5"/>
    <circle cx="112" cy="118" r="5" fill="#e67e22" stroke="none"/>
    <circle cx="144" cy="118" r="5" fill="#e67e22" stroke="none"/>
    <path d="M108 142 Q128 158 148 142" stroke="#e67e22" stroke-width="3.5" fill="none"/>
  </g>
</svg>`,
};

const MOUNTAIN_ILLUSTRATION_EXAMPLE: FewShotExample = {
  userPrompt: 'Generate an SVG graphic: Mountain landscape at sunset\nStyle: Flat / 扁平化\nCategory: Illustration / 插画',
  assistantSvg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="400" height="300">
  <defs>
    <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#2c3e50"/>
      <stop offset="50%" style="stop-color:#e74c3c"/>
      <stop offset="100%" style="stop-color:#f39c12"/>
    </linearGradient>
  </defs>
  <rect width="400" height="300" fill="url(#skyGrad)"/>
  <circle cx="200" cy="140" r="40" fill="#f1c40f" opacity="0.9"/>
  <polygon points="0,300 80,120 160,300" fill="#2c3e50" opacity="0.8"/>
  <polygon points="100,300 200,80 300,300" fill="#34495e" opacity="0.9"/>
  <polygon points="220,300 320,140 400,300" fill="#2c3e50" opacity="0.7"/>
  <polygon points="280,300 360,180 440,300" fill="#1a252f" opacity="0.8"/>
  <rect y="260" width="400" height="40" fill="#1a252f" opacity="0.6"/>
</svg>`,
};
