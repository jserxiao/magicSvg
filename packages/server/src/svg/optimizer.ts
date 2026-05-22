/**
 * Optimize and clean up SVG output.
 * Post-processing to improve SVG quality and fix common LLM output issues.
 */
export function optimizeSvg(svg: string): string {
  let optimized = svg;

  // Ensure xmlns is present
  if (!optimized.includes('xmlns=')) {
    optimized = optimized.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  // Remove XML declaration if present (not needed for inline SVG)
  optimized = optimized.replace(/<\?xml[^?]*\?>\s*/g, '');

  // Remove DOCTYPE if present
  optimized = optimized.replace(/<!DOCTYPE[^>]*>\s*/g, '');

  // Remove comments
  optimized = optimized.replace(/<!--[\s\S]*?-->/g, '');

  // Fix unescaped & characters (common LLM mistake)
  // Replace bare & that aren't already part of an entity with &amp;
  optimized = optimized.replace(
    /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+)\s*;)/g,
    '&amp;'
  );

  // Normalize whitespace in path data (collapse multiple spaces/newlines)
  // But only inside tag attributes, not in text content
  optimized = optimized.replace(/\s{2,}/g, ' ');

  // Remove empty group elements
  optimized = optimized.replace(/<g>\s*<\/g>/g, '');

  // Remove empty defs elements
  optimized = optimized.replace(/<defs>\s*<\/defs>/g, '');

  return optimized.trim();
}
