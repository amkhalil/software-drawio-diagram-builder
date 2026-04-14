# ArchitectAI — Design Specification
**Date:** 2026-04-13  
**Status:** Approved  
**Author:** Brainstorming session

---

## 1. Purpose

A local web application that generates, edits, saves, and exports professional architecture and business diagrams for presales use. Diagrams are produced via AI prompting (Azure OpenAI), rendered in an embedded draw.io editor, and exported to PNG, SVG, PPTX, and DOCX for use in PowerPoint slide decks and RFP responses.

Initially runs locally (Node.js server + React frontend). Designed from day one for Azure deployment (containerised backend, static frontend, Azure Blob Storage swap).

---

## 2. Diagram Types

Six built-in types. All user-created custom templates are saved alongside them.

| Type | Description |
|------|-------------|
| DMZ / Security Zone Architecture | Internet → Firewall → DMZ (Reverse Proxy, WAF, LB) → Firewall → Secure Zone (HTTP servers, ESB, backends). Protocol labels on every arrow. |
| Strangler Fig / Migration Pattern | Façade router with explicit annotations (what it does, what it abstracts). Traffic % arrows, legacy fading, new system growing. |
| Business Capability Map | L0/L1/L2 hierarchy grid. Color-coded by business domain. Shared services and AI/cloud platform as horizontal foundation bars. |
| Data Architecture / Pipelines | Source systems → ingestion → lake/warehouse → serving layer. Protocol labels, zone-based layout. |
| BPMN Workflow | Swim-lane process flows. BPMN elements: start/end events (circles), conditional gateways (diamonds), cross-lane dashed handoffs, phase markers. |
| Sequence Diagram | Multi-actor, numbered steps, solid request / dashed response lines, lifelines. |

Additional types created by the user become **custom templates**, stored identically to built-ins.

---

## 3. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        BROWSER (React)                      │
│                                                             │
│  ┌──────────────┐  ┌────────────────────────────────────┐  │
│  │  Diagram     │  │  draw.io Editor (iframe)           │  │
│  │  Library     │  │  embed.diagrams.net  OR            │  │
│  │  sidebar     │  │  self-hosted on Azure              │  │
│  └──────────────┘  │  postMessage bridge (load/save/    │  │
│                    │  export/download)                   │  │
│  ┌─────────────────└────────────────────────────────────┘  │
│  │  AI Chat Panel                                          │  │
│  └─────────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────┘
                             │ REST API
