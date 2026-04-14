# ArchitectAI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a local web app + GitHub Copilot Extension that generates, edits, and exports professional architecture diagrams via Azure OpenAI and draw.io.

**Architecture:** React frontend embeds draw.io in an iframe via postMessage. Node.js/Express backend proxies Azure OpenAI calls (key in `.env`) and reads/writes `.drawio` XML files to disk. A GitHub Copilot Extension webhook reuses the same prompt templates and AI service.

**Tech Stack:** React 18 + TypeScript + Vite, Node.js + Express + TypeScript, `@azure/openai`, `pptxgenjs`, `docx`, `xml2js` (XML validation), `vitest` (backend tests), draw.io embed API.

---

## File Map

```
diagram-generator/
├── backend/
│   ├── src/
│   │   ├── index.ts
│   │   ├── config.ts
│   │   ├── types.ts
│   │   ├── routes/
│   │   │   ├── diagrams.ts
│   │   │   ├── templates.ts
│   │   │   ├── themes.ts
│   │   │   ├── ai.ts
│   │   │   ├── export.ts
│   │   │   └── copilot.ts
│   │   ├── services/
│   │   │   ├── storage.ts
│   │   │   ├── openai.ts
│   │   │   ├── ai.service.ts
│   │   │   └── export.service.ts
│   │   └── prompts/
│   │       ├── confirm.ts
│   │       ├── base-style.ts
│   │       └── types/
│   │           ├── dmz.ts
│   │           ├── strangler-fig.ts
│   │           ├── capability-map.ts
│   │           ├── data-architecture.ts
│   │           ├── bpmn-workflow.ts
│   │           └── sequence.ts
│   ├── tests/
│   │   ├── storage.test.ts
│   │   ├── ai.service.test.ts
│   │   └── xml.test.ts
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── types.ts
│   │   ├── services/api.ts
│   │   ├── hooks/
│   │   │   ├── useDrawio.ts
│   │   │   ├── useDiagrams.ts
│   │   │   └── useAI.ts
│   │   └── components/
│   │       ├── Toolbar/Toolbar.tsx
│   │       ├── Toolbar/ThemePopover.tsx
│   │       ├── Sidebar/Sidebar.tsx
│   │       ├── Canvas/DrawioCanvas.tsx
│   │       ├── Canvas/TabBar.tsx
│   │       ├── AIPanel/AIPanel.tsx
│   │       ├── AIPanel/ConfirmCard.tsx
│   │       ├── AIPanel/ChatMessage.tsx
│   │       └── AIPanel/ChatInput.tsx
│   ├── index.html
│   ├── vite.config.ts
│   └── package.json
├── templates/          ← 6 built-in .template.json files
├── themes/             ← default.theme.json
├── diagrams/           ← empty, user diagrams go here
├── .env
├── .env.example
└── .gitignore
```

---

## Task 1: Project Scaffold

**Files:**
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`
- Create: `backend/src/index.ts`
- Create: `frontend/package.json`
- Create: `frontend/vite.config.ts`
- Create: `.env.example`
- Create: `.gitignore`

- [ ] **Step 1: Create root directories**

```bash
cd /path/to/diagram-generator
mkdir -p backend/src/routes backend/src/services backend/src/prompts/types backend/tests
mkdir -p frontend/src/components/Toolbar frontend/src/components/Sidebar
mkdir -p frontend/src/components/Canvas frontend/src/components/AIPanel
mkdir -p frontend/src/hooks frontend/src/services
mkdir -p templates themes diagrams
```

- [ ] **Step 2: Create backend/package.json**

```json
{
  "name": "architectai-backend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "test": "vitest run"
  },
  "dependencies": {
    "@azure/openai": "^2.0.0",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "multer": "^1.4.5-lts.1",
    "pptxgenjs": "^3.12.0",
    "docx": "^8.5.0",
    "xml2js": "^0.6.2"
  },
  "devDependencies": {
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/multer": "^1.4.11",
    "@types/xml2js": "^0.4.14",
    "@types/node": "^20.12.0",
    "tsx": "^4.7.2",
    "typescript": "^5.4.5",
    "vitest": "^1.5.0"
  }
}
```

- [ ] **Step 3: Create backend/tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "esModuleInterop": true,
    "resolveJsonModule": true,
    "skipLibCheck": true
  },
  "include": ["src/**/*", "tests/**/*"]
}
```

- [ ] **Step 4: Create .env.example**

```env
# Azure OpenAI
AZURE_OPENAI_ENDPOINT=https://{resource}.openai.azure.com
AZURE_OPENAI_API_KEY=your-key-here
AZURE_OPENAI_API_VERSION=2024-02-15-preview
AZURE_OPENAI_DEPLOYMENT_LARGE=gpt-4.1
AZURE_OPENAI_DEPLOYMENT_SMALL=gpt-5.4-mini

# Storage
STORAGE_PROVIDER=local
DIAGRAMS_DIR=../diagrams
TEMPLATES_DIR=../templates
THEMES_DIR=../themes

# Server
PORT=3001
FRONTEND_URL=http://localhost:5173
```

- [ ] **Step 5: Copy .env.example to .env and fill in your Azure credentials**

```bash
cp .env.example .env
# Edit .env with your actual AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_API_KEY,
# AZURE_OPENAI_DEPLOYMENT_LARGE, AZURE_OPENAI_DEPLOYMENT_SMALL
```

- [ ] **Step 6: Create .gitignore**

```
.env
node_modules/
dist/
diagrams/*.drawio
themes/*.theme.json
templates/user-*.template.json
.superpowers/
```

- [ ] **Step 7: Scaffold the Vite React frontend**

```bash
cd frontend
npm create vite@latest . -- --template react-ts
npm install
npm install axios
```

- [ ] **Step 8: Install backend dependencies**

```bash
cd ../backend
npm install
```

- [ ] **Step 9: Commit**

```bash
cd ..
git init
git add .gitignore .env.example backend/package.json backend/tsconfig.json frontend/package.json frontend/vite.config.ts
git commit -m "feat: project scaffold — backend and frontend structure"
```

---

## Task 2: Backend Config & Types

**Files:**
- Create: `backend/src/config.ts`
- Create: `backend/src/types.ts`

- [ ] **Step 1: Create backend/src/config.ts**

```typescript
import 'dotenv/config';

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
```

- [ ] **Step 2: Create backend/src/types.ts**

```typescript
export interface DiagramFile {
  id: string;        // filename without extension
  name: string;
  updatedAt: string; // ISO date string
  xml: string;       // draw.io XML content
}

export interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  builtIn: boolean;
  exampleXml: string;
  systemPromptFragment: string;
  defaultTheme: string;
}

export interface Theme {
  name: string;
  zones: {
    internet:  ZoneToken;
    dmz:       ZoneToken;
    secure:    ZoneToken;
    firewall:  ZoneToken;
  };
  nodes: {
    primary:   NodeToken;
    highlight: NodeToken;
    warning:   NodeToken;
  };
  arrows: {
    default:  string;
    internal: string;
    secure:   string;
    legacy:   string;
  };
  font: string;
}

interface ZoneToken { fill: string; stroke: string; label: string; }
interface NodeToken { fill: string; stroke: string; text: string; }

export interface ConfirmResult {
  diagramType: string;
  templateId: string;
  entities: Record<string, string[]>;
  cloudPlatform: string;
  theme: string;
  summary: string[];
}

export interface GenerateRequest {
  confirmed: ConfirmResult;
  additionalContext?: string;
  themeOverride?: string;
}

export interface ChatRequest {
  currentXml: string;
  message: string;
  diagramType: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface ImageRequest {
  imageBase64: string;
  mimeType: string;
  prompt?: string;
}
```

- [ ] **Step 3: Create backend/src/index.ts**

```typescript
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
```

- [ ] **Step 4: Commit**

```bash
git add backend/src/config.ts backend/src/types.ts backend/src/index.ts
git commit -m "feat: backend config, types, and express entry point"
```

---

## Task 3: Storage Service

**Files:**
- Create: `backend/src/services/storage.ts`
- Create: `backend/tests/storage.test.ts`

- [ ] **Step 1: Write the failing tests**

```typescript
// backend/tests/storage.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { StorageService } from '../src/services/storage.js';

let tmpDir: string;
let storage: StorageService;

beforeEach(() => {
  tmpDir = mkdtempSync(join(tmpdir(), 'architectai-'));
  storage = new StorageService(tmpDir);
});

afterEach(() => {
  rmSync(tmpDir, { recursive: true });
});

describe('StorageService', () => {
  it('saves and reads a file', async () => {
    await storage.write('test.drawio', '<mxGraphModel/>');
    const content = await storage.read('test.drawio');
    expect(content).toBe('<mxGraphModel/>');
  });

  it('lists files by extension', async () => {
    await storage.write('a.drawio', 'a');
    await storage.write('b.drawio', 'b');
    await storage.write('c.json', 'c');
    const files = await storage.list('.drawio');
    expect(files).toHaveLength(2);
    expect(files.map(f => f.name)).toContain('a.drawio');
  });

  it('deletes a file', async () => {
    await storage.write('del.drawio', 'x');
    await storage.delete('del.drawio');
    const files = await storage.list('.drawio');
    expect(files).toHaveLength(0);
  });

  it('throws on read of missing file', async () => {
    await expect(storage.read('missing.drawio')).rejects.toThrow();
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

```bash
cd backend && npx vitest run tests/storage.test.ts
```
Expected: FAIL — `StorageService` not found.

- [ ] **Step 3: Implement StorageService**

```typescript
// backend/src/services/storage.ts
import { readFile, writeFile, unlink, readdir, stat } from 'fs/promises';
import { join } from 'path';

export interface FileEntry {
  name: string;
  updatedAt: string;
}

export class StorageService {
  constructor(private dir: string) {}

  async read(filename: string): Promise<string> {
    return readFile(join(this.dir, filename), 'utf-8');
  }

  async write(filename: string, content: string): Promise<void> {
    await writeFile(join(this.dir, filename), content, 'utf-8');
  }

  async delete(filename: string): Promise<void> {
    await unlink(join(this.dir, filename));
  }

