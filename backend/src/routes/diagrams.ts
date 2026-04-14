import { Router } from 'express';
import { StorageService } from '../services/storage.js';
import { config } from '../config.js';

export const diagramsRouter = Router();
const storage = new StorageService(config.storage.diagramsDir);

// GET /api/diagrams — list all
diagramsRouter.get('/', async (_req, res) => {
  try {
    const files = await storage.list('.drawio');
    res.json(files.map(f => ({
      id: f.name.replace('.drawio', ''),
      name: f.name.replace('.drawio', ''),
      updatedAt: f.updatedAt,
    })));
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// GET /api/diagrams/:id — get XML
diagramsRouter.get('/:id', async (req, res) => {
  try {
    const xml = await storage.read(`${req.params.id}.drawio`);
    res.json({ id: req.params.id, xml });
  } catch {
    res.status(404).json({ error: 'Diagram not found' });
  }
});

// POST /api/diagrams — save
diagramsRouter.post('/', async (req, res) => {
  const { id, xml } = req.body as { id: string; xml: string };
  if (!id || !xml) return res.status(400).json({ error: 'id and xml required' });
  await storage.write(`${id}.drawio`, xml);
  res.json({ id, saved: true });
});

// DELETE /api/diagrams/:id
diagramsRouter.delete('/:id', async (req, res) => {
  try {
    await storage.delete(`${req.params.id}.drawio`);
    res.json({ deleted: true });
  } catch {
    res.status(404).json({ error: 'Diagram not found' });
  }
});
