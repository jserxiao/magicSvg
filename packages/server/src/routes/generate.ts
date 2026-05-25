import { Router, type Request, type Response } from 'express';
import type { GenerateRequest, GenerateResult, EnhancePromptRequest, EnhancePromptResult } from '@magicsvg/shared';
import { createAdapter, getLLMConfig } from '../llm/index.js';
import type { ChatMessage } from '../llm/adapter.js';
import { buildSystemPrompt, buildUserPrompt, buildEnhancePrompt, getFewShotExample } from '../prompt/index.js';
import { extractSvg, validateSvg, optimizeSvg } from '../svg/index.js';

const router: Router = Router();

/** POST /api/generate - Non-streaming SVG generation */
router.post('/', async (req: Request, res: Response) => {
  try {
    const request: GenerateRequest = req.body;

    if (!request.prompt?.trim()) {
      res.status(400).json({ error: '请输入图形描述' });
      return;
    }

    const config = getLLMConfig();
    let adapter;
    try {
      adapter = createAdapter(config);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : '配置错误',
      });
      return;
    }

    const systemPrompt = buildSystemPrompt(request);
    const userPrompt = buildUserPrompt(request);

    // Build few-shot messages from the single most relevant example
    const fewShot = getFewShotExample(request.style, request.category);
    const fewShotMessages: ChatMessage[] | undefined = fewShot
      ? [
          { role: 'user', content: fewShot.userPrompt },
          { role: 'assistant', content: fewShot.assistantSvg },
        ]
      : undefined;

    const result = await adapter.generate(systemPrompt, userPrompt, fewShotMessages);

    // Extract, validate, and optimize SVG
    const rawSvg = extractSvg(result.content);
    const validation = validateSvg(rawSvg);
    const svg = optimizeSvg(rawSvg);

    // Re-validate after optimization (optimizer may fix issues)
    const postValidation = validateSvg(svg);

    const response: GenerateResult = {
      svg,
      valid: postValidation.valid,
      errors: postValidation.errors,
      warnings: postValidation.warnings,
      truncated: result.truncated,
      continuationRounds: result.continuationRounds,
      usage: result.usage,
      model: result.model,
      timestamp: Date.now(),
    };

    res.json(response);
  } catch (error) {
    console.error('Generation error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : '生成失败，请重试',
    });
  }
});

/** POST /api/generate/stream - Streaming SVG generation via SSE */
router.post('/stream', async (req: Request, res: Response) => {
  try {
    const request: GenerateRequest = req.body;

    if (!request.prompt?.trim()) {
      res.status(400).json({ error: '请输入图形描述' });
      return;
    }

    const config = getLLMConfig();

    // Check adapter creation before setting SSE headers
    // so that errors can be returned as normal JSON
    let adapter;
    try {
      adapter = createAdapter(config);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : '配置错误',
      });
      return;
    }

    // Set up SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    // Flush headers immediately so client knows SSE has started
    res.flushHeaders();

    const systemPrompt = buildSystemPrompt(request);
    const userPrompt = buildUserPrompt(request);

    // Build few-shot messages from the single most relevant example
    const fewShot = getFewShotExample(request.style, request.category);
    const fewShotMessages: ChatMessage[] | undefined = fewShot
      ? [
          { role: 'user', content: fewShot.userPrompt },
          { role: 'assistant', content: fewShot.assistantSvg },
        ]
      : undefined;

    const result = await adapter.generateStream(
      systemPrompt,
      userPrompt,
      (event) => {
        if (event.type === 'delta' && event.content) {
          res.write(`data: ${JSON.stringify({ type: 'delta', content: event.content })}\n\n`);
        }
      },
      fewShotMessages
    );

    // Extract, validate, and optimize the complete SVG
    const rawSvg = extractSvg(result.content);
    const validation = validateSvg(rawSvg);
    const svg = optimizeSvg(rawSvg);

    // Re-validate after optimization (optimizer may fix issues)
    const postValidation = validateSvg(svg);

    // Send the final result
    const finalResult: GenerateResult = {
      svg,
      valid: postValidation.valid,
      errors: postValidation.errors,
      warnings: postValidation.warnings,
      truncated: result.truncated,
      continuationRounds: result.continuationRounds,
      usage: result.usage,
      model: result.model,
      timestamp: Date.now(),
    };

    res.write(`data: ${JSON.stringify({ type: 'done', result: finalResult })}\n\n`);
    res.end();
  } catch (error) {
    console.error('Streaming generation error:', error);
    const message = error instanceof Error ? error.message : '生成失败，请重试';

    // If SSE headers already sent, send error as SSE event
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ type: 'error', error: message })}\n\n`);
      res.end();
    } else {
      // Otherwise return as normal JSON error
      res.status(500).json({ error: message });
    }
  }
});

/** POST /api/generate/enhance - Enhance user prompt into a detailed SVG description */
router.post('/enhance', async (req: Request, res: Response) => {
  try {
    const request: EnhancePromptRequest = req.body;

    if (!request.prompt?.trim() && !request.params?.subject?.trim()) {
      res.status(400).json({ error: '请输入图形描述或使用智能构建' });
      return;
    }

    const config = getLLMConfig();
    let adapter;
    try {
      adapter = createAdapter(config);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : '配置错误',
      });
      return;
    }

    const enhancePrompt = buildEnhancePrompt(request);
    const result = await adapter.generate(enhancePrompt.systemPrompt, enhancePrompt.userPrompt);

    const response: EnhancePromptResult = {
      enhancedPrompt: result.content.trim(),
      model: result.model,
    };

    res.json(response);
  } catch (error) {
    console.error('Enhance prompt error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : '提示词优化失败，请重试',
    });
  }
});

export default router;