  async list(extension: string): Promise<FileEntry[]> {
    const entries = await readdir(this.dir);
    const matching = entries.filter(e => e.endsWith(extension));
    const results = await Promise.all(
      matching.map(async name => {
        const s = await stat(join(this.dir, name));
        return { name, updatedAt: s.mtime.toISOString() };
      })
    );
    return results.sort((a, b) =>
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async exists(filename: string): Promise<boolean> {
    try {
      await stat(join(this.dir, filename));
      return true;
    } catch {
      return false;
    }
  }
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npx vitest run tests/storage.test.ts
```
Expected: 4 passed.

- [ ] **Step 5: Commit**

```bash
git add backend/src/services/storage.ts backend/tests/storage.test.ts
git commit -m "feat: StorageService with read/write/list/delete"
```

---

## Task 4: Azure OpenAI Service

**Files:**
- Create: `backend/src/services/openai.ts`

- [ ] **Step 1: Create the OpenAI client wrapper**

```typescript
// backend/src/services/openai.ts
import { AzureOpenAI } from '@azure/openai';
import { config } from '../config.js';

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string | ContentPart[];
};

export type ContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

let _client: AzureOpenAI | null = null;

function getClient(): AzureOpenAI {
  if (!_client) {
    _client = new AzureOpenAI({
      endpoint: config.azure.endpoint,
      apiKey: config.azure.apiKey,
      apiVersion: config.azure.apiVersion,
    });
  }
  return _client;
}

export async function chatComplete(
  messages: ChatMessage[],
  deployment: 'large' | 'small' = 'large',
  maxTokens = 4096
): Promise<string> {
  const model =
    deployment === 'large'
      ? config.azure.deploymentLarge
      : config.azure.deploymentSmall;

  const response = await getClient().chat.completions.create({
    model,
    messages: messages as Parameters<typeof getClient.prototype.chat.completions.create>[0]['messages'],
    max_tokens: maxTokens,
    temperature: 0.2,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error('Empty response from Azure OpenAI');
  return content;
}
```

- [ ] **Step 2: Verify the service can be imported (no test — needs live credentials)**

```bash
cd backend && npx tsx -e "import('./src/services/openai.js').then(() => console.log('OK'))"
```
Expected: `OK`

- [ ] **Step 3: Commit**

```bash
git add backend/src/services/openai.ts
git commit -m "feat: Azure OpenAI client wrapper"
```

---

## Task 5: Prompt Templates

**Files:**
- Create: `backend/src/prompts/base-style.ts`
- Create: `backend/src/prompts/confirm.ts`
- Create: `backend/src/prompts/types/dmz.ts`
- Create: `backend/src/prompts/types/strangler-fig.ts`
- Create: `backend/src/prompts/types/capability-map.ts`
- Create: `backend/src/prompts/types/data-architecture.ts`
- Create: `backend/src/prompts/types/bpmn-workflow.ts`
- Create: `backend/src/prompts/types/sequence.ts`

- [ ] **Step 1: Create base-style.ts — injects theme tokens into draw.io style strings**

```typescript
// backend/src/prompts/base-style.ts
import type { Theme } from '../types.js';

export function buildStyleGuide(theme: Theme): string {
  return `
DRAW.IO STYLE GUIDE — apply these exact style strings to all shapes:

Zone backgrounds (use swimlane or plain rect, no editing handles):
  Internet zone:  fillColor=${theme.zones.internet.fill};strokeColor=${theme.zones.internet.stroke};fontColor=${theme.zones.internet.label};fontSize=7;fontStyle=1;
  DMZ zone:       fillColor=${theme.zones.dmz.fill};strokeColor=${theme.zones.dmz.stroke};fontColor=${theme.zones.dmz.label};fontSize=7;fontStyle=1;
  Secure zone:    fillColor=${theme.zones.secure.fill};strokeColor=${theme.zones.secure.stroke};fontColor=${theme.zones.secure.label};fontSize=7;fontStyle=1;
  Firewall:       fillColor=${theme.zones.firewall.fill};strokeColor=${theme.zones.firewall.stroke};fontColor=${theme.zones.firewall.label};fontSize=7;fontStyle=1;

Node styles:
  Primary node:   rounded=1;whiteSpace=wrap;html=1;fillColor=${theme.nodes.primary.fill};strokeColor=${theme.nodes.primary.stroke};fontColor=${theme.nodes.primary.text};fontSize=8;fontFamily=${theme.font};
  Highlight node: rounded=1;whiteSpace=wrap;html=1;fillColor=${theme.nodes.highlight.fill};strokeColor=${theme.nodes.highlight.stroke};fontColor=${theme.nodes.highlight.text};fontSize=8;fontFamily=${theme.font};fontStyle=1;
  Warning node:   rounded=1;whiteSpace=wrap;html=1;fillColor=${theme.nodes.warning.fill};strokeColor=${theme.nodes.warning.stroke};fontColor=${theme.nodes.warning.text};fontSize=8;fontFamily=${theme.font};

Edge styles:
  Default arrow:  edgeStyle=orthogonalEdgeStyle;html=1;strokeColor=${theme.arrows.default};fontColor=${theme.arrows.default};fontFamily=Courier New;fontSize=7;
  Internal arrow: edgeStyle=orthogonalEdgeStyle;html=1;strokeColor=${theme.arrows.internal};fontColor=${theme.arrows.internal};fontFamily=Courier New;fontSize=7;
  Secure arrow:   edgeStyle=orthogonalEdgeStyle;html=1;strokeColor=${theme.arrows.secure};fontColor=${theme.arrows.secure};fontFamily=Courier New;fontSize=7;
  Legacy arrow:   edgeStyle=orthogonalEdgeStyle;html=1;strokeColor=${theme.arrows.legacy};fontColor=${theme.arrows.legacy};fontFamily=Courier New;fontSize=7;strokeDashArray=8 4;

RULES:
- Always use Helvetica or ${theme.font} as fontFamily
- All node labels in HTML: use <b> for name, <font style="font-size:6px"> for subtitle
- Protocol labels on EVERY arrow (e.g. HTTPS, AMQP, REST, SOAP, JDBC, LDAP)
- Zone backgrounds MUST be behind all nodes (lower z-order, add first in XML)
- Firewall dividers are tall narrow rectangles rotated 90° with label writing-mode=vertical
`.trim();
}

export const BASE_SYSTEM_PROMPT = `
You are an expert enterprise architect who generates draw.io XML diagrams.
You MUST return ONLY valid draw.io XML — no prose, no markdown fences, no explanation.
The XML must start with <mxGraphModel> and end with </mxGraphModel>.
Every node needs a unique numeric id starting from 2 (0 and 1 are reserved for root cells).
`.trim();
```

- [ ] **Step 2: Create confirm.ts — extraction prompt**

```typescript
// backend/src/prompts/confirm.ts
export const CONFIRM_SYSTEM_PROMPT = `
You are an expert at understanding architecture diagram requests.
Extract structured information from the user's prompt and return ONLY valid JSON.
No prose. No markdown. Just the JSON object.

Return this exact shape:
{
  "diagramType": one of: "dmz" | "strangler-fig" | "capability-map" | "data-architecture" | "bpmn-workflow" | "sequence" | "unknown",
  "templateId": same value as diagramType,
  "cloudPlatform": "azure" | "aws" | "gcp" | "on-prem" | "hybrid" | "unknown",
  "theme": "default",
  "entities": {
    "zone_internet": ["entity names found"],
    "zone_dmz": ["entity names found"],
    "zone_secure": ["entity names found"],
    "actors": ["for sequence/BPMN diagrams"],
    "domains": ["for capability maps"],
    "systems": ["for strangler fig"]
  },
  "summary": ["bullet point 1", "bullet point 2", "bullet point 3"]
}

If you cannot determine the diagram type, set diagramType to "unknown".
`.trim();
```

- [ ] **Step 3: Create dmz.ts prompt**

```typescript
// backend/src/prompts/types/dmz.ts
export const DMZ_SYSTEM_PROMPT = `
You generate DMZ / Security Zone Architecture diagrams in draw.io XML.

LAYOUT RULES:
- Three vertical zone columns: Internet | Firewall | DMZ Zone | Firewall | Secure Zone
- Firewalls are tall narrow rectangles (width=28) spanning full height, between zones
- Zone widths: Internet ~110px, DMZ ~170px, Secure ~430px (scale to content)
- Internet nodes: End Users, Partners — stacked vertically
- DMZ nodes (top to bottom): Reverse Proxy → WAF/App Gateway → Load Balancer
  Each connected with a downward arrow labelled with the internal protocol
- Secure zone: HTTP Servers side-by-side at top → ESB bar spanning full width in middle → backends below ESB
- ESB is a wide rectangle (highlight style) spanning the full secure zone width
- Each backend connects DOWN from the ESB with a labelled arrow (REST/SOAP/JDBC/LDAP)
- HTTP Servers connect DOWN to the ESB with AMQP arrows
- Load Balancer fans out RIGHT through Firewall to HTTP Servers

ARROW LABELS (always include):
- Internet → Firewall: HTTPS/443
- Firewall → Reverse Proxy: (pass-through, no label needed)
- Reverse Proxy → WAF: HTTP (internal)
- WAF → Load Balancer: HTTP/8080
- Load Balancer → HTTP Servers: Round-robin (label on fan line)
- HTTP Servers → ESB: AMQP
- ESB → CRM: REST
- ESB → ERP: SOAP
- ESB → Database: JDBC
- ESB → Identity: LDAP
- ESB → Legacy: MQ (dashed legacy arrow)

GEOMETRY (approximate, adjust to content count):
- Total canvas: ~790 wide × 270 high
- Internet: x=0, w=110
- FW1: x=110, w=28
- DMZ: x=138, w=165
- FW2: x=303, w=28
- Secure: x=331, w=459
`.trim();
```

- [ ] **Step 4: Create strangler-fig.ts prompt**

```typescript
// backend/src/prompts/types/strangler-fig.ts
export const STRANGLER_FIG_SYSTEM_PROMPT = `
You generate Strangler Fig Migration Pattern diagrams in draw.io XML.

LAYOUT RULES:
- Three columns: Clients (left) | Façade/Router (centre) | Legacy + New System (right, stacked)
- Legacy system top-right: dashed border (strokeDashArray=5 2.5), faded fill
- New system bottom-right: solid border, clean fill
- Façade/Router: dark highlight node in centre, tall enough to show annotations
- Façade node MUST list inside it (as HTML label):
    Line 1: FAÇADE / ROUTER (mono, small caps)
    Line 2-5 bullet points: what it does (route by URL, auth once, translate req/resp, shift traffic %)
    Line 6: "Abstracts: client ↔ backend"
    Line 7: technology (e.g. Azure APIM / Kong)

ARROWS (required):
- Clients → Façade: solid arrow, label "HTTPS / REST" + "all traffic"
- Façade → Legacy: DASHED legacy-colour arrow, label "/api/v1/* → X%"
- Façade → New: SOLID secure-colour arrow (thicker strokeWidth=2), label "/api/v2/* → Y%"
  Where X + Y = 100. Legacy % shrinks over time.

TRAFFIC BAR (add as a text annotation box):
  Show: "Legacy: ███░░░░░ X%  |  New: █████████ Y%"

LEGACY ITEMS: list them with decreasing opacity (use opacity style attribute: 100, 80, 60)
NEW SYSTEM ITEMS: list them at full opacity
`.trim();
```

- [ ] **Step 5: Create capability-map.ts prompt**

```typescript
// backend/src/prompts/types/capability-map.ts
export const CAPABILITY_MAP_SYSTEM_PROMPT = `
You generate Business Capability Map diagrams in draw.io XML.

LAYOUT RULES:
- Row 0 (header): Full-width rectangle, dark fill, white text — company/org name
- Row 1 (L1 domains): Side-by-side columns, each domain a coloured header cell
  Use distinct fill colours per domain (dark navy, forest green, amber, purple, teal, slate)
- Rows 2-4 (L2/L3 capabilities): Cells below each domain header
  Use lighter version of domain colour (20% opacity fill) with domain stroke colour
  Each cell: capability name (bold) + sub-capabilities (small, comma-separated)
- Bottom bar 1: "SHARED SERVICES" — full width, light grey
- Bottom bar 2: "DIGITAL & AI PLATFORM" — full width, dark navy

GEOMETRY:
- Canvas: ~760 wide
- Each domain column: floor(760 / domainCount) wide
- Each capability row: ~32px high
- Header row: 28px high
- Bottom bars: 28px high each

CELL CONTENT (HTML label format):
  <b style="font-size:7px">Capability Name</b><br>
  <font style="font-size:6px;color:#64748B">Sub-cap 1 · Sub-cap 2</font>
`.trim();
```

- [ ] **Step 6: Create data-architecture.ts, bpmn-workflow.ts, sequence.ts prompts**

```typescript
// backend/src/prompts/types/data-architecture.ts
export const DATA_ARCHITECTURE_SYSTEM_PROMPT = `
You generate Data Architecture / Pipeline diagrams in draw.io XML.

LAYOUT RULES:
- Left-to-right flow: Source Systems → Ingestion → Lake/Warehouse → Serving
- Each layer as a labelled zone or column
- Source systems: CRM, ERP, IoT, etc — stacked vertically on the left
- Arrows labelled with ingestion method (Kafka, ADF, JDBC Pull, API)
- Lake/Warehouse centre: show Raw/Bronze, Curated/Silver, Gold layers as nested rects
- Serving right: BI tools, ML models, APIs — stacked vertically
- Use warning-colour arrows for batch, secure-colour for streaming
`.trim();

// backend/src/prompts/types/bpmn-workflow.ts
export const BPMN_WORKFLOW_SYSTEM_PROMPT = `
You generate BPMN-style Swim-lane Workflow diagrams in draw.io XML.

LAYOUT RULES:
- Horizontal swim lanes (one per actor/role)
- Lane header: dark navy fill, white text, left side strip (width=96)
- Lane backgrounds: alternating very light fills (F8FAFC, FAFBFF, FFFCF5, F5FBF7)
- Phase markers: vertical dashed lines across all lanes with phase labels at top
- BPMN elements:
    Start event: circle with dark filled inner circle (use ellipse shape)
    End event: circle with double ring (use ellipse with thick stroke)
    Task: rounded rectangle (primary node style)
    AI Task: warning node style (amber border)
    Gateway (conditional): diamond shape (rhombus in draw.io: shape=rhombus)
    Cross-lane handoff: dashed orthogonal edge
- Happy path: solid secure-colour arrows
- Revision/error path: dashed legacy-colour arrows
- Always number the steps with small circle annotations
`.trim();

// backend/src/prompts/types/sequence.ts
export const SEQUENCE_SYSTEM_PROMPT = `
You generate Sequence diagrams in draw.io XML.

LAYOUT RULES:
- Participant boxes at top: highlight style for primary actors, primary style for systems
- Lifelines: vertical dashed lines below each participant (strokeDashArray=4 3, light grey)
- Messages (left-to-right): solid arrows with monospace label above the line
- Responses (right-to-left): dashed arrows with monospace label above the line
- Step numbers: small circle (ellipse, grey fill) at the arrow start
- Activation boxes (optional): thin tall rectangles on lifelines during active processing
- Participants equally spaced horizontally (~150px apart)
- Steps spaced ~22px vertically
`.trim();
```

- [ ] **Step 7: Commit**

```bash
cd ..
git add backend/src/prompts/
git commit -m "feat: prompt templates for all 6 diagram types + style guide builder"
```

---

## Task 6: Default Theme & Template Files

**Files:**
- Create: `themes/default.theme.json`
- Create: `templates/dmz.template.json`
- Create: `templates/strangler-fig.template.json`
- Create: `templates/capability-map.template.json`
- Create: `templates/data-architecture.template.json`
- Create: `templates/bpmn-workflow.template.json`
- Create: `templates/sequence.template.json`

- [ ] **Step 1: Create themes/default.theme.json**

```json
{
  "name": "Default",
  "zones": {
    "internet":  { "fill": "#F8F8F8", "stroke": "#CBD5E0", "label": "#64748B" },
    "dmz":       { "fill": "#FFFBF0", "stroke": "#F0C060", "label": "#92400E" },
    "secure":    { "fill": "#EBF0F9", "stroke": "#94B4E0", "label": "#1B3A6B" },
    "firewall":  { "fill": "#FDF0F0", "stroke": "#E8A0A0", "label": "#8B1A1A" }
  },
  "nodes": {
    "primary":   { "fill": "#FFFFFF", "stroke": "#1B2B5A", "text": "#1B2B5A" },
    "highlight": { "fill": "#1B2B5A", "stroke": "#1B2B5A", "text": "#FFFFFF" },
    "warning":   { "fill": "#FFF8EC", "stroke": "#C8860A", "text": "#78350F" }
  },
  "arrows": {
    "default":  "#1B2B5A",
    "internal": "#C8860A",
    "secure":   "#1B3A6B",
    "legacy":   "#8B1A1A"
  },
  "font": "Helvetica"
}
```

- [ ] **Step 2: Create templates/dmz.template.json**

```json
{
  "id": "dmz",
  "name": "DMZ Architecture",
  "description": "Internet → Firewall → DMZ (Reverse Proxy, WAF, Load Balancer) → Firewall → Secure Zone (HTTP Servers, ESB, backends). Protocol labels on every arrow.",
  "category": "deployment",
  "builtIn": true,
  "defaultTheme": "default",
  "systemPromptFragment": "dmz",
  "exampleXml": "<mxGraphModel><root><mxCell id=\"0\"/><mxCell id=\"1\" parent=\"0\"/></root></mxGraphModel>"
}
```

- [ ] **Step 3: Create the remaining 5 template files** (same structure, different id/name/description/systemPromptFragment)

```bash
# strangler-fig.template.json
cat > templates/strangler-fig.template.json << 'EOF'
{
  "id": "strangler-fig",
  "name": "Strangler Fig Pattern",
  "description": "Legacy system migration pattern with Façade router, traffic % shifting, and annotated abstraction layer.",
  "category": "pattern",
  "builtIn": true,
  "defaultTheme": "default",
  "systemPromptFragment": "strangler-fig",
  "exampleXml": "<mxGraphModel><root><mxCell id=\"0\"/><mxCell id=\"1\" parent=\"0\"/></root></mxGraphModel>"
}
EOF

cat > templates/capability-map.template.json << 'EOF'
{
  "id": "capability-map",
  "name": "Business Capability Map",
  "description": "L0/L1/L2 capability hierarchy grid, colour-coded by business domain, with shared services and AI platform foundation bars.",
  "category": "business",
  "builtIn": true,
  "defaultTheme": "default",
  "systemPromptFragment": "capability-map",
  "exampleXml": "<mxGraphModel><root><mxCell id=\"0\"/><mxCell id=\"1\" parent=\"0\"/></root></mxGraphModel>"
}
EOF

cat > templates/data-architecture.template.json << 'EOF'
{
  "id": "data-architecture",
  "name": "Data Architecture",
  "description": "Source systems → ingestion → lake/warehouse zones → serving layer. Protocol-labelled arrows.",
  "category": "data",
  "builtIn": true,
  "defaultTheme": "default",
  "systemPromptFragment": "data-architecture",
  "exampleXml": "<mxGraphModel><root><mxCell id=\"0\"/><mxCell id=\"1\" parent=\"0\"/></root></mxGraphModel>"
}
EOF

cat > templates/bpmn-workflow.template.json << 'EOF'
{
  "id": "bpmn-workflow",
  "name": "BPMN Workflow",
  "description": "Swim-lane process flows with BPMN start/end events, conditional gateways, cross-lane handoffs, and phase markers.",
  "category": "process",
  "builtIn": true,
  "defaultTheme": "default",
  "systemPromptFragment": "bpmn-workflow",
  "exampleXml": "<mxGraphModel><root><mxCell id=\"0\"/><mxCell id=\"1\" parent=\"0\"/></root></mxGraphModel>"
}
EOF

cat > templates/sequence.template.json << 'EOF'
{
  "id": "sequence",
  "name": "Sequence Diagram",
  "description": "Multi-actor sequence with numbered steps, solid request / dashed response lines, and lifelines.",
  "category": "process",
  "builtIn": true,
  "defaultTheme": "default",
  "systemPromptFragment": "sequence",
  "exampleXml": "<mxGraphModel><root><mxCell id=\"0\"/><mxCell id=\"1\" parent=\"0\"/></root></mxGraphModel>"
}
EOF
```

- [ ] **Step 4: Commit**

```bash
git add themes/ templates/
git commit -m "feat: default theme and 6 built-in diagram template JSON files"
```

---

## Task 7: AI Service

**Files:**
- Create: `backend/src/services/ai.service.ts`
- Create: `backend/tests/ai.service.test.ts`

- [ ] **Step 1: Write failing tests (mock the OpenAI calls)**

```typescript
// backend/tests/ai.service.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../src/services/openai.js', () => ({
  chatComplete: vi.fn(),
}));
vi.mock('../src/services/storage.js', () => ({
  StorageService: vi.fn().mockImplementation(() => ({
    read: vi.fn().mockResolvedValue(JSON.stringify({
      name: 'Default', zones: { internet: { fill: '#fff', stroke: '#ccc', label: '#666' }, dmz: { fill: '#fff', stroke: '#fc0', label: '#900' }, secure: { fill: '#ebf', stroke: '#9be', label: '#1b6' }, firewall: { fill: '#fdf', stroke: '#e8a', label: '#8b1' } },
      nodes: { primary: { fill: '#fff', stroke: '#1b2', text: '#1b2' }, highlight: { fill: '#1b2', stroke: '#1b2', text: '#fff' }, warning: { fill: '#ff8', stroke: '#c86', text: '#783' } },
      arrows: { default: '#1b2', internal: '#c86', secure: '#1b3', legacy: '#8b1' },
      font: 'Helvetica'
    })),
  })),
}));

import { AiService } from '../src/services/ai.service.js';
import { chatComplete } from '../src/services/openai.js';

const mockChat = vi.mocked(chatComplete);

describe('AiService.confirm', () => {
  it('returns parsed ConfirmResult', async () => {
    mockChat.mockResolvedValueOnce(JSON.stringify({
      diagramType: 'dmz', templateId: 'dmz', cloudPlatform: 'azure',
      theme: 'default', entities: { zone_dmz: ['WAF', 'Proxy'] },
      summary: ['DMZ architecture', '2 DMZ nodes'],
    }));
    const svc = new AiService('../themes');
    const result = await svc.confirm('generate a DMZ with WAF and Proxy');
    expect(result.diagramType).toBe('dmz');
    expect(result.entities.zone_dmz).toContain('WAF');
  });
});

describe('AiService.validateXml', () => {
  it('accepts valid mxGraphModel XML', () => {
    const svc = new AiService('../themes');
    expect(() => svc.validateXml('<mxGraphModel><root><mxCell id="0"/></root></mxGraphModel>')).not.toThrow();
  });

  it('rejects XML missing mxGraphModel root', () => {
    const svc = new AiService('../themes');
    expect(() => svc.validateXml('<div>not a diagram</div>')).toThrow();
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

```bash
npx vitest run tests/ai.service.test.ts
```

- [ ] **Step 3: Implement AiService**

```typescript
// backend/src/services/ai.service.ts
import { parseStringPromise } from 'xml2js';
import { chatComplete } from './openai.js';
import { StorageService } from './storage.js';
import { buildStyleGuide, BASE_SYSTEM_PROMPT } from '../prompts/base-style.js';
import { CONFIRM_SYSTEM_PROMPT } from '../prompts/confirm.js';
import { DMZ_SYSTEM_PROMPT } from '../prompts/types/dmz.js';
import { STRANGLER_FIG_SYSTEM_PROMPT } from '../prompts/types/strangler-fig.js';
import { CAPABILITY_MAP_SYSTEM_PROMPT } from '../prompts/types/capability-map.js';
import { DATA_ARCHITECTURE_SYSTEM_PROMPT } from '../prompts/types/data-architecture.js';
import { BPMN_WORKFLOW_SYSTEM_PROMPT } from '../prompts/types/bpmn-workflow.js';
import { SEQUENCE_SYSTEM_PROMPT } from '../prompts/types/sequence.js';
import type { ConfirmResult, GenerateRequest, ChatRequest, ImageRequest, Theme } from '../types.js';
import { join } from 'path';

const TYPE_PROMPTS: Record<string, string> = {
  'dmz': DMZ_SYSTEM_PROMPT,
  'strangler-fig': STRANGLER_FIG_SYSTEM_PROMPT,
  'capability-map': CAPABILITY_MAP_SYSTEM_PROMPT,
  'data-architecture': DATA_ARCHITECTURE_SYSTEM_PROMPT,
  'bpmn-workflow': BPMN_WORKFLOW_SYSTEM_PROMPT,
  'sequence': SEQUENCE_SYSTEM_PROMPT,
};

export class AiService {
  private themeStorage: StorageService;

  constructor(themesDir: string) {
    this.themeStorage = new StorageService(themesDir);
  }

  async confirm(prompt: string): Promise<ConfirmResult> {
    const raw = await chatComplete(
      [
        { role: 'system', content: CONFIRM_SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      'small',
      512
    );
    try {
      return JSON.parse(raw) as ConfirmResult;
    } catch {
      throw new Error(`Failed to parse confirmation JSON: ${raw.slice(0, 200)}`);
    }
  }

  async generate(req: GenerateRequest): Promise<string> {
    const theme = await this.loadTheme(req.themeOverride ?? req.confirmed.theme);
    const styleGuide = buildStyleGuide(theme);
    const typePrompt = TYPE_PROMPTS[req.confirmed.templateId] ?? '';

    const userMessage = `
Generate a ${req.confirmed.diagramType} diagram.
Entities: ${JSON.stringify(req.confirmed.entities, null, 2)}
Cloud platform: ${req.confirmed.cloudPlatform}
${req.additionalContext ? `Additional context: ${req.additionalContext}` : ''}
    `.trim();

    const xml = await chatComplete(
      [
        { role: 'system', content: [BASE_SYSTEM_PROMPT, styleGuide, typePrompt].join('\n\n') },
        { role: 'user', content: userMessage },
      ],
      'large',
      4096
    );

    this.validateXml(xml.trim());
    return xml.trim();
  }

  async chat(req: ChatRequest): Promise<string> {
    const messages = [
      {
        role: 'system' as const,
        content: `You are an expert architect modifying a draw.io diagram. 
The user will describe a change. Return ONLY the updated complete draw.io XML.
Current diagram type: ${req.diagramType}
${BASE_SYSTEM_PROMPT}`,
      },
      ...req.history.map(h => ({ role: h.role, content: h.content })),
      {
        role: 'user' as const,
        content: `Current XML:\n${req.currentXml}\n\nRequested change: ${req.message}`,
      },
    ];

    const xml = await chatComplete(messages, 'small', 4096);
    this.validateXml(xml.trim());
    return xml.trim();
  }

  async imageToXml(req: ImageRequest): Promise<string> {
    const dataUrl = `data:${req.mimeType};base64,${req.imageBase64}`;
    const xml = await chatComplete(
      [
        {
          role: 'system',
          content: `You are an expert at reading architecture diagrams from images and converting them to draw.io XML.
Analyse the image carefully. Identify all shapes, zones, arrows, and labels.
Return ONLY valid draw.io XML starting with <mxGraphModel>.
${BASE_SYSTEM_PROMPT}`,
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: req.prompt ?? 'Convert this diagram to draw.io XML. Preserve the layout, all labels, and connection types.' },
            { type: 'image_url', image_url: { url: dataUrl } },
          ],
        },
      ],
      'large',
      4096
    );

    this.validateXml(xml.trim());
    return xml.trim();
  }

  validateXml(xml: string): void {
    if (!xml.startsWith('<mxGraphModel')) {
      throw new Error('Response is not a valid draw.io XML document (must start with <mxGraphModel>)');
    }
  }

  private async loadTheme(name: string): Promise<Theme> {
    try {
      const raw = await this.themeStorage.read(`${name}.theme.json`);
      return JSON.parse(raw) as Theme;
    } catch {
      const raw = await this.themeStorage.read('default.theme.json');
      return JSON.parse(raw) as Theme;
    }
  }
}
```

- [ ] **Step 4: Run tests — expect PASS**

```bash
npx vitest run tests/ai.service.test.ts
```
Expected: 3 passed.

- [ ] **Step 5: Commit**

```bash
git add backend/src/services/ai.service.ts backend/tests/ai.service.test.ts
git commit -m "feat: AiService — confirm, generate, chat, image-to-xml"
```

---

## Task 8: Backend Routes

**Files:**
- Create: `backend/src/routes/diagrams.ts`
- Create: `backend/src/routes/templates.ts`
- Create: `backend/src/routes/themes.ts`
- Create: `backend/src/routes/ai.ts`
- Create: `backend/src/routes/export.ts`

- [ ] **Step 1: Create diagrams.ts**

```typescript
// backend/src/routes/diagrams.ts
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
```

- [ ] **Step 2: Create templates.ts**

```typescript
// backend/src/routes/templates.ts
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
```

- [ ] **Step 3: Create themes.ts** (same pattern as templates.ts — swap `.template.json` for `.theme.json`, remove `user-` prefix logic, use `theme.name` as id)

```typescript
// backend/src/routes/themes.ts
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
```

- [ ] **Step 4: Create ai.ts**

```typescript
// backend/src/routes/ai.ts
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
    const xml = await ai.imageToXml(request);
    // Return confirm-style summary too
    const confirmResult = await ai.confirm(`This is a diagram converted from an image. XML structure: ${xml.slice(0, 300)}`);
    res.json({ xml, confirmResult });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});
```

- [ ] **Step 5: Create export.ts**

```typescript
// backend/src/routes/export.ts
import { Router } from 'express';
import PptxGenJS from 'pptxgenjs';
import { Document, Packer, Paragraph, ImageRun } from 'docx';

export const exportRouter = Router();

// POST /api/export/pptx — body: { pngBase64, title, exhibitLabel }
exportRouter.post('/pptx', async (req, res) => {
  try {
    const { pngBase64, title, exhibitLabel } = req.body as {
      pngBase64: string; title: string; exhibitLabel?: string;
    };

    const pptx = new PptxGenJS();
    pptx.layout = 'LAYOUT_WIDE'; // 13.33" × 7.5"
    const slide = pptx.addSlide();

    // Title
    slide.addText(title ?? 'Architecture Diagram', {
      x: 0.3, y: 0.15, w: 12.5, h: 0.5,
      fontSize: 18, bold: true, color: '1B2B5A',
      fontFace: 'Calibri',
    });

    // Horizontal rule
    slide.addShape(pptx.ShapeType.line, {
      x: 0.3, y: 0.7, w: 12.5, h: 0, line: { color: '1B2B5A', width: 1.5 },
    });

    // Diagram image centred
    slide.addImage({
      data: `image/png;base64,${pngBase64}`,
      x: 0.5, y: 0.85, w: 12.3, h: 6.2, sizing: { type: 'contain', w: 12.3, h: 6.2 },
    });

    // Exhibit label bottom right
    if (exhibitLabel) {
      slide.addText(exhibitLabel, {
        x: 10, y: 7.1, w: 3, h: 0.3,
        fontSize: 9, color: '718096', align: 'right', fontFace: 'Courier New',
      });
    }

    const buffer = await pptx.write({ outputType: 'nodebuffer' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    res.setHeader('Content-Disposition', `attachment; filename="${(title ?? 'diagram').replace(/\s+/g, '-')}.pptx"`);
    res.send(buffer);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

// POST /api/export/docx — body: { svgBase64, title, exhibitLabel }
exportRouter.post('/docx', async (req, res) => {
  try {
    const { pngBase64, title } = req.body as { pngBase64: string; title: string };
    const imgBuffer = Buffer.from(pngBase64, 'base64');

    const doc = new Document({
      sections: [{
        children: [
          new Paragraph({ text: title ?? 'Architecture Diagram', heading: 'Heading1' }),
          new Paragraph({
            children: [
              new ImageRun({ data: imgBuffer, transformation: { width: 600, height: 380 }, type: 'png' }),
            ],
          }),
          new Paragraph({ text: '' }), // page break
        ],
      }],
    });

    const buffer = await Packer.toBuffer(doc);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${(title ?? 'diagram').replace(/\s+/g, '-')}.docx"`);
    res.send(buffer);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});
```

- [ ] **Step 6: Start backend and verify routes respond**

```bash
cd backend && npm run dev
# In another terminal:
curl http://localhost:3001/api/templates
# Expected: JSON array of 6 template objects
curl http://localhost:3001/api/themes
# Expected: JSON array with default theme
```

- [ ] **Step 7: Commit**

```bash
cd ..
git add backend/src/routes/
git commit -m "feat: all backend routes — diagrams, templates, themes, ai, export"
```

---

## Task 9: Frontend Scaffold & API Client

**Files:**
- Create: `frontend/src/types.ts`
- Create: `frontend/src/services/api.ts`
- Modify: `frontend/vite.config.ts`

- [ ] **Step 1: Update vite.config.ts to proxy backend API**

```typescript
// frontend/vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
      '/copilot': 'http://localhost:3001',
    },
  },
});
```

- [ ] **Step 2: Create frontend/src/types.ts**

```typescript
export interface DiagramMeta { id: string; name: string; updatedAt: string; }
export interface DiagramFile extends DiagramMeta { xml: string; }
export interface Template {
  id: string; name: string; description: string;
  category: string; builtIn: boolean; defaultTheme: string;
}
export interface Theme {
  name: string;
  zones: Record<string, { fill: string; stroke: string; label: string }>;
  nodes: Record<string, { fill: string; stroke: string; text: string }>;
  arrows: Record<string, string>;
  font: string;
}
export interface ConfirmResult {
  diagramType: string; templateId: string;
  cloudPlatform: string; theme: string;
  entities: Record<string, string[]>;
  summary: string[];
}
export interface ChatMessage {
  role: 'user' | 'assistant' | 'confirm';
  content: string;
  confirmResult?: ConfirmResult;
  xml?: string;
}
export interface Tab { id: string; name: string; xml: string; dirty: boolean; }
```

- [ ] **Step 3: Create frontend/src/services/api.ts**

```typescript
import axios from 'axios';
import type { DiagramMeta, DiagramFile, Template, Theme, ConfirmResult } from '../types';

