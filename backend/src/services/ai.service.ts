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

    const cleaned = this.sanitizeXml(xml);
    this.validateXml(cleaned);
    return cleaned;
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
    const cleaned = this.sanitizeXml(xml);
    this.validateXml(cleaned);
    return cleaned;
  }

  async analyzeImageMetadata(imageBase64: string, mimeType: string): Promise<ConfirmResult> {
    const dataUrl = `data:${mimeType};base64,${imageBase64}`;
    const raw = await chatComplete(
      [
        {
          role: 'system',
          content: `You are an expert at analysing architecture and business diagrams from images.
Examine the image carefully and extract structured metadata about the diagram.
Return ONLY valid JSON matching this shape exactly. No prose, no markdown, no code fences.

{
  "diagramType": one of: "capability-map" | "dmz" | "strangler-fig" | "data-architecture" | "bpmn-workflow" | "sequence" | "unknown",
  "templateId": (same value as diagramType),
  "cloudPlatform": "azure" | "aws" | "gcp" | "on-prem" | "hybrid" | "unknown",
  "theme": "default",
  "entities": {
    "domains": ["top-level domain or category names visible in the diagram"],
    "systems": ["system, application, or platform names"],
    "actors": ["people, roles, or personas"],
    "zone_internet": [],
    "zone_dmz": [],
    "zone_secure": []
  },
  "summary": ["one sentence describing the diagram's overall purpose", "key structural feature or layout", "notable content or important highlight"]
}`,
        },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Analyse this diagram image and return the structured metadata JSON.' },
            { type: 'image_url', image_url: { url: dataUrl } },
          ] as any,
        },
      ],
      'large',
      512
    );
    try {
      const cleaned = raw.replace(/```(?:json)?\n?/g, '').replace(/```/g, '').trim();
      return JSON.parse(cleaned) as ConfirmResult;
    } catch {
      throw new Error(`Failed to parse image metadata JSON: ${raw.slice(0, 200)}`);
    }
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

    const cleaned = this.sanitizeXml(xml);
    this.validateXml(cleaned);
    return cleaned;
  }

  sanitizeXml(raw: string): string {
    // Strip markdown code fences the model may have added
    let xml = raw.replace(/^```(?:xml)?\r?\n?/im, '').replace(/\r?\n?```\s*$/m, '').trim();

    // Full state-machine sanitizer — handles " and ' delimited attributes, text content,
    // comments, CDATA, and processing instructions. Preserves valid entity refs.
    const out: string[] = [];
    let i = 0;
    const len = xml.length;

    const pushValidEntity = (pos: number): number => {
      // If &name; or &#N; or &#xN; at pos, push it as-is and return end pos; else push &amp; and return pos+1
      const m = /^&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/.exec(xml.slice(pos));
      if (m) { out.push(m[0]); return pos + m[0].length; }
      out.push('&amp;'); return pos + 1;
    };

    while (i < len) {
      if (xml[i] === '<') {
        // --- Comment ---
        if (xml.startsWith('<!--', i)) {
          const end = xml.indexOf('-->', i);
          const seg = end === -1 ? xml.slice(i) : xml.slice(i, end + 3);
          out.push(seg); i += seg.length; continue;
        }
        // --- CDATA ---
        if (xml.startsWith('<![CDATA[', i)) {
          const end = xml.indexOf(']]>', i);
          const seg = end === -1 ? xml.slice(i) : xml.slice(i, end + 3);
          out.push(seg); i += seg.length; continue;
        }
        // --- Processing instruction / DOCTYPE ---
        if (xml[i + 1] === '?' || (xml[i + 1] === '!' && !xml.startsWith('<![', i))) {
          const end = xml.indexOf('>', i);
          const seg = end === -1 ? xml.slice(i) : xml.slice(i, end + 1);
          out.push(seg); i += seg.length; continue;
        }

        // --- Regular tag — scan name and attributes ---
        out.push('<'); i++;
        let inTag = true;
        while (i < len && inTag) {
          const ch = xml[i];
          if (ch === '>') { out.push('>'); i++; inTag = false; }
          else if (ch === '/' && xml[i + 1] === '>') { out.push('/>'); i += 2; inTag = false; }
          else if (ch === '"' || ch === "'") {
            // Attribute value — escape bare & and <
            const q = ch; out.push(q); i++;
            while (i < len && xml[i] !== q) {
              if (xml[i] === '&') { i = pushValidEntity(i); }
              else if (xml[i] === '<') { out.push('&lt;'); i++; }
              else { out.push(xml[i]); i++; }
            }
            if (i < len) { out.push(xml[i]); i++; } // closing quote
          } else { out.push(ch); i++; }
        }
      } else if (xml[i] === '&') {
        // & in text content between tags
        i = pushValidEntity(i);
      } else {
        out.push(xml[i]); i++;
      }
    }

    return out.join('');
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
