import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { diagramsRouter } from './routes/diagrams.js';
import { templatesRouter } from './routes/templates.js';
import { themesRouter } from './routes/themes.js';
import { aiRouter } from './routes/ai.js';
import { exportRouter } from './routes/export.js';
import { copilotRouter } from './routes/copilot.js';

const app = express();

app.use(cors({ origin: config.frontendUrl }));
app.use(express.json({ limit: '10mb' })); // large for base64 images

app.use('/api/diagrams', diagramsRouter);
app.use('/api/templates', templatesRouter);
app.use('/api/themes', themesRouter);
app.use('/api/ai', aiRouter);
app.use('/api/export', exportRouter);
app.use('/copilot', copilotRouter);

app.listen(config.port, () => {
  console.log(`ArchitectAI backend running on http://localhost:${config.port}`);
});