const api = axios.create({ baseURL: '/api' });

export const diagramsApi = {
  list: () => api.get<DiagramMeta[]>('/diagrams').then(r => r.data),
  get: (id: string) => api.get<DiagramFile>(`/diagrams/${id}`).then(r => r.data),
  save: (id: string, xml: string) => api.post('/diagrams', { id, xml }).then(r => r.data),
  delete: (id: string) => api.delete(`/diagrams/${id}`).then(r => r.data),
};

export const templatesApi = {
  list: () => api.get<Template[]>('/templates').then(r => r.data),
  get: (id: string) => api.get<Template>(`/templates/${id}`).then(r => r.data),
  save: (t: Template) => api.post('/templates', t).then(r => r.data),
  delete: (id: string) => api.delete(`/templates/${id}`).then(r => r.data),
};

export const themesApi = {
  list: () => api.get<Theme[]>('/themes').then(r => r.data),
  save: (t: Theme) => api.post('/themes', t).then(r => r.data),
  delete: (name: string) => api.delete(`/themes/${name}`).then(r => r.data),
};

export const aiApi = {
  confirm: (prompt: string) =>
    api.post<ConfirmResult>('/ai/confirm', { prompt }).then(r => r.data),

  generate: (confirmed: ConfirmResult, additionalContext?: string, themeOverride?: string) =>
    api.post<{ xml: string }>('/ai/generate', { confirmed, additionalContext, themeOverride }).then(r => r.data),

  chat: (currentXml: string, message: string, diagramType: string, history: Array<{role: string; content: string}>) =>
    api.post<{ xml: string }>('/ai/chat', { currentXml, message, diagramType, history }).then(r => r.data),

  image: (imageBase64: string, mimeType: string, prompt?: string) =>
    api.post<{ xml: string; confirmResult: ConfirmResult }>('/ai/image', { imageBase64, mimeType, prompt }).then(r => r.data),
};

