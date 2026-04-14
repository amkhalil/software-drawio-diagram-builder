// NOTE: This is a temporary placeholder. Task 2 will replace this file entirely
// with the full Express app wired to config.ts and all route modules.
import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => {
  console.log(`ArchitectAI backend running on http://localhost:${port}`);
});
