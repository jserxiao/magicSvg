/**
 * Extract SVG code from LLM response.
 * LLMs may wrap SVG in markdown code fences, add explanations, etc.
 * Also handles truncated SVG (e.g., from reasoning models hitting token limits)
 * by automatically closing unclosed tags.
 */
export function extractSvg(raw: string): string {
  let svg = raw.trim();

  if (!svg) return '';

  // Remove markdown code fences (```svg ... ``` or ``` ... ```)
  // Handle both single-line and multi-line fences
  svg = svg.replace(/^```(?:svg|xml|html)?\s*\n?/i, '');
  svg = svg.replace(/\n?```\s*$/i, '');

  // If the response contains multiple code blocks, extract the first one with SVG
  const codeBlockMatch = svg.match(/```(?:svg|xml|html)?\s*\n([\s\S]*?)\n```/i);
  if (codeBlockMatch) {
    svg = codeBlockMatch[1].trim();
  }

  // Try to find <svg>...</svg> within the text
  // Use a greedy match to capture the entire SVG including nested elements
  const svgMatch = svg.match(/<svg[\s\S]*<\/svg>/i);
  if (svgMatch) {
    svg = svgMatch[0];
  } else {
    // Some LLMs might output SVG with self-closing syntax or slight variations
    // Try matching <svg...>...</svg> with possible whitespace issues
    const looseMatch = svg.match(/<svg[^>]*>[\s\S]*<\/svg\s*>/i);
    if (looseMatch) {
      svg = looseMatch[0];
    } else {
      // SVG might be truncated (common with reasoning models hitting token limits)
      // Try to find an opening <svg> tag even without a closing </svg>
      const truncatedMatch = svg.match(/<svg[\s\S]*/i);
      if (truncatedMatch) {
        svg = repairTruncatedSvg(truncatedMatch[0]);
      }
    }
  }

  return svg.trim();
}

/**
 * Attempt to repair a truncated SVG by closing all unclosed tags.
 * This handles the common case where a reasoning model (e.g., deepseek-v4-flash)
 * runs out of tokens before finishing the SVG output.
 */
function repairTruncatedSvg(svg: string): string {
  // Step 1: Remove any trailing incomplete tag
  // (e.g., "<rect x=" that was cut off mid-attribute)
  let cleaned = svg.replace(/<([a-zA-Z][a-zA-Z0-9]*)\s[^>]*$/, '');

  // Step 2: Parse tags and build a stack to find unclosed ones
  // Self-closing tags in SVG: circle, ellipse, line, path, polygon, polyline, rect, stop, use, image, etc.
  // These typically end with /> or are void elements that browsers accept without closing.

  // Known SVG self-closing (void) elements
  const voidElements = new Set([
    'circle', 'ellipse', 'line', 'path', 'polygon', 'polyline',
    'rect', 'stop', 'use', 'image', 'mpath', 'set', 'animate',
    'animateTransform', 'animateMotion', 'discard',
  ]);

  // Find all opening tags
  const openTagRegex = /<([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g;
  const closeTagRegex = /<\/([a-zA-Z][a-zA-Z0-9]*)\s*>/g;

  interface TagEntry {
    tag: string;
    selfClosing: boolean;
  }

  const tagStack: TagEntry[] = [];
  let match: RegExpExecArray | null;

  while ((match = openTagRegex.exec(cleaned)) !== null) {
    const tagName = match[1];
    const fullTag = match[0];

    // Skip if this is actually a closing tag (shouldn't match, but be safe)
    if (fullTag.startsWith('</')) continue;

    // Determine if this tag is self-closing
    const isSelfClosing = fullTag.endsWith('/>') || voidElements.has(tagName.toLowerCase());

    if (isSelfClosing) {
      // Self-closing / void element — don't push to stack
      // But only if it truly ends with />, or is a known void element
      // For void elements without />, they're still self-closing in SVG
      if (!fullTag.endsWith('/>') && voidElements.has(tagName.toLowerCase())) {
        // Void element without explicit /> — still self-closing, skip
      }
      continue;
    }

    tagStack.push({ tag: tagName, selfClosing: false });
  }

  // Remove closed tags from the stack
  closeTagRegex.lastIndex = 0;
  while ((match = closeTagRegex.exec(cleaned)) !== null) {
    const tagName = match[1];
    // Find and remove the last matching open tag from the stack
    for (let i = tagStack.length - 1; i >= 0; i--) {
      if (tagStack[i].tag === tagName) {
        tagStack.splice(i, 1);
        break;
      }
    }
  }

  // Step 3: Close remaining unclosed tags in reverse order (innermost first)
  let repaired = cleaned;
  for (let i = tagStack.length - 1; i >= 0; i--) {
    repaired += `\n</${tagStack[i].tag}>`;
  }

  return repaired;
}