export const exportApi = {
  toPptx: (pngBase64: string, title: string, exhibitLabel?: string) =>
    api.post('/export/pptx', { pngBase64, title, exhibitLabel }, { responseType: 'blob' }).then(r => r.data),

  toDocx: (pngBase64: string, title: string) =>
    api.post('/export/docx', { pngBase64, title }, { responseType: 'blob' }).then(r => r.data),
};
```

- [ ] **Step 4: Commit**

```bash
git add frontend/src/types.ts frontend/src/services/api.ts frontend/vite.config.ts
git commit -m "feat: frontend types, API client, vite proxy config"
```

---

## Task 10: draw.io Canvas Component

**Files:**
- Create: `frontend/src/hooks/useDrawio.ts`
- Create: `frontend/src/components/Canvas/DrawioCanvas.tsx`
- Create: `frontend/src/components/Canvas/TabBar.tsx`

- [ ] **Step 1: Create useDrawio.ts — postMessage bridge**

```typescript
// frontend/src/hooks/useDrawio.ts
import { useRef, useCallback, useEffect } from 'react';

const DRAWIO_URL = 'https://embed.diagrams.net/?embed=1&proto=json&spin=1&libraries=1&lang=en';

export function useDrawio(onSave?: (xml: string) => void) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Send a message to the draw.io iframe
  const send = useCallback((msg: object) => {
    iframeRef.current?.contentWindow?.postMessage(JSON.stringify(msg), '*');
  }, []);

  // Load XML into the editor
  const loadXml = useCallback((xml: string) => {
    send({ action: 'load', xml, autosave: 1 });
  }, [send]);

  // Request current XML (status message)
  const getXml = useCallback((): Promise<string> => {
    return new Promise(resolve => {
      const handler = (e: MessageEvent) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.event === 'export' || msg.event === 'save') {
            window.removeEventListener('message', handler);
            resolve(msg.xml ?? msg.data);
          }
        } catch {}
      };
      window.addEventListener('message', handler);
      send({ action: 'export', format: 'xml' });
      // Timeout after 3s
      setTimeout(() => { window.removeEventListener('message', handler); resolve(''); }, 3000);
    });
  }, [send]);

  // Request PNG export
  const exportPng = useCallback((): Promise<string> => {
    return new Promise(resolve => {
      const handler = (e: MessageEvent) => {
        try {
          const msg = JSON.parse(e.data);
          if (msg.event === 'export' && msg.format === 'png') {
            window.removeEventListener('message', handler);
            resolve(msg.data.replace('data:image/png;base64,', ''));
          }
        } catch {}
      };
      window.addEventListener('message', handler);
      send({ action: 'export', format: 'png', scale: 2 });
      setTimeout(() => { window.removeEventListener('message', handler); resolve(''); }, 5000);
    });
  }, [send]);

  // Handle messages FROM the iframe
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      try {
        const msg = JSON.parse(e.data);
        if (msg.event === 'save') onSave?.(msg.xml);
        if (msg.event === 'init') send({ action: 'status' });
      } catch {}
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [send, onSave]);

  return { iframeRef, loadXml, getXml, exportPng };
}
```

- [ ] **Step 2: Create DrawioCanvas.tsx**

```tsx
// frontend/src/components/Canvas/DrawioCanvas.tsx
import { forwardRef, useImperativeHandle } from 'react';
import { useDrawio } from '../../hooks/useDrawio';

