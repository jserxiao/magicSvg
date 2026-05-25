// ============================================================
// MagicSVG Shared Types
// ============================================================

/** Supported LLM providers */
export type LLMProvider = 'openai' | 'claude' | 'deepseek' | 'qwen';

/** SVG style presets */
export type SVGStyle = 'flat' | 'minimal' | 'handdrawn' | 'pixel' | 'outline' | 'gradient';

/** SVG category types */
export type SVGCategory = 'icon' | 'illustration' | 'logo' | 'chart' | 'pattern' | 'other';

/** Request body for SVG generation */
export interface GenerateRequest {
  /** Natural language description of the desired SVG */
  prompt: string;
  /** Style preset */
  style?: SVGStyle;
  /** Category hint for better prompt engineering */
  category?: SVGCategory;
  /** Preferred SVG width */
  width?: number;
  /** Preferred SVG height */
  height?: number;
  /** Color palette preference (hex colors) */
  colors?: string[];
  /** Whether to stream the response */
  stream?: boolean;
}

/** SVG generation result */
export interface GenerateResult {
  /** The generated SVG code */
  svg: string;
  /** Whether the SVG passed validation (no errors) */
  valid: boolean;
  /** Validation errors (serious issues, SVG may not render) */
  errors: string[];
  /** Validation warnings (minor issues, SVG should still render) */
  warnings: string[];
  /** Whether the output was truncated even after auto-continuation attempts */
  truncated?: boolean;
  /** Number of continuation rounds used (0 = single-shot, 1+ = auto-continued) */
  continuationRounds?: number;
  /** Token usage info */
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  /** Model used for generation */
  model: string;
  /** Generation timestamp */
  timestamp: number;
}

/** SSE event for streaming */
export interface StreamEvent {
  type: 'delta' | 'done' | 'error';
  content?: string;
  svg?: string;
  error?: string;
}

/** LLM adapter configuration */
export interface LLMConfig {
  provider: LLMProvider;
  apiKey: string;
  baseURL?: string;
  model: string;
}

/** Server health response */
export interface HealthResponse {
  status: 'ok' | 'error';
  timestamp: number;
  provider?: LLMProvider;
}

/** Settings API response (GET) */
export interface SettingsResponse {
  config: LLMConfig;
  hasApiKey: boolean;
  defaults: Record<LLMProvider, Omit<LLMConfig, 'apiKey'>>;
  providers: LLMProvider[];
}

/** Settings update request (PUT) */
export interface SettingsUpdateRequest {
  provider?: LLMProvider;
  apiKey?: string;
  baseURL?: string;
  model?: string;
}

/** Settings update response */
export interface SettingsUpdateResponse {
  config: LLMConfig;
  hasApiKey: boolean;
  message: string;
}

/** Structured prompt parameters following the five-layer framework from SKILL.md */
export interface PromptBuilderParams {
  /** Layer 1: Subject — main graphic object description */
  subject: string;
  /** Layer 1: Subject details — shape, outline, posture, texture, material */
  subjectDetails?: string;
  /** Layer 1: Element interaction — spatial relationships, overlap, layering */
  elementInteraction?: string;
  /** Layer 2: Scene type */
  sceneType?: 'standalone' | 'outdoor' | 'urban' | 'nature' | 'indoor' | 'abstract';
  /** Layer 2: Environment details — decorative elements, textures, auxiliary shapes */
  environmentDetails?: string;
  /** Layer 2: Background treatment */
  backgroundTreatment?: 'solid' | 'gradient' | 'pattern' | 'whitespace' | 'narrative';
  /** Layer 3: Light source type */
  lightSource?: 'natural-warm' | 'natural-cool' | 'studio-soft' | 'studio-dramatic' | 'neon' | 'none-flat';
  /** Layer 3: Light direction */
  lightDirection?: 'front' | 'side-left' | 'side-right' | 'backlight' | 'top' | 'rembrandt';
  /** Layer 3: Color palette — specific hex codes, e.g. "#FF6B35,#2D3436,#00D2FF" */
  colorPalette?: string;
  /** Layer 3: Color temperature */
  colorTemperature?: 'warm' | 'cool' | 'neutral' | 'contrast' | 'analogous';
  /** Layer 4: Composition method */
  composition?: 'centered' | 'rule-of-thirds' | 'golden-ratio' | 'diagonal' | 'radial';
  /** Layer 4: Stroke style */
  strokeStyle?: 'none' | 'thin-1px' | 'medium-2px' | 'thick-3px' | 'varied';
  /** Layer 4: Fill method */
  fillMethod?: 'solid' | 'linear-gradient' | 'radial-gradient' | 'pattern' | 'semi-transparent';
  /** Layer 4: SVG techniques */
  svgTechniques?: string[];
  /** Layer 5: Era style */
  eraStyle?: 'modern' | 'retro' | 'nostalgic' | 'futuristic' | 'classic';
  /** Layer 5: Visual style reference — e.g. Material Design, Swiss Style, Bauhaus */
  styleReference?: string;
  /** Layer 5: Mood / atmosphere */
  mood?: string;
}

/** Request body for prompt enhancement */
export interface EnhancePromptRequest {
  /** User's raw input description (free-text mode) */
  prompt?: string;
  /** Structured parameters from PromptBuilder (guided mode) */
  params?: PromptBuilderParams;
  /** Style preset */
  style?: SVGStyle;
  /** Category hint */
  category?: SVGCategory;
}

/** Response for prompt enhancement */
export interface EnhancePromptResult {
  /** The enhanced/refined prompt */
  enhancedPrompt: string;
  /** Model used for enhancement */
  model: string;
}
