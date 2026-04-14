import { Router } from 'express';
import { StorageService } from '../services/storage.js';
import { config } from '../config.js';
import type { Theme } from '../types.js';

export const themesRouter = Router();
const storage = new StorageService(config.storage.themesDir);

themesRouter.get('/', async (_req, res) => {
  const files = await storage.list('.theme.json');
  const themes = await Promise.all(files.map(async f => JSON.parse(await storage.read(f.name))));
  res.json(themes);
});

themesRouter.post('/', async (req, res) => {
  const theme = req.body as Theme;
  if (!theme.name) return res.status(400).json({ error: 'name required' });
  await storage.write(`${theme.name.toLowerCase().replace(/\s+/g, '-')}.theme.json`, JSON.stringify(theme, null, 2));
  res.json({ saved: true });
});

themesRouter.delete('/:name', async (req, res) => {
  if (req.params.name === 'default') return res.status(400).json({ error: 'Cannot delete default theme' });
  try {
    await storage.delete(`${req.params.name}.theme.json`);
    res.json({ deleted: true });
  } catch {
    res.status(404).json({ error: 'Theme not found' });
  }
});