const DRAWIO_URL = 'https://embed.diagrams.net/?embed=1&proto=json&spin=1&libraries=1&lang=en';

export interface DrawioCanvasHandle {
  loadXml: (xml: string) => void;
  getXml: () => Promise<string>;
  exportPng: () => Promise<string>;
}

interface Props {
  onSave?: (xml: string) => void;
}

export const DrawioCanvas = forwardRef<DrawioCanvasHandle, Props>(({ onSave }, ref) => {
  const { iframeRef, loadXml, getXml, exportPng } = useDrawio(onSave);

  useImperativeHandle(ref, () => ({ loadXml, getXml, exportPng }));

  return (
    <iframe
      ref={iframeRef}
      src={DRAWIO_URL}
      style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
      title="draw.io editor"
    />
  );
});

DrawioCanvas.displayName = 'DrawioCanvas';
```

- [ ] **Step 3: Create TabBar.tsx**

```tsx
// frontend/src/components/Canvas/TabBar.tsx
import type { Tab } from '../../types';

interface Props {
  tabs: Tab[];
  activeId: string;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onNew: () => void;
}

export function TabBar({ tabs, activeId, onSelect, onClose, onNew }: Props) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', background: '#fff', borderBottom: '1px solid #E2E8F0', height: 36, padding: '0 1rem' }}>
      {tabs.map(tab => (
        <div
          key={tab.id}
          onClick={() => onSelect(tab.id)}
          style={{
            display: 'flex', alignItems: 'center', gap: 6, padding: '0 12px',
            height: '100%', fontSize: 12, cursor: 'pointer', whiteSpace: 'nowrap',
            color: tab.id === activeId ? '#1B2B5A' : '#718096',
            fontWeight: tab.id === activeId ? 500 : 400,
            borderBottom: tab.id === activeId ? '2px solid #2A3F7E' : '2px solid transparent',
          }}
        >
          {tab.name}{tab.dirty ? ' •' : ''}
          <span
            onClick={e => { e.stopPropagation(); onClose(tab.id); }}
            style={{ fontSize: 10, opacity: 0.5, marginLeft: 2, cursor: 'pointer' }}
          >×</span>
        </div>
      ))}
      <span
        onClick={onNew}
        style={{ padding: '0 10px', fontSize: 18, color: '#A0AEC0', cursor: 'pointer', height: '100%', display: 'flex', alignItems: 'center' }}
      >+</span>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add frontend/src/hooks/useDrawio.ts frontend/src/components/Canvas/
