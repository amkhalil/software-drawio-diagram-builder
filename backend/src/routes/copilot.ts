import { Router, type Request, type Response } from 'express';
import { createHmac, timingSafeEqual } from 'crypto';
import { AiService } from '../services/ai.service.js';
import { config } from '../config.js';

export const copilotRouter = Router();
const ai = new AiService(config.storage.themesDir);

/**
 * Webhook signature verification middleware.
 * Skipped in local dev if COPILOT_WEBHOOK_SECRET is not set.
 */
copilotRouter.use((req, res, next) => {
  const sig = req.headers['x-hub-signature-256'] as string | undefined;
  const secret = process.env.COPILOT_WEBHOOK_SECRET;
  if (!secret || !sig) return next(); // skip in local dev
  const expected = 'sha256=' + createHmac('sha256', secret)
    .update(JSON.stringify(req.body))
    .digest('hex');
  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
      return res.status(401).json({ error: 'Invalid signature' });
    }
  } catch {
    return res.status(401).json({ error: 'Invalid signature' });
  }
  next();
});

/**
 * GitHub Copilot Extension webhook.
 * GitHub sends a POST with the conversation messages.
 * We respond with a stream of server-sent events (SSE).
 *
 * Invoked as @architectai in any Copilot Chat panel.
 * Docs: https://docs.github.com/en/copilot/building-copilot-extensions/building-a-copilot-agent-for-your-copilot-extension
 */
copilotRouter.post('/webhook', async (req: Request, res: Response) => {
  const messages: Array<{ role: string; content: string }> = req.body.messages ?? [];
  const lastUser = [...messages].reverse().find(m => m.role === 'user');
  if (!lastUser) {
    return res.status(400).json({ error: 'No user message found' });
  }

  const userPrompt = lastUser.content;

  // Set up SSE response
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const send = (data: string) =>
    res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: data } }] })}\n\n`);
  const done = () => { res.write('data: [DONE]\n\n'); res.end(); };

  try {
    // Step 1: Confirm (cheap model)
    send('Analysing your request…\n\n');
    const confirmed = await ai.confirm(userPrompt);

    // Step 2: Play back confirmation
    send(`**I understood this as:**\n`);
    send(`- **Type:** ${confirmed.diagramType.replace(/-/g, ' ')}\n`);
    send(`- **Cloud:** ${confirmed.cloudPlatform}\n`);
    confirmed.summary.forEach(s => send(`- ${s}\n`));
    send(`\nGenerating draw.io XML…\n\n`);

    // Step 3: Generate (large model)
    const xml = await ai.generate({ confirmed });

    // Step 4: Return the XML as a fenced code block
    send('✓ **Here is your draw.io diagram:**\n\n');
    send('```xml\n');
    send(xml);
    send('\n```\n\n');
    send('**To use:** Save the XML above as `diagram.drawio` and open it in draw.io desktop or [diagrams.net](https://app.diagrams.net).\n\n');
    send('**To refine:** Describe any changes and I\'ll update the XML.\n');

    done();
  } catch (e) {
    send(`\n**Error:** ${String(e)}\n`);
    done();
  }
});