┌────────────────────────────▼────────────────────────────────┐
│                   Node.js + Express                         │
│                                                             │
│   POST /api/ai/generate    Azure OpenAI proxy (GPT-4.1)    │
│   POST /api/ai/chat        Azure OpenAI proxy (gpt-5.4-mini)│
│   POST /api/ai/confirm     Extract & summarise prompt       │
│   POST /api/ai/image       Base64 image → diagram XML       │
│   GET/POST/DELETE /api/diagrams   CRUD for .drawio files    │
│   GET/POST/DELETE /api/templates  CRUD for templates        │
│   GET/POST/DELETE /api/themes     CRUD for themes           │
│   POST /api/export/pptx    PNG → PPTX assembly              │
│   POST /api/export/docx    SVG → DOCX assembly              │
└─────────────────────────────────────────────────────────────┘
                             │
                    /diagrams/*.drawio
                    /templates/*.template.json
                    /themes/*.theme.json
```

### Tech Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Frontend | React + TypeScript + Vite | Fast dev server, clean TS, easy Azure Static Web Apps deploy |
| Backend | Node.js + Express | Same language as frontend, lightweight, easy containerisation |
| Diagram editor | draw.io (embedded iframe) | Full editing UI, no custom renderer needed for Phase 1 |
| AI SDK | `@azure/openai` | Azure OpenAI SDK — correct auth, endpoint, deployment name handling |
| PPTX export | `pptxgenjs` | Battle-tested, runs server-side |
| DOCX export | `docx` (npm) | Clean API, server-side |
| Config | `.env` file | API key and endpoint never reach the browser |

---

## 4. draw.io Integration

draw.io is embedded as an `<iframe>` using the embed API:

```
src="https://embed.diagrams.net/?embed=1&proto=json&spin=1&libraries=1"
```

For Azure deployment, the draw.io static build is self-hosted so there is no external dependency.

**postMessage protocol (subset used):**

| Direction | Message type | Purpose |
|-----------|-------------|---------|
| App → iframe | `load` | Send XML to load into editor |
| iframe → App | `save` | Receive current XML when user saves |
| App → iframe | `export` | Request PNG or SVG blob |
| iframe → App | `export` | Receive the exported blob |
| App → iframe | `status` | Request current XML without saving |

**Download .drawio:** On click, app sends a `status` postMessage, receives the current XML, wraps it in a Blob, and triggers `<a download="name.drawio">`. The file is standard draw.io XML — openable directly in the draw.io desktop app or diagrams.net.

---

## 5. AI Flow

### 5a. Confirmed Generation (two-step, cheap then expensive)

**Step 1 — Confirm (gpt-5.4-mini, fast & cheap):**
- User types a prompt
- Backend sends prompt to gpt-5.4-mini with a structured extraction system prompt
- Returns: detected diagram type, list of zones/actors/entities, cloud platform, recommended theme
- Frontend renders a **Confirmation Card** in the AI panel
- User clicks "Looks right — Build it" OR "Let me correct this"

**Step 2 — Generate (GPT-4.1, only fires after confirmation):**
- Backend sends: system prompt for the confirmed diagram type + style template for current theme + few-shot XML example + confirmed entities
- Returns: complete draw.io XML
- Backend validates XML is well-formed
- Frontend loads XML into draw.io iframe via postMessage

### 5b. Chat Refinement (gpt-5.4-mini)

- User types a change request in the AI panel ("add a Redis cache between LB and app servers")
- Backend sends: current XML + change request + diagram type context
- Returns: updated XML
- Frontend reloads iframe with new XML
- Conversation history maintained in-memory for the current browser session (not persisted to disk in Phase 1)

### 5c. Image-to-Diagram (GPT-4.1)

- User clicks 📎 in the AI input area → file picker (PNG, JPG, WEBP)
- Frontend converts image to base64 data URL
- Sends to backend as a JSON field
- Backend includes it as a `content` array part in the Azure OpenAI chat completions request:

```json
{
  "messages": [
    { "role": "system", "content": "You are an expert at reading architecture diagrams and converting them to draw.io XML..." },
    { "role": "user", "content": [
        { "type": "text",      "text": "Convert this diagram to draw.io XML. Use the style template below..." },
        { "type": "image_url", "image_url": { "url": "data:image/png;base64,..." } }
    ]}
  ]
}
```

- Same confirmation card shown before XML is loaded: "I can see 3 zones, 8 nodes, 12 connections — here's what I extracted…"
- Applies user's current theme to the generated XML

### 5d. Style Enforcement via Prompt

Each diagram type has a **style template** embedded in the system prompt. It specifies exact draw.io style strings for every node type, zone background, and arrow colour — matching the design system. This ensures diagrams look consistent regardless of what the user prompts.

Example fragment for DMZ node (Reverse Proxy):
```
Node style: rounded=1;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#F0C060;
            fontSize=8;fontColor=#78350F;fontFamily=Helvetica;
```

---

## 6. Custom Templates

Users can create and save their own diagram types:

1. User generates any diagram and adjusts it to their liking
2. Clicks "Save as Template" in the toolbar
3. Provides: name, description, category tag
4. Saved as `/templates/user-{slug}.template.json` containing:
   - `name`, `description`, `category`
   - `exampleXml` — the draw.io XML skeleton
   - `systemPromptFragment` — what to tell the AI about this diagram type's layout rules
   - `defaultTheme` — theme name to apply by default

Custom templates appear in the sidebar and in the "+ New Diagram" dropdown alongside built-ins.

---

## 7. Theme System

A theme is a named JSON file (`/themes/{name}.theme.json`) containing colour tokens for every visual element. Themes are applied at generation time — injected into the style template before the AI call.

**Default theme tokens (Navy / Amber / Blue):**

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
    "default":   "#1B2B5A",
    "internal":  "#C8860A",
    "secure":    "#1B3A6B",
    "legacy":    "#8B1A1A"
  },
  "font": "Helvetica"
}
```

Users can:
- Edit individual colour tokens via the Theme popover (toolbar)
- Save the current token set as a named theme
- Switch themes from a dropdown — applies to next generation, not the live editor
- Upload a slide image to extract dominant colours → proposed as a new theme ("Match my deck")

---

## 8. UI Layout

```
┌─────────────────────────────────────────────────────────────────┐
│ TOOLBAR: Logo | + New Diagram ▾ | Open | Save | ↓ Download     │
│          .drawio | Export ▾ | ─────────── | Theme ▾ | ⚙        │
└──────────────┬──────────────────────────────┬───────────────────┘
│              │                              │                   │
│  SIDEBAR     │   draw.io EDITOR (iframe)    │   AI PANEL        │
│  220px       │   flex: 1                    │   320px           │
│              │                              │                   │
│  Search      │   [draw.io toolbar strip]    │  Conversation     │
│              │                              │  history          │
│  ▾ Recent    │   [canvas with grid bg]      │                   │
│    items     │   [diagram renders here]     │  Confirmation     │
│              │                              │  card             │
│  ▾ Templates │   [draw.io status bar]       │                   │
│    Built-in  │                              │  Input + 📎       │
│    My saved  │                              │  + Send           │
│              │                              │                   │
│  [+ New      │                              │  Model badge      │
│   Template]  │                              │                   │
└──────────────┴──────────────────────────────┴───────────────────┘
```

**Tabs:** Multiple diagrams open simultaneously as tabs above the draw.io canvas.

---

## 9. File Storage

```
diagram-generator/
├── diagrams/
│   └── *.drawio                     Standard draw.io XML
├── templates/
│   ├── dmz.template.json            Built-in (6 files)
│   ├── strangler-fig.template.json
│   ├── capability-map.template.json
│   ├── data-architecture.template.json
│   ├── bpmn-workflow.template.json
│   ├── sequence.template.json
│   └── user-*.template.json         User-created
├── themes/
│   ├── default.theme.json
│   └── *.theme.json                 User-created
├── frontend/                        React app
├── backend/                         Express server
├── .env                             API keys (never committed)
└── docs/
    ├── superpowers/specs/           This document
    └── custom-renderer.md           Phase 2 fallback (see §11)
```

**Azure migration:** Replace `fs` read/write in `backend/src/services/storage.ts` with Azure Blob Storage SDK calls. One file, one config flag (`STORAGE_PROVIDER=azure`).

---

## 10. Export Pipeline

| Format | Mechanism |
|--------|-----------|
| `.drawio` | postMessage `status` → XML blob → `<a download>` — always current editor state |
| PNG | postMessage `export` → PNG blob → download |
| SVG | postMessage `export` → SVG blob → download |
| PPTX | Frontend gets PNG → sends to `POST /api/export/pptx` → `pptxgenjs` builds slide → download |
| DOCX | Frontend gets SVG → sends to `POST /api/export/docx` → `docx` builds document → download |

PPTX slide: diagram centred on slide, exhibit title as slide title, legend as slide notes.  
DOCX: diagram inline at full width, exhibit label as caption, page break after.

---

## 11. Fallback — Custom SVG Renderer (Phase 2)

If the draw.io visual quality proves insufficient for a specific diagram type, a custom SVG renderer can be built for that type without changing the rest of the application.

**Documented approach:**  
`docs/custom-renderer.md` (to be written alongside Phase 2 work)

**How it slots in:**  
- Each diagram type has a `renderer` field in its template: `"drawio"` (default) or `"custom-svg"`
- When `"custom-svg"`, the React app renders the diagram using a dedicated SVG component instead of the draw.io iframe
- The draw.io iframe is hidden; export uses `html2canvas` / direct SVG serialisation
- The AI still generates structured JSON (not draw.io XML) for custom-rendered types — the JSON schema is defined in the template

**Visual demos already built:**  
All six diagram types have been prototyped as hand-coded SVG in `.superpowers/brainstorm/` — these serve as the reference implementation for any custom renderer components.

---

## 12. Environment Configuration

```env
# Azure OpenAI
AZURE_OPENAI_ENDPOINT=https://{resource}.openai.azure.com
AZURE_OPENAI_API_KEY=your-key-here
AZURE_OPENAI_API_VERSION=2024-02-15-preview
AZURE_OPENAI_DEPLOYMENT_LARGE=gpt-4.1
AZURE_OPENAI_DEPLOYMENT_SMALL=gpt-5.4-mini

# Storage (local for Phase 1, swap to 'azure' for Azure deployment)
STORAGE_PROVIDER=local
DIAGRAMS_DIR=./diagrams
TEMPLATES_DIR=./templates
THEMES_DIR=./themes

# Server
PORT=3001
```

---

## 13. Azure Deployment Path

1. **Frontend** → Azure Static Web Apps (Vite build, `dist/`)
2. **Backend** → Azure Container Apps (Docker image, Node.js)
3. **draw.io** → Self-hosted as Azure Static Web App (jgraph/drawio build) — eliminates external dependency
4. **Storage** → Azure Blob Storage (set `STORAGE_PROVIDER=azure`)
5. **Secrets** → Azure Key Vault → referenced in container environment variables
6. **Auth** (optional, Phase 2) → Azure Entra ID, protect the backend API

No database required. All state is files.

---

## 14. GitHub Copilot Extension

### Overview

A GitHub Copilot Extension (a webhook-based GitHub App) that lets you generate draw.io diagrams directly from the Copilot Chat panel in VS Code or GitHub.com — without opening the web app.

**Invocation:**
```
@architectai generate a DMZ architecture for a financial services client on Azure
@architectai strangler fig pattern: legacy Oracle monolith migrating to Azure microservices
@architectai business capability map for a retail bank
```

The extension produces draw.io XML as a fenced code block in the Copilot chat response. The user copies the XML or saves it as a `.drawio` file to open in draw.io desktop or diagrams.net.

### Architecture

```
GitHub Copilot Chat (VS Code / GitHub.com)
         │
         │  @architectai <prompt>
         ▼
GitHub Copilot Extension API
(GitHub App webhook — POST /copilot/webhook)
         │
         ▼  Uses GitHub Models API (free within Copilot account)
┌────────────────────────────────────────────────┐
│  Extension Webhook Handler (Node.js)           │
│                                                │
│  1. Parse prompt → detect diagram type        │
│  2. Call GitHub Models API:                   │
│       endpoint: models.inference.ai.azure.com │
│       model: gpt-4.1  (or gpt-5-mini)        │
│       system prompt: same templates as app    │
│  3. Validate returned XML                     │
│  4. Stream response back to Copilot           │
└────────────────────────────────────────────────┘
```

The webhook handler lives in `backend/src/routes/copilot.ts` — it shares the **same prompt templates, style guides, and diagram type logic** as the main app's `/api/ai/generate` route. This guarantees identical output quality.

### Model Access

GitHub provides Copilot Extensions with access to the **GitHub Models API** at `https://models.inference.ai.azure.com`. This is billed against the user's GitHub Copilot seat — no separate Azure OpenAI API key required inside Copilot.

Supported models available via GitHub Models (as of 2026):
- `gpt-4.1` — preferred for diagram generation (high quality)
- `gpt-5-mini` — preferred for confirmation/chat (fast, free tier)
- `claude-sonnet-*` — available if higher quality needed
- `gpt-5.4` — available for complex diagrams

The extension respects the user's model preference via a mention in the prompt:
```
@architectai using gpt-4.1: generate a DMZ architecture...
```
Defaults to `gpt-4.1` if not specified.

### Confirmation Flow in Copilot

The extension mirrors the web app's two-step confirmation flow, adapted for chat:

```
User: @architectai DMZ architecture: Azure Front Door, WAF, 2 app servers, SQL DB

Extension: Before I build this, I detected:
  • Type:   DMZ / Security Zone Architecture
  • Zone 1: Internet (End Users, Partners)
  • Zone 2: DMZ (Front Door, WAF, Load Balancer)
  • Zone 3: Secure (HTTP ×2, SQL DB)
  • Theme:  Default (Navy / Amber / Blue)

  Reply "yes" to generate, or correct anything above.

User: yes

Extension: ✓ Here is your draw.io diagram XML:

  ```xml
  <mxGraphModel>...</mxGraphModel>
  ```

  Save this as `dmz-architecture.drawio` and open in draw.io or diagrams.net.
  To adjust: describe changes and I'll update the XML.
```

### Output Handling in VS Code

When used inside VS Code with the Copilot Chat panel:
- The XML code block can be saved directly: right-click → "Save as…" → name it `.drawio`
- The `.drawio` file opens in VS Code if the draw.io VS Code extension is installed, or in draw.io desktop

### Extension Registration

Registered as a GitHub App with:
- **Webhook URL:** `https://{backend-host}/copilot/webhook` (local: via ngrok for dev; Azure: Container Apps URL)
- **Permissions:** Copilot Chat (read)
- **Copilot Integration:** Agent mode — invoked via `@architectai`
- **Visibility:** Private (your GitHub account / organisation only)

### Shared Code with Main App

| Component | Main App | Copilot Extension | Shared? |
|-----------|----------|-------------------|---------|
| Prompt templates per diagram type | ✓ | ✓ | ✓ same files |
| Style templates (colour tokens) | ✓ | ✓ | ✓ same files |
| XML validation | ✓ | ✓ | ✓ same function |
| Confirmation/extraction logic | ✓ | ✓ | ✓ same service |
| draw.io editor (iframe) | ✓ | ✗ (not needed) | — |
| File storage (save/load) | ✓ | ✗ (user saves manually) | — |
| Export (PPTX/DOCX) | ✓ | ✗ (Phase 2 Copilot) | — |

---

## 15. Out of Scope (Phase 1)

- Real-time collaboration / multi-user editing
- Version history / git-based diagram diffing  
- Azure Entra ID authentication
- Mobile / tablet support
- Offline mode
- Direct PowerPoint file manipulation (export is PNG → PPTX, not editing existing files)
- Copilot Extension: PPTX/DOCX export (Phase 2)
- Copilot Extension: persistent diagram library sync with the web app (Phase 2)
