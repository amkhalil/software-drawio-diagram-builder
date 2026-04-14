import { Router } from 'express';
import { StorageService } from '../services/storage.js';
import { config } from '../config.js';
import type { Template } from '../types.js';

export const templatesRouter = Router();
const storage = new StorageService(config.storage.templatesDir);

templatesRouter.get('/', async (_req, res) => {
  const files = await storage.list('.template.json');
  const templates = await Promise.all(
    files.map(async f => {
      const raw = await storage.read(f.name);
      return JSON.parse(raw) as Template;
    })
  );
  res.json(templates);
});

templatesRouter.get('/:id', async (req, res) => {
  try {
    const raw = await storage.read(`${req.params.id}.template.json`);
    res.json(JSON.parse(raw));
  } catch {
    res.status(404).json({ error: 'Template not found' });
  }
});

templatesRouter.post('/', async (req, res) => {
  const template = req.body as Template;
  if (!template.id || !template.name) return res.status(400).json({ error: 'id and name required' });
  const filename = `${template.builtIn ? '' : 'user-'}${template.id}.template.json`;
  await storage.write(filename, JSON.stringify(template, null, 2));
  res.json({ saved: true });
});

templatesRouter.delete('/:id', async (req, res) => {
  try {
    await storage.delete(`user-${req.params.id}.template.json`);
    res.json({ deleted: true });
  } catch {
    res.status(404).json({ error: 'Template not found or is built-in (cannot delete built-ins)' });
  }
});
