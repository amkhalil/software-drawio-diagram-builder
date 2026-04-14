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

If draw.io visual quality is insufficient, the custom SVG renderer approach is documented in the design spec above (§14 Out of Scope). The visual mockups produced during brainstorming are in `.superpowers/brainstorm/` and show the target quality level.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| AZURE_OPENAI_ENDPOINT | ✓ | Azure OpenAI resource URL |
| AZURE_OPENAI_API_KEY | ✓ | API key |
| AZURE_OPENAI_API_VERSION | | Defaults to `2024-02-15-preview` |
| AZURE_OPENAI_DEPLOYMENT_LARGE | ✓ | Deployment name for GPT-4.1 |
| AZURE_OPENAI_DEPLOYMENT_SMALL | ✓ | Deployment name for gpt-5.4-mini |
| PORT | | Backend port, defaults to 3001 |
| FRONTEND_URL | | Frontend URL for CORS, defaults to http://localhost:5173 |
