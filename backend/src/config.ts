import { config as dotenvLoad } from 'dotenv';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
dotenvLoad({ path: resolve(__dirname, '../../.env') });

function require(name: string): string {
  const val = process.env[name];
  if (!val) throw new Error(`Missing required env var: ${name}`);
  return val;
}

export const config = {
  port: Number(process.env.PORT ?? 3001),
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  azure: {
    endpoint: require('AZURE_OPENAI_ENDPOINT'),
    apiKey: require('AZURE_OPENAI_API_KEY'),
    apiVersion: process.env.AZURE_OPENAI_API_VERSION ?? '2024-02-15-preview',
    deploymentLarge: require('AZURE_OPENAI_DEPLOYMENT_LARGE'),
    deploymentSmall: require('AZURE_OPENAI_DEPLOYMENT_SMALL'),
  },
  storage: {
    provider: process.env.STORAGE_PROVIDER ?? 'local',
    diagramsDir: process.env.DIAGRAMS_DIR ?? '../diagrams',
    templatesDir: process.env.TEMPLATES_DIR ?? '../templates',
    themesDir: process.env.THEMES_DIR ?? '../themes',
  },
};
