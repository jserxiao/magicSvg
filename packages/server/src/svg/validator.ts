export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validate an SVG string for basic correctness.
 * Uses structural/regex-based checks with careful handling of LLM output quirks.
 */
export function validateSvg(svg: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check: starts with <svg
  if (!svg.trimStart().startsWith('<svg')) {
    errors.push('SVG does not start with <svg tag');
  }

  // Check: ends with </svg>
  if (!svg.trimEnd().endsWith('</svg>')) {
    errors.push('SVG does not end with </svg> tag');
  }

  // Check: has xmlns attribute
  if (!svg.includes('xmlns')) {
    warnings.push('Missing xmlns attribute — SVG may not render correctly standalone');
  }

  // Check: has viewBox
  if (!svg.includes('viewBox')) {
    warnings.push('Missing viewBox attribute — SVG may not scale correctly');
  }

  // Check: basic tag balance
  // Only count truly non-self-closing open tags (tags that end with > not />)
  const allTags = svg.match(/<[a-zA-Z][a-zA-Z0-9]*(?:\s[^>]*)?\/?>/g) || [];
  const closeTags = svg.match(/<\/[a-zA-Z][a-zA-Z0-9]*\s*>/g) || [];

  let openCount = 0;
  let selfClosingCount = 0;
  for (const tag of allTags) {
    // Self-closing: ends with />
    if (/\/\s*>$/.test(tag)) {
      selfClosingCount++;
    } else {
      openCount++;
    }
  }
  const closeCount = closeTags.length;

  // SVG has many self-closing elements, so allow generous tolerance
  if (openCount > closeCount + 3) {
    warnings.push('Possible unclosed tags detected — SVG may have structural issues');
  }

  // Check: unescaped & that are not valid XML entities
  // Match & that are NOT followed by a known entity name + semicolon
  // But exclude & inside URLs/query strings (common in href attributes)
  // Strategy: check for bare & that don't start a valid entity reference
  const bareAmpersands = svg.match(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+)\s*;)/g);
  if (bareAmpersands) {
    // Filter out false positives: & in attribute values inside quotes is technically
    // invalid XML but common in LLM output. Only warn, don't error.
    warnings.push(
      `Found ${bareAmpersands.length} unescaped '&' character(s) — these should be &amp; in valid XML`
    );
  }

  // Check: reasonable size
  if (svg.length < 20) {
    errors.push('SVG is too short to be valid');
  }

  if (svg.length > 500000) {
    warnings.push('SVG is very large — may impact performance');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}
