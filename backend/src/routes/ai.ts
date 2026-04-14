import { Router } from 'express';
import { AiService } from '../services/ai.service.js';
import { config } from '../config.js';
import type { GenerateRequest, ChatRequest, ImageRequest } from '../types.js';

export const aiRouter = Router();
const ai = new AiService(config.storage.themesDir);

// POST /api/ai/confirm — detect diagram type, return summary for user approval
aiRouter.post('/confirm', async (req, res) => {
  try {
    const { prompt } = req.body as { prompt: string };
    if (!prompt) return res.status(400).json({ error: 'prompt required' });
    const result = await ai.confirm(prompt);
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// POST /api/ai/generate — generate draw.io XML after user confirms
aiRouter.post('/generate', async (req, res) => {
  try {
    const request = req.body as GenerateRequest;
    const xml = await ai.generate(request);
    res.json({ xml });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// POST /api/ai/chat — refine existing diagram
aiRouter.post('/chat', async (req, res) => {
  try {
    const request = req.body as ChatRequest;
    const xml = await ai.chat(request);
    res.json({ xml });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// POST /api/ai/image — convert image to draw.io XML
aiRouter.post('/image', async (req, res) => {
  try {
    const request = req.body as ImageRequest;
    if (!request.imageBase64 || !request.mimeType) {
      return res.status(400).json({ error: 'imageBase64 and mimeType required' });
    }
    // Run metadata extraction and XML conversion in parallel — both use the image directly
    const [confirmResult, xml] = await Promise.all([
      ai.analyzeImageMetadata(request.imageBase64, request.mimeType),
      ai.imageToXml(request),
    ]);
    res.json({ xml, confirmResult });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});