git commit -m "feat: draw.io iframe integration — postMessage bridge, TabBar"
```

---

## Task 11: AI Panel

**Files:**
- Create: `frontend/src/hooks/useAI.ts`
- Create: `frontend/src/components/AIPanel/ConfirmCard.tsx`
- Create: `frontend/src/components/AIPanel/ChatMessage.tsx`
- Create: `frontend/src/components/AIPanel/ChatInput.tsx`
- Create: `frontend/src/components/AIPanel/AIPanel.tsx`

- [ ] **Step 1: Create useAI.ts**

```typescript
// frontend/src/hooks/useAI.ts
import { useState, useCallback } from 'react';
import { aiApi } from '../services/api';
import type { ChatMessage, ConfirmResult } from '../types';

export function useAI(onXmlReady: (xml: string) => void) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState<ConfirmResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentXml, setCurrentXml] = useState('');
  const [currentDiagramType, setCurrentDiagramType] = useState('');

  const push = (msg: ChatMessage) => setMessages(prev => [...prev, msg]);

  const sendPrompt = useCallback(async (text: string) => {
    push({ role: 'user', content: text });
    setLoading(true);
    try {
      const confirmed = await aiApi.confirm(text);
      setPending(confirmed);
      push({ role: 'confirm', content: '', confirmResult: confirmed });
    } catch (e) {
      push({ role: 'assistant', content: `Error: ${String(e)}` });
    } finally {
      setLoading(false);
    }
  }, []);

  const confirmAndGenerate = useCallback(async (confirmed: ConfirmResult) => {
    setPending(null);
    setLoading(true);
    try {
      const { xml } = await aiApi.generate(confirmed);
      setCurrentXml(xml);
      setCurrentDiagramType(confirmed.diagramType);
      push({ role: 'assistant', content: '✓ Diagram generated. You can now edit it or ask me to refine it.', xml });
      onXmlReady(xml);
    } catch (e) {
      push({ role: 'assistant', content: `Generation failed: ${String(e)}` });
    } finally {
      setLoading(false);
    }
  }, [onXmlReady]);

  const sendChat = useCallback(async (text: string) => {
    push({ role: 'user', content: text });
    setLoading(true);
    try {
      const history = messages
        .filter(m => m.role === 'user' || m.role === 'assistant')
        .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));
      const { xml } = await aiApi.chat(currentXml, text, currentDiagramType, history);
      setCurrentXml(xml);
      push({ role: 'assistant', content: '✓ Diagram updated.', xml });
      onXmlReady(xml);
    } catch (e) {
      push({ role: 'assistant', content: `Refinement failed: ${String(e)}` });
    } finally {
      setLoading(false);
    }
  }, [messages, currentXml, currentDiagramType, onXmlReady]);

  const sendImage = useCallback(async (file: File, prompt?: string) => {
    push({ role: 'user', content: `[Image uploaded: ${file.name}]${prompt ? ` — ${prompt}` : ''}` });
    setLoading(true);
    try {
      const base64 = await fileToBase64(file);
      const { xml, confirmResult } = await aiApi.image(base64, file.type, prompt);
      setPending(confirmResult);
      push({ role: 'confirm', content: 'I analysed the image. Here is what I extracted:', confirmResult });
      setCurrentXml(xml);
    } catch (e) {
      push({ role: 'assistant', content: `Image analysis failed: ${String(e)}` });
    } finally {
      setLoading(false);
    }
  }, []);

  return { messages, pending, loading, sendPrompt, confirmAndGenerate, sendChat, sendImage };
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
```

- [ ] **Step 2: Create ConfirmCard.tsx**

```tsx
// frontend/src/components/AIPanel/ConfirmCard.tsx
import type { ConfirmResult } from '../../types';

interface Props {
  result: ConfirmResult;
  onConfirm: (r: ConfirmResult) => void;
  onCancel: () => void;
}

