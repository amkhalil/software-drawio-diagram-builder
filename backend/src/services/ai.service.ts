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
          ] as any,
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