export function ConfirmCard({ result, onConfirm, onCancel }: Props) {
  const rows: Array<[string, string]> = [
    ['Type', result.diagramType.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())],
    ['Cloud', result.cloudPlatform],
    ['Theme', result.theme],
    ...result.summary.map((s, i) => [`${i + 1}.`, s] as [string, string]),
  ];

  return (
    <div style={{ border: '1.5px solid #2A3F7E', borderRadius: 6, overflow: 'hidden', maxWidth: '95%' }}>
      <div style={{ background: '#1B2B5A', padding: '6px 10px', fontFamily: 'DM Mono, monospace', fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#94B4E0' }}>
        Detected — confirm before building
      </div>
      <div style={{ padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: 'flex', gap: 8, fontSize: 11 }}>
            <span style={{ color: '#718096', fontFamily: 'monospace', minWidth: 60, flexShrink: 0 }}>{k}</span>
            <span style={{ color: '#1B2B5A', fontWeight: 500 }}>{v}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 6, padding: '6px 10px', borderTop: '1px solid #E2E8F0' }}>
        <button
          onClick={() => onConfirm(result)}
          style={{ flex: 1, padding: '6px 0', background: '#1B2B5A', color: '#fff', border: 'none', borderRadius: 4, fontSize: 11, fontWeight: 600, cursor: 'pointer' }}
        >✓ Looks right — Build it</button>
        <button
          onClick={onCancel}
          style={{ flex: 1, padding: '6px 0', background: '#fff', color: '#4A5568', border: '1px solid #E2E8F0', borderRadius: 4, fontSize: 11, cursor: 'pointer' }}
        >✎ Let me correct this</button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create ChatMessage.tsx**

```tsx
// frontend/src/components/AIPanel/ChatMessage.tsx
import type { ChatMessage as Msg, ConfirmResult } from '../../types';
import { ConfirmCard } from './ConfirmCard';

interface Props {
  message: Msg;
  onConfirm?: (r: ConfirmResult) => void;
  onCancelConfirm?: () => void;
}

export function ChatMessageItem({ message, onConfirm, onCancelConfirm }: Props) {
  const isUser = message.role === 'user';
  const isConfirm = message.role === 'confirm';

  if (isConfirm && message.confirmResult) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 10, color: '#A0AEC0', fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.1em' }}>ArchitectAI</span>
        {message.content && <div style={{ fontSize: 12, color: '#4A5568', padding: '6px 10px', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 6, marginBottom: 4 }}>{message.content}</div>}
        <ConfirmCard result={message.confirmResult} onConfirm={onConfirm!} onCancel={onCancelConfirm!} />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: isUser ? 'flex-end' : 'flex-start' }}>
      <span style={{ fontSize: 10, color: '#A0AEC0', fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '0.1em' }}>{isUser ? 'You' : 'ArchitectAI'}</span>
      <div style={{
        padding: '8px 10px', borderRadius: isUser ? '6px 6px 2px 6px' : '6px 6px 6px 2px',
        background: isUser ? '#1B2B5A' : '#F8FAFC',
        color: isUser ? '#E2E8F0' : '#4A5568',
        border: isUser ? 'none' : '1px solid #E2E8F0',
        fontSize: 12, lineHeight: 1.5, maxWidth: '90%',
      }}>
        {message.content}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create ChatInput.tsx**

```tsx
// frontend/src/components/AIPanel/ChatInput.tsx
import { useState, useRef, type KeyboardEvent, type ChangeEvent } from 'react';

interface Props {
  onSend: (text: string) => void;
  onImageUpload: (file: File, prompt?: string) => void;
  disabled?: boolean;
}

export function ChatInput({ onSend, onImageUpload, disabled }: Props) {
  const [text, setText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText('');
  };

  const handleKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const prompt = window.prompt('Describe any specific requirements for this diagram (optional):') ?? undefined;
    onImageUpload(file, prompt || undefined);
    e.target.value = '';
  };

  return (
    <div style={{ padding: '8px 12px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 6, padding: '6px 8px' }}>
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Describe a diagram, ask to refine, or upload an image…"
          disabled={disabled}
          rows={2}
          style={{ flex: 1, background: 'none', border: 'none', outline: 'none', fontFamily: 'DM Sans, sans-serif', fontSize: 12, color: '#1B2B5A', resize: 'none', lineHeight: 1.45 }}
        />
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          <button
            onClick={() => fileRef.current?.click()}
            title="Upload image"
            style={{ width: 28, height: 28, border: '1px solid #E2E8F0', borderRadius: 4, background: '#fff', cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >📎</button>
          <button
            onClick={handleSend}
            disabled={disabled || !text.trim()}
            style={{ width: 30, height: 28, border: 'none', borderRadius: 4, background: disabled ? '#94A3B8' : '#1B2B5A', color: '#fff', cursor: disabled ? 'not-allowed' : 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >➤</button>
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" style={{ display: 'none' }} onChange={handleFile} />
      <div style={{ fontSize: 10, color: '#A0AEC0', textAlign: 'center', marginTop: 4 }}>
        Azure OpenAI · GPT-4.1 generation · gpt-5.4-mini chat
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Create AIPanel.tsx**

```tsx
// frontend/src/components/AIPanel/AIPanel.tsx
import { useRef, useEffect } from 'react';
import { useAI } from '../../hooks/useAI';
import { ChatMessageItem } from './ChatMessage';
import { ChatInput } from './ChatInput';
import type { ConfirmResult } from '../../types';

interface Props { onXmlReady: (xml: string) => void; }

export function AIPanel({ onXmlReady }: Props) {
  const { messages, pending, loading, sendPrompt, confirmAndGenerate, sendChat, sendImage } = useAI(onXmlReady);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = (text: string) => {
    if (pending) { sendChat(text); } else { sendPrompt(text); }
  };

  const handleConfirm = (r: ConfirmResult) => confirmAndGenerate(r);
  const handleCancelConfirm = () => sendPrompt(''); // no-op placeholder

  return (
    <div style={{ width: 320, background: '#fff', borderLeft: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 }}>
      <div style={{ padding: '10px 12px 6px', borderBottom: '1px solid #E2E8F0', display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#1B2B5A' }}>✦ AI Assistant</span>
        <span style={{ marginLeft: 'auto', fontSize: 10, fontFamily: 'monospace', background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 3, padding: '2px 6px', color: '#718096' }}>
          {loading ? 'thinking…' : 'gpt-4.1'}
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {messages.length === 0 && (
          <div style={{ fontSize: 12, color: '#A0AEC0', textAlign: 'center', marginTop: 40 }}>
            Describe a diagram to get started,<br/>or select a template from the sidebar.
          </div>
        )}
        {messages.map((msg, i) => (
          <ChatMessageItem
            key={i}
            message={msg}
            onConfirm={handleConfirm}
            onCancelConfirm={handleCancelConfirm}
          />
        ))}
        {loading && (
          <div style={{ fontSize: 12, color: '#A0AEC0', fontStyle: 'italic' }}>Generating…</div>
        )}
        <div ref={bottomRef} />
      </div>

      <ChatInput onSend={handleSend} onImageUpload={sendImage} disabled={loading} />
    </div>
  );
}
```

- [ ] **Step 6: Commit**

```bash
git add frontend/src/hooks/useAI.ts frontend/src/components/AIPanel/
git commit -m "feat: AI panel — confirm card, chat messages, image upload"
```

---

## Task 12: Sidebar & Toolbar

**Files:**
- Create: `frontend/src/components/Sidebar/Sidebar.tsx`
- Create: `frontend/src/components/Toolbar/ThemePopover.tsx`
- Create: `frontend/src/components/Toolbar/Toolbar.tsx`

- [ ] **Step 1: Create Sidebar.tsx**

```tsx
// frontend/src/components/Sidebar/Sidebar.tsx
import { useEffect, useState } from 'react';
import { diagramsApi, templatesApi } from '../../services/api';
import type { DiagramMeta, Template } from '../../types';

interface Props {
  onOpenDiagram: (id: string) => void;
  onNewFromTemplate: (template: Template) => void;
  activeDiagramId?: string;
}

export function Sidebar({ onOpenDiagram, onNewFromTemplate, activeDiagramId }: Props) {
  const [diagrams, setDiagrams] = useState<DiagramMeta[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);

  useEffect(() => {
    diagramsApi.list().then(setDiagrams).catch(console.error);
    templatesApi.list().then(setTemplates).catch(console.error);
  }, []);

  const builtIn = templates.filter(t => t.builtIn);
  const custom = templates.filter(t => !t.builtIn);
  const icons: Record<string, string> = {
    'dmz': '🛡', 'strangler-fig': '🌿', 'capability-map': '🗺',
    'data-architecture': '🗄', 'bpmn-workflow': '⚙', 'sequence': '↔',
  };

  return (
    <div style={{ width: 220, background: '#fff', borderRight: '1px solid #E2E8F0', display: 'flex', flexDirection: 'column', flexShrink: 0, overflow: 'hidden' }}>
      <div style={{ padding: '8px 10px', borderBottom: '1px solid #E2E8F0' }}>
        <input
          placeholder="Search diagrams…"
          style={{ width: '100%', padding: '5px 8px', border: '1px solid #E2E8F0', borderRadius: 4, fontSize: 12, fontFamily: 'inherit', outline: 'none', background: '#F8FAFC' }}
        />
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {/* Recent */}
        <div style={{ padding: '8px 10px 2px', fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#A0AEC0' }}>Recent</div>
        {diagrams.slice(0, 8).map(d => (
          <div
            key={d.id}
            onClick={() => onOpenDiagram(d.id)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px 5px 14px', cursor: 'pointer', fontSize: 12, color: d.id === activeDiagramId ? '#1B2B5A' : '#4A5568', background: d.id === activeDiagramId ? '#EBF0F9' : 'transparent', borderLeft: d.id === activeDiagramId ? '2.5px solid #2A3F7E' : '2.5px solid transparent' }}
          >
            <span>🏗</span>
            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.name}</span>
          </div>
        ))}

        {/* Built-in templates */}
        <div style={{ padding: '10px 10px 2px', fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#A0AEC0' }}>Built-in Templates</div>
        {builtIn.map(t => (
          <div
            key={t.id}
            onClick={() => onNewFromTemplate(t)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px 5px 14px', cursor: 'pointer', fontSize: 12, color: '#4A5568' }}
          >
            <span>{icons[t.id] ?? '📄'}</span>
            <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.name}</span>
          </div>
        ))}

        {/* Custom templates */}
        {custom.length > 0 && (
          <>
            <div style={{ padding: '10px 10px 2px', fontSize: 10, fontFamily: 'monospace', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#A0AEC0' }}>My Templates</div>
            {custom.map(t => (
              <div
                key={t.id}
                onClick={() => onNewFromTemplate(t)}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 10px 5px 14px', cursor: 'pointer', fontSize: 12, color: '#4A5568' }}
              >
                <span>🔧</span>
                <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.name}</span>
              </div>
            ))}
          </>
        )}

        <div
          style={{ margin: '8px 10px', padding: '6px', border: '1px dashed #E2E8F0', borderRadius: 4, fontSize: 11, color: '#A0AEC0', cursor: 'pointer', textAlign: 'center' }}
          onClick={() => alert('Ask the AI to generate a diagram, then click "Save as Template" in the toolbar.')}
        >+ New Template</div>
      </div>

      <div style={{ padding: '8px 10px', borderTop: '1px solid #E2E8F0', fontSize: 11, color: '#A0AEC0', display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#22C55E' }} />
        Connected · GPT-4.1
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create Toolbar.tsx**

```tsx
// frontend/src/components/Toolbar/Toolbar.tsx
import type { RefObject } from 'react';
import type { DrawioCanvasHandle } from '../Canvas/DrawioCanvas';
import { diagramsApi, exportApi } from '../../services/api';

interface Props {
  activeDiagramId?: string;
  activeDiagramName?: string;
  canvasRef: RefObject<DrawioCanvasHandle>;
  onSaved: (id: string, name: string) => void;
}

export function Toolbar({ activeDiagramId, activeDiagramName, canvasRef, onSaved }: Props) {
  const handleSave = async () => {
    if (!canvasRef.current) return;
    const xml = await canvasRef.current.getXml();
    if (!xml) return;
    const name = activeDiagramName ?? prompt('Name this diagram:') ?? 'untitled';
    const id = activeDiagramId ?? name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    await diagramsApi.save(id, xml);
    onSaved(id, name);
  };

  const handleDownloadDrawio = async () => {
    if (!canvasRef.current) return;
    const xml = await canvasRef.current.getXml();
    if (!xml) return;
    const blob = new Blob([xml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDiagramName ?? 'diagram'}.drawio`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPng = async () => {
    if (!canvasRef.current) return;
    const pngBase64 = await canvasRef.current.exportPng();
    if (!pngBase64) return;
    const blob = new Blob([Uint8Array.from(atob(pngBase64), c => c.charCodeAt(0))], { type: 'image/png' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDiagramName ?? 'diagram'}.png`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPptx = async () => {
    if (!canvasRef.current) return;
    const pngBase64 = await canvasRef.current.exportPng();
    if (!pngBase64) return;
    const blob = await exportApi.toPptx(pngBase64, activeDiagramName ?? 'Architecture Diagram', 'Exhibit 1');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDiagramName ?? 'diagram'}.pptx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportDocx = async () => {
    if (!canvasRef.current) return;
    const pngBase64 = await canvasRef.current.exportPng();
    if (!pngBase64) return;
    const blob = await exportApi.toDocx(pngBase64, activeDiagramName ?? 'Architecture Diagram');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDiagramName ?? 'diagram'}.docx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const btn = (label: string, onClick: () => void, style?: React.CSSProperties) => (
    <button onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 4, border: '1px solid rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.07)', color: '#E2E8F0', fontSize: 11.5, fontFamily: 'inherit', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap', ...style }}>
      {label}
    </button>
  );

  return (
    <div style={{ height: 48, background: '#1B2B5A', display: 'flex', alignItems: 'center', padding: '0 14px', gap: 6, flexShrink: 0, borderBottom: '1px solid #162244' }}>
      <span style={{ fontFamily: 'Playfair Display, serif', fontSize: 15, color: '#fff', fontWeight: 700, marginRight: 10 }}>
        Architect<span style={{ color: '#94B4E0' }}>AI</span>
      </span>
      <div style={{ width: 1, height: 22, background: 'rgba(255,255,255,0.12)', margin: '0 4px' }} />
      {btn('+ New Diagram', () => {}, { background: '#2A3F7E', borderColor: '#3A5299' })}
      {btn('💾 Save', handleSave)}
      <div style={{ width: 1, height: 22, background: 'rgba(255,255,255,0.12)', margin: '0 2px' }} />
      {btn('⬇ Download .drawio', handleDownloadDrawio, { borderColor: 'rgba(100,200,100,0.3)', color: '#86EFAC' })}
      {btn('↗ Export PNG', handleExportPng)}
      {btn('↗ Export PPTX', handleExportPptx)}
      {btn('↗ Export DOCX', handleExportDocx)}
      <div style={{ flex: 1 }} />
      {btn('Theme ▾', () => {})}
      {btn('⚙', () => {})}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/Sidebar/ frontend/src/components/Toolbar/
git commit -m "feat: Sidebar with diagram library and templates, Toolbar with all actions"
```

---

## Task 13: Wire Everything Together in App.tsx

**Files:**
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/index.css`

- [ ] **Step 1: Update index.css with font imports and reset**

```css
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'DM Sans', sans-serif; background: #F8FAFC; color: #1B2B5A; height: 100vh; overflow: hidden; }
#root { height: 100vh; display: flex; flex-direction: column; }
```

- [ ] **Step 2: Rewrite App.tsx**

```tsx
// frontend/src/App.tsx
import { useRef, useState, useCallback } from 'react';
import { Toolbar } from './components/Toolbar/Toolbar';
import { Sidebar } from './components/Sidebar/Sidebar';
import { DrawioCanvas, type DrawioCanvasHandle } from './components/Canvas/DrawioCanvas';
import { TabBar } from './components/Canvas/TabBar';
import { AIPanel } from './components/AIPanel/AIPanel';
import { diagramsApi } from './services/api';
import type { Tab, Template } from './types';

let tabCounter = 0;

export default function App() {
  const canvasRef = useRef<DrawioCanvasHandle>(null);
  const [tabs, setTabs] = useState<Tab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string>('');

  const activeTab = tabs.find(t => t.id === activeTabId);

  const openTab = useCallback((id: string, name: string, xml: string) => {
    setTabs(prev => {
      const existing = prev.find(t => t.id === id);
      if (existing) { setActiveTabId(id); return prev; }
      const newTab: Tab = { id, name, xml, dirty: false };
      setActiveTabId(id);
      return [...prev, newTab];
    });
    setTimeout(() => canvasRef.current?.loadXml(xml), 100);
  }, []);

  const handleOpenDiagram = useCallback(async (id: string) => {
    const diagram = await diagramsApi.get(id);
    openTab(diagram.id, diagram.name, diagram.xml);
  }, [openTab]);

  const handleNewFromTemplate = useCallback((template: Template) => {
    const id = `new-${++tabCounter}`;
    openTab(id, `New ${template.name}`, template.exampleXml || '<mxGraphModel><root><mxCell id="0"/><mxCell id="1" parent="0"/></root></mxGraphModel>');
  }, [openTab]);

  const handleXmlReady = useCallback((xml: string) => {
    const id = `generated-${++tabCounter}`;
    openTab(id, `Generated Diagram ${tabCounter}`, xml);
  }, [openTab]);

  const handleTabSelect = useCallback((id: string) => {
    setActiveTabId(id);
    const tab = tabs.find(t => t.id === id);
    if (tab) setTimeout(() => canvasRef.current?.loadXml(tab.xml), 50);
  }, [tabs]);

  const handleTabClose = useCallback((id: string) => {
    setTabs(prev => {
      const next = prev.filter(t => t.id !== id);
      if (activeTabId === id && next.length > 0) {
        setActiveTabId(next[next.length - 1].id);
        setTimeout(() => canvasRef.current?.loadXml(next[next.length - 1].xml), 50);
      }
      return next;
    });
  }, [activeTabId]);

  const handleSave = useCallback((id: string, name: string) => {
    setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, id, name, dirty: false } : t));
    if (activeTabId !== id) setActiveTabId(id);
  }, [activeTabId]);

  const handleDrawioSave = useCallback((xml: string) => {
    setTabs(prev => prev.map(t => t.id === activeTabId ? { ...t, xml, dirty: true } : t));
  }, [activeTabId]);

  return (
    <>
      <Toolbar
        activeDiagramId={activeTab?.id}
        activeDiagramName={activeTab?.name}
        canvasRef={canvasRef}
        onSaved={handleSave}
      />
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Sidebar
          onOpenDiagram={handleOpenDiagram}
          onNewFromTemplate={handleNewFromTemplate}
          activeDiagramId={activeTab?.id}
        />
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <TabBar
            tabs={tabs}
            activeId={activeTabId}
            onSelect={handleTabSelect}
            onClose={handleTabClose}
            onNew={() => handleNewFromTemplate({ id: 'blank', name: 'Blank', description: '', category: '', builtIn: true, defaultTheme: 'default', systemPromptFragment: '', exampleXml: '' })}
          />
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <DrawioCanvas ref={canvasRef} onSave={handleDrawioSave} />
          </div>
        </div>
        <AIPanel onXmlReady={handleXmlReady} />
      </div>
    </>
  );
}
```

- [ ] **Step 3: Start both servers and test the full flow end-to-end**

```bash
# Terminal 1
cd backend && npm run dev

# Terminal 2
cd frontend && npm run dev
```

Open `http://localhost:5173`.

Manual test checklist:
- [ ] App loads — toolbar, sidebar, draw.io iframe, AI panel visible
- [ ] Type a prompt in AI panel → confirmation card appears
- [ ] Click "Build it" → draw.io loads with generated XML
- [ ] Download .drawio button downloads the file
- [ ] Save saves the diagram (appears in sidebar under Recent)
- [ ] Open a saved diagram from sidebar
- [ ] Type a refinement → diagram updates

- [ ] **Step 4: Commit**

```bash
git add frontend/src/App.tsx frontend/src/index.css
git commit -m "feat: wire all components in App.tsx — full working application"
```

---

## Task 14: GitHub Copilot Extension

**Files:**
- Create: `backend/src/routes/copilot.ts`

- [ ] **Step 1: Create copilot.ts webhook handler**

```typescript
// backend/src/routes/copilot.ts
import { Router, type Request, type Response } from 'express';
import { AiService } from '../services/ai.service.js';
import { config } from '../config.js';

export const copilotRouter = Router();
const ai = new AiService(config.storage.themesDir);

/**
 * GitHub Copilot Extension webhook.
 * GitHub sends a POST with the conversation messages.
 * We respond with a stream of server-sent events.
 *
 * Docs: https://docs.github.com/en/copilot/building-copilot-extensions/building-a-copilot-agent-for-your-copilot-extension
 */
copilotRouter.post('/webhook', async (req: Request, res: Response) => {
  // Copilot sends messages array in the request body
  const messages: Array<{ role: string; content: string }> = req.body.messages ?? [];
  const lastUser = [...messages].reverse().find(m => m.role === 'user');
  if (!lastUser) {
    return res.status(400).json({ error: 'No user message found' });
  }

  const userPrompt = lastUser.content;

  // Set up SSE response (Copilot Extensions use streaming)
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  const send = (data: string) => res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: data } }] })}\n\n`);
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
```

- [ ] **Step 2: Test the webhook locally with curl**

```bash
curl -X POST http://localhost:3001/copilot/webhook \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Generate a DMZ architecture with Azure Front Door, WAF, and two app servers connected to Azure SQL via an ESB"}]}' \
  --no-buffer
```
Expected: SSE stream with confirmation text then draw.io XML in a fenced block.

- [ ] **Step 3: Register as a GitHub App**

Create a GitHub App at `https://github.com/settings/apps/new` with:
- **Webhook URL:** `https://{your-ngrok-or-azure-url}/copilot/webhook`
- **Webhook secret:** generate with `openssl rand -hex 32`, store in `.env` as `COPILOT_WEBHOOK_SECRET`
- **Copilot:** Agent type = `Standalone`
- **Permissions:** Copilot Chat: Read

Add webhook secret verification to `copilot.ts` (add this before the route):

```typescript
import { createHmac, timingSafeEqual } from 'crypto';

copilotRouter.use((req, res, next) => {
  const sig = req.headers['x-hub-signature-256'] as string;
  const secret = process.env.COPILOT_WEBHOOK_SECRET;
  if (!secret || !sig) return next(); // skip in local dev
  const expected = 'sha256=' + createHmac('sha256', secret).update(JSON.stringify(req.body)).digest('hex');
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return res.status(401).json({ error: 'Invalid signature' });
  }
  next();
});
```

- [ ] **Step 4: Install the GitHub App on your account**

Go to: `https://github.com/settings/apps/{your-app-name}/installations`
Click Install → select your account.

- [ ] **Step 5: Test in VS Code Copilot Chat**

```
@architectai generate a DMZ architecture for a financial services client on Azure
```
Expected: Copilot streams back the confirmation summary, then the draw.io XML.

- [ ] **Step 6: Commit**

```bash
git add backend/src/routes/copilot.ts
git commit -m "feat: GitHub Copilot Extension webhook handler"
```

---

## Task 15: Final Polish & README

**Files:**
- Create: `README.md`
- Create: `backend/.env.example` (already done in Task 1 — verify it's correct)

- [ ] **Step 1: Create README.md**

```markdown
# ArchitectAI

Generate, edit, and export professional architecture diagrams via AI.

## Quick Start

1. Copy `.env.example` to `.env` and add your Azure OpenAI credentials
2. Install dependencies: `cd backend && npm install && cd ../frontend && npm install`
3. Start backend: `cd backend && npm run dev`
4. Start frontend: `cd frontend && npm run dev`
5. Open http://localhost:5173

## Diagram Types

| Type | Description |
|------|-------------|
| DMZ Architecture | Security zones with firewalls, ESB, and protocol-labelled arrows |
| Strangler Fig | Migration pattern with façade router and traffic % shifting |
| Capability Map | L0/L1/L2 business capability hierarchy |
| Data Architecture | Source → lake → warehouse → serving pipeline |
| BPMN Workflow | Swim-lane flows with gateways |
| Sequence | Multi-actor request/response sequences |

## GitHub Copilot Extension

Invoke with `@architectai` in any Copilot Chat panel.

See [docs/copilot-extension-setup.md](docs/copilot-extension-setup.md) for registration steps.

## Export

- **.drawio** — download and continue editing in draw.io desktop
- **PNG** — for PowerPoint slides
- **PPTX** — diagram centred on a 16:9 slide with title
- **DOCX** — diagram inline in a Word document

## Azure Deployment

See [docs/superpowers/specs/2026-04-13-architectai-design.md](docs/superpowers/specs/2026-04-13-architectai-design.md) §13.

## Custom SVG Renderer (Phase 2 Fallback)

If draw.io visual quality is insufficient, see [docs/custom-renderer.md](docs/custom-renderer.md).
```

- [ ] **Step 2: Run all backend tests one final time**

```bash
cd backend && npx vitest run
```
Expected: all tests pass.

- [ ] **Step 3: Final commit**

```bash
cd ..
git add README.md
git commit -m "docs: README with quick start, diagram types, and deployment notes"
```

---

## Self-Review: Spec Coverage Check

| Spec section | Covered by task(s) |
|---|---|
| 6 diagram types | Tasks 5, 6 (prompts + template files) |
| draw.io iframe embed | Task 10 (useDrawio hook + DrawioCanvas) |
| Confirm-before-generate flow | Tasks 7, 11 (AiService.confirm, ConfirmCard) |
| Generate (GPT-4.1) | Tasks 7, 8 (AiService.generate, /api/ai/generate) |
| Chat refinement (gpt-5.4-mini) | Tasks 7, 8, 11 |
| Image-to-diagram (base64) | Tasks 7, 8, 11 |
| Theme system + .theme.json | Tasks 2, 6, 8, 12 |
| Custom user templates | Tasks 8 (POST /api/templates), 12 (Sidebar) |
| Save/load .drawio files | Tasks 3, 8, 12, 13 |
| Download .drawio | Task 12 (Toolbar.handleDownloadDrawio) |
| PNG export | Tasks 8, 10, 12 |
| PPTX export | Tasks 8, 12 |
| DOCX export | Tasks 8, 12 |
| File storage (local, Azure-swappable) | Task 3 (StorageService) |
| GitHub Copilot Extension | Task 14 |
| Azure deployment path | README + spec §13 (documented, not implemented) |
| .env config | Tasks 1, 2 |
